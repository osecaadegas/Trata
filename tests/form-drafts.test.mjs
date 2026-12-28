import { createServer as createHttpServer } from "node:http";
import { test } from "node:test";
import assert from "node:assert/strict";
import React from "react";
import TestRenderer, { act } from "react-test-renderer";
import { createServer } from "vite";
import "fake-indexeddb/auto";
import {
  draftKey,
  readDraft,
  writeDraft,
  removeDraft,
  DRAFT_TTL,
  writeDraftFiles,
  readDraftFiles,
  removeDraftFiles,
} from "../src/lib/form-drafts.mjs";
class MemoryStorage {
  values = new Map();
  getItem(key) {
    return this.values.get(key) ?? null;
  }
  setItem(key, value) {
    this.values.set(key, String(value));
  }
  removeItem(key) {
    this.values.delete(key);
  }
  clear() {
    this.values.clear();
  }
}
test("drafts restore values, isolate users/forms/records, expire and handle blocked storage", () => {
  const storage = new MemoryStorage(),
    base = { title: "", enabled: true, tags: [] };
  const key = draftKey("alice", "listing");
  assert.ok(
    writeDraft(
      key,
      { title: "House", enabled: false, tags: ["garden"] },
      storage,
      100,
    ),
  );
  assert.deepEqual(readDraft(key, base, storage, 101).value, {
    title: "House",
    enabled: false,
    tags: ["garden"],
  });
  for (const other of [
    draftKey("bob", "listing"),
    draftKey("alice", "vacancy"),
    draftKey("alice", "listing", "different-record"),
  ])
    assert.deepEqual(readDraft(other, base, storage, 101).value, base);
  assert.equal(
    readDraft(key, base, storage, 100 + DRAFT_TTL + 1).restored,
    false,
  );
  assert.equal(storage.getItem(key), null);
  storage.setItem(key, "broken");
  assert.equal(readDraft(key, base, storage).error, true);
  assert.equal(
    writeDraft(key, base, {
      setItem() {
        throw Error("QuotaExceeded");
      },
    }),
    false,
  );
  assert.equal(
    removeDraft(key, {
      removeItem() {
        throw Error("Denied");
      },
    }),
    false,
  );
});
test("listing photos survive remounts and queued deletion cannot resurrect a submitted draft", async () => {
  const key = draftKey("photo-user", "listing");
  const file = new File(["photo contents"], "house.jpg", {
    type: "image/jpeg",
    lastModified: 12345,
  });
  await writeDraftFiles(key, [file]);
  let restored = await readDraftFiles(key);
  assert.equal(restored.length, 1);
  assert.equal(restored[0].name, "house.jpg");
  assert.equal(restored[0].type, "image/jpeg");
  assert.equal(await restored[0].text(), "photo contents");
  const write = writeDraftFiles(key, [file]);
  const clear = removeDraftFiles(key);
  await Promise.all([write, clear]);
  assert.deepEqual(await readDraftFiles(key), []);
});

test("real listing, vacancy and lead forms retain drafts across close, focus, remount and failed saves", async (t) => {
  const oldWindow = globalThis.window,
    oldDocument = globalThis.document,
    oldFetch = globalThis.fetch,
    oldHistory = globalThis.history,
    oldLocalStorage = globalThis.localStorage;
  const win = new EventTarget();
  win.localStorage = new MemoryStorage();
  win.location = new URL("http://localhost/crm");
  win.history = { replaceState() {} };
  win.setTimeout = setTimeout;
  globalThis.window = win;
  globalThis.localStorage = win.localStorage;
  globalThis.history = win.history;
  globalThis.document = { body: { style: {} } };
  globalThis.__draftTestAuth = { user: { id: "alice", name: "Alice" } };
  globalThis.__draftSaveFails = false;
  globalThis.__draftSupabase = {
    auth: {
      getSession: async () => ({
        data: {
          session: {
            access_token: "isolated-test-token",
            user: { id: "alice", email: "alice@example.test" },
          },
        },
      }),
      onAuthStateChange: (fn) => {
        globalThis.__draftAuthCallback = fn;
        return { data: { subscription: { unsubscribe() {} } } };
      },
    },
    storage: {
      from: () => ({
        upload: async () => ({ error: null }),
        getPublicUrl: () => ({
          data: { publicUrl: "https://example.test/house.jpg" },
        }),
      }),
    },
    from: (table) => {
      let body = {};
      const chain = {
        insert(value) {
          body = value;
          return chain;
        },
        update(value) {
          body = value;
          return chain;
        },
        eq() {
          return chain;
        },
        select() {
          return chain;
        },
        single: async () =>
          globalThis.__draftSaveFails
            ? { error: { message: "Offline" } }
            : { data: { id: "saved", ...body }, error: null },
      };
      return chain;
    },
  };
  globalThis.fetch = async (url, opts) => {
    if (String(url).includes("/rest/v1/users?"))
      return Response.json([{ id: "alice", name: "Alice", role: "admin" }]);
    if (String(url).includes("/rest/v1/properties"))
      return globalThis.__draftSaveFails
        ? new Response("Offline", { status: 503 })
        : Response.json([{ id: "saved-property" }]);
    if (String(url).startsWith("/api/")) return Response.json({ ok: true });
    throw Error("Unexpected external request: " + url);
  };
  const vite = await createServer({
    server: { middlewareMode: true, hmr: { server: createHttpServer() } },
    appType: "custom",
    optimizeDeps: { noDiscovery: true, include: [] },
    plugins: [
      {
        name: "isolated-draft-form-services",
        enforce: "pre",
        resolveId(id) {
          if (/(?:^|\/)context\/AuthContext(?:\.jsx)?$/.test(id))
            return "\0draft-auth";
          if (/(?:^|\/)lib\/supabase(?:\.js)?$/.test(id))
            return "\0draft-supabase";
        },
        load(id) {
          if (id === "\0draft-auth")
            return "export const useAuth=()=>globalThis.__draftTestAuth;";
          if (id === "\0draft-supabase")
            return "export const supabase=globalThis.__draftSupabase;";
        },
      },
    ],
  });
  const settle = () => new Promise((resolve) => setTimeout(resolve, 30));
  const waitForListing = async (ui) => {
    for (let attempt = 0; attempt < 100; attempt++) {
      if (ui.root.findAllByType("input").length) return;
      await act(async () => { await settle(); });
    }
    assert.fail("Listing form did not finish restoring its photo draft");
  };
  try {
    const { EntityForm } = await vite.ssrLoadModule(
      "/src/crm/components/forms.tsx",
    );
    const { JobFormModal } = await vite.ssrLoadModule(
      "/src/components/JobManagement.jsx",
    );
    const { default: PropertyForm } = await vite.ssrLoadModule(
      "/src/components/PropertyCreationModal.jsx",
    );
    await t.test(
      "lead: restores a reopened form, keeps failed submission, clears after success and never shares accounts",
      async () => {
        const props = {
          entity: "contacts",
          fields: [
            { name: "name", label: "Name" },
            { name: "email", label: "Email" },
          ],
          onClose() {},
        };
        let ui;
        await act(async () => {
          ui = TestRenderer.create(React.createElement(EntityForm, props));
        });
        act(() =>
          ui.root
            .findByProps({ id: "name" })
            .props.onChange({ target: { value: "Prospective buyer" } }),
        );
        win.dispatchEvent(new Event("blur"));
        win.dispatchEvent(new Event("focus"));
        await act(async () => {
          ui.update(
            React.createElement(EntityForm, { ...props, initialValues: {} }),
          );
        });
        assert.equal(
          ui.root.findByProps({ id: "name" }).props.value,
          "Prospective buyer",
        );
        act(() => ui.unmount());
        await act(async () => {
          ui = TestRenderer.create(React.createElement(EntityForm, props));
        });
        assert.equal(
          ui.root.findByProps({ id: "name" }).props.value,
          "Prospective buyer",
        );
        globalThis.__draftSaveFails = true;
        await act(async () => {
          await ui.root
            .findByType("form")
            .props.onSubmit({ preventDefault() {} });
        });
        assert.equal(
          ui.root.findByProps({ id: "name" }).props.value,
          "Prospective buyer",
        );
        act(() => ui.unmount());
        await act(async () => {
          ui = TestRenderer.create(React.createElement(EntityForm, props));
        });
        assert.equal(
          ui.root.findByProps({ id: "name" }).props.value,
          "Prospective buyer",
        );
        globalThis.__draftTestAuth = { user: { id: "bob" } };
        await act(async () =>
          ui.update(React.createElement(EntityForm, props)),
        );
        assert.equal(ui.root.findByProps({ id: "name" }).props.value, "");
        globalThis.__draftTestAuth = { user: { id: "alice" } };
        await act(async () =>
          ui.update(React.createElement(EntityForm, props)),
        );
        assert.equal(
          ui.root.findByProps({ id: "name" }).props.value,
          "Prospective buyer",
        );
        globalThis.__draftSaveFails = false;
        await act(async () => {
          await ui.root
            .findByType("form")
            .props.onSubmit({ preventDefault() {} });
        });
        act(() => ui.unmount());
        await act(async () => {
          ui = TestRenderer.create(React.createElement(EntityForm, props));
        });
        assert.equal(ui.root.findByProps({ id: "name" }).props.value, "");
        act(() => ui.unmount());
      },
    );
    await t.test(
      "vacancy: text, checkboxes and multiline values restore; failed saves retain them",
      async () => {
        let ui;
        const props = { onSave() {}, onClose() {} };
        await act(async () => {
          ui = TestRenderer.create(React.createElement(JobFormModal, props));
        });
        act(() =>
          ui.root
            .findAllByType("input")[0]
            .props.onChange({ target: { value: "Consultor" } }),
        );
        act(() =>
          ui.root
            .findAllByType("textarea")[0]
            .props.onChange({ target: { value: "Description\nSecond line" } }),
        );
        act(() =>
          ui.root
            .findByProps({ type: "checkbox" })
            .props.onChange({ target: { checked: false } }),
        );
        act(() => ui.unmount());
        await act(async () => {
          ui = TestRenderer.create(React.createElement(JobFormModal, props));
        });
        assert.equal(
          ui.root.findAllByType("input")[0].props.value,
          "Consultor",
        );
        assert.equal(
          ui.root.findAllByType("textarea")[0].props.value,
          "Description\nSecond line",
        );
        assert.equal(
          ui.root.findByProps({ type: "checkbox" }).props.checked,
          false,
        );
        globalThis.__draftSaveFails = true;
        await act(async () => {
          await ui.root
            .findByType("form")
            .props.onSubmit({ preventDefault() {} });
        });
        act(() => ui.unmount());
        await act(async () => {
          ui = TestRenderer.create(React.createElement(JobFormModal, props));
        });
        assert.equal(
          ui.root.findAllByType("input")[0].props.value,
          "Consultor",
        );
        globalThis.__draftSaveFails = false;
        await act(async () => {
          await ui.root
            .findByType("form")
            .props.onSubmit({ preventDefault() {} });
        });
        act(() => ui.unmount());
        await act(async () => {
          ui = TestRenderer.create(React.createElement(JobFormModal, props));
        });
        assert.equal(ui.root.findAllByType("input")[0].props.value, "");
        act(() => ui.unmount());
      },
    );
    await t.test(
      "listing: wizard, text and photos survive remount; explicit discard removes both caches",
      async () => {
        let ui;
        const props = { isOpen: true, onClose() {}, onSuccess() {} };
        await act(async () => {
          ui = TestRenderer.create(React.createElement(PropertyForm, props));
        });
        await waitForListing(ui);
        const text = ui.root
          .findAllByType("input")
          .find((x) => x.props.type === "text");
        act(() => text.props.onChange({ target: { value: "Draft house" } }));
        const step = ui.root
          .findAllByType("button")
          .find((x) =>
            x.findAllByType("span").some((s) => s.children.includes("Imagens")),
          );
        act(() => step.props.onClick());
        const file = new File(["test-image"], "draft-house.jpg", {
          type: "image/jpeg",
        });
        await act(async () => {
          ui.root
            .findByProps({ type: "file" })
            .props.onChange({ target: { files: [file] } });
          await settle();
        });
        await act(async () =>
          ui.update(
            React.createElement(PropertyForm, { ...props, isOpen: false }),
          ),
        );
        await act(async () =>
          ui.update(React.createElement(PropertyForm, props)),
        );
        assert.ok(JSON.stringify(ui.toJSON()).includes("Novas Imagens"));
        act(() => ui.unmount());
        await act(async () => {
          ui = TestRenderer.create(React.createElement(PropertyForm, props));
        });
        await waitForListing(ui);
        assert.ok(JSON.stringify(ui.toJSON()).includes("Novas Imagens"));
        const discard = ui.root
          .findAllByType("button")
          .find((x) => x.children.includes("Descartar rascunho"));
        await act(async () => {
          discard.props.onClick();
          await settle();
        });
        assert.equal(
          ui.root.findAllByType("input").find((x) => x.props.type === "text")
            .props.value,
          "",
        );
        assert.deepEqual(
          await readDraftFiles(draftKey("alice", "listing")),
          [],
        );
        act(() => ui.unmount());
      },
    );

    await t.test(
      "listing: failed save retains its photo draft and successful save clears it",
      async () => {
        let ui;
        const props = { isOpen: true, onClose() {}, onSuccess() {} };
        await act(async () => {
          ui = TestRenderer.create(React.createElement(PropertyForm, props));
        });
        await waitForListing(ui);
        act(() =>
          ui.root
            .findByProps({ placeholder: "Ex: Apartamento T3 com Vista Mar" })
            .props.onChange({ target: { value: "House ready to save" } }),
        );
        act(() =>
          ui.root
            .findByProps({ placeholder: "Ex: Braga, Centro" })
            .props.onChange({ target: { value: "Braga" } }),
        );
        act(() =>
          ui.root
            .findByProps({ placeholder: "250000" })
            .props.onChange({ target: { value: "200000" } }),
        );
        const goStep = (label) =>
          ui.root
            .findAllByType("button")
            .find((x) =>
              x.findAllByType("span").some((s) => s.children.includes(label)),
            )
            .props.onClick();
        act(() => goStep("Imagens"));
        await act(async () => {
          ui.root.findByProps({ type: "file" }).props.onChange({
            target: {
              files: [
                new File(["photo"], "saved-house.jpg", {
                  type: "image/jpeg",
                }),
              ],
            },
          });
          await settle();
        });
        act(() => goStep("Publicar"));
        const publish = () =>
          ui.root
            .findAllByType("button")
            .find(
              (b) =>
                b.findAll((n) => n.children?.includes("Publicar Imóvel"))
                  .length,
            )
            .props.onClick();
        globalThis.__draftSaveFails = true;
        await act(async () => {
          await publish();
        });
        act(() => ui.unmount());
        await act(async () => {
          ui = TestRenderer.create(React.createElement(PropertyForm, props));
        });
        await waitForListing(ui);
        assert.ok(JSON.stringify(ui.toJSON()).includes("House ready to save"));
        assert.equal(
          (await readDraftFiles(draftKey("alice", "listing"))).length,
          1,
        );
        globalThis.__draftSaveFails = false;
        await act(async () => {
          await publish();
        });
        act(() => ui.unmount());
        assert.deepEqual(
          await readDraftFiles(draftKey("alice", "listing")),
          [],
        );
        await act(async () => {
          ui = TestRenderer.create(React.createElement(PropertyForm, props));
        });
        await waitForListing(ui);
        assert.equal(
          ui.root.findByProps({
            placeholder: "Ex: Apartamento T3 com Vista Mar",
          }).props.value,
          "",
        );
        act(() => ui.unmount());
      },
    );
    await t.test(
      "refreshing the same authenticated account does not unmount a filled-in staff form",
      async () => {
        const { AuthProvider, useAuth } = await vite.ssrLoadModule(
          "/src/context/AuthContext.jsx?actual-draft-test",
        );
        let authState,
          unmounts = 0;
        function Child() {
          const [value, setValue] = React.useState("");
          React.useEffect(
            () => () => {
              unmounts++;
            },
            [],
          );
          return React.createElement("input", {
            value,
            onChange: (e) => setValue(e.target.value),
          });
        }
        function Gate() {
          authState = useAuth();
          return authState.isAdmin ? React.createElement(Child) : null;
        }
        let ui;
        await act(async () => {
          ui = TestRenderer.create(
            React.createElement(AuthProvider, null, React.createElement(Gate)),
          );
          await settle();
        });
        assert.equal(authState.isAdmin, true);
        act(() =>
          ui.root
            .findByType("input")
            .props.onChange({ target: { value: "Still typing" } }),
        );
        let release;
        const normalFetch = globalThis.fetch;
        globalThis.fetch = (...args) =>
          String(args[0]).includes("/rest/v1/users?")
            ? new Promise((resolve) => {
                release = resolve;
              })
            : normalFetch(...args);
        let refresh;
        await act(async () => {
          refresh = globalThis.__draftAuthCallback("TOKEN_REFRESHED", {
            user: { id: "alice", email: "alice@example.test" },
          });
          await Promise.resolve();
        });
        assert.equal(authState.isAdmin, true);
        assert.equal(ui.root.findByType("input").props.value, "Still typing");
        assert.equal(unmounts, 0);
        await act(async () => {
          release(Response.json([{ role: "admin", name: "Alice" }]));
          await refresh;
        });
        assert.equal(ui.root.findByType("input").props.value, "Still typing");
        act(() => ui.unmount());
        globalThis.fetch = normalFetch;
      },
    );
  } finally {
    await vite.close();
    globalThis.window = oldWindow;
    globalThis.document = oldDocument;
    globalThis.history = oldHistory;
    globalThis.localStorage = oldLocalStorage;
    globalThis.fetch = oldFetch;
    delete globalThis.__draftTestAuth;
    delete globalThis.__draftSupabase;
  }
});
