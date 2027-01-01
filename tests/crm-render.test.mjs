import { createServer as createHttpServer } from "node:http";
import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "vite";
import { renderToString } from "react-dom/server";
import React from "react";
import fs from "node:fs";
import path from "node:path";
import { setup } from "./fixtures/crm-database.mjs";
import {
  decodeRow,
  encodeRow,
  makeCore,
  csvText,
} from "../src/crm/lib/records.mjs";
const schema = JSON.parse(
  fs.readFileSync(
    new URL("../src/crm/lib/schema.json", import.meta.url),
    "utf8",
  ),
);
test("all 19 adapted CRM pages render with linked PostgreSQL records", async () => {
  const db = await setup();
  const vite = await createServer({
    server: { middlewareMode: true, hmr: { server: createHttpServer() } },
    appType: "custom",
    optimizeDeps: { noDiscovery: true, include: [] },
  });
  try {
    const contact = (
      await db.query(
        "insert into public.crm_contacts(name,email,budget_min,budget_max,property_type) values('Cliente de teste','render@example.test',100000,300000,'moradia') returning id",
      )
    ).rows[0];
    const property = (
      await db.query("select id from public.crm_properties limit 1")
    ).rows[0];
    const agent = (await db.query("select id from public.crm_users limit 1"))
      .rows[0];
    const deal = (
      await db.query(
        "insert into public.crm_deals(title,contact_id,property_id,agent_id,amount) values('Negócio de teste',$1,$2,$3,200000) returning id",
        [contact.id, property.id, agent.id],
      )
    ).rows[0];
    await db.query(
      "insert into public.crm_visits(contact_id,property_id,agent_id,deal_id,scheduled_at) values($1,$2,$3,$4,now()+interval '1 day')",
      [contact.id, property.id, agent.id, deal.id],
    );
    await db.query(
      "insert into public.crm_campaigns(name) values('Campanha de teste')",
    );
    await db.query(
      "insert into public.crm_valuations(contact_id,property_id,request_address) values($1,$2,'Braga')",
      [contact.id, property.id],
    );
    await db.query(
      "insert into public.crm_documents(name,entity_type,entity_id) values('Documento de teste','imovel',$1)",
      [property.id],
    );
    const project = (
      await db.query(
        "insert into public.crm_projects(name,address,property_id) values('Obra de teste','Braga',$1) returning id",
        [property.id],
      )
    ).rows[0];
    const entries = await Promise.all(
      Object.entries(schema).map(async ([entity, s]) => [
        entity,
        (await db.query("select * from public." + s.table)).rows.map((r) =>
          decodeRow(r, s.columns),
        ),
      ]),
    );
    const core = makeCore(Object.fromEntries(entries));
    const { CrmContext } = await vite.ssrLoadModule("/src/crm/lib/context.ts");
    const walk = (dir) =>
      fs
        .readdirSync(dir, { withFileTypes: true })
        .flatMap((e) =>
          e.isDirectory()
            ? walk(path.join(dir, e.name))
            : e.name === "page.tsx"
              ? [path.join(dir, e.name)]
              : [],
        );
    const pages = walk("src/crm/pages");
    const emptyCore = makeCore(
      Object.fromEntries(Object.keys(schema).map((k) => [k, []])),
    );
    assert.equal(pages.length, 19);
    for (const file of pages) {
      const { default: Page } = await vite.ssrLoadModule(
        "/" + file.replaceAll("\\", "/"),
      );
      const id = file.includes("leads")
        ? contact.id
        : file.includes("projetos")
          ? project.id
          : property.id;
      const html = renderToString(
        React.createElement(
          CrmContext.Provider,
          {
            value: {
              core,
              access: { allowed: true, admin: true, obras: true },
              logout() {},
            },
          },
          React.createElement(Page, { core, params: { id }, searchParams: {} }),
        ),
      );
      assert.ok(html.length > 100, "Rendered " + file);
      if (!file.includes("[id]")) {
        const empty = renderToString(
          React.createElement(
            CrmContext.Provider,
            {
              value: {
                core: emptyCore,
                access: { allowed: true, admin: true, obras: true },
                logout() {},
              },
            },
            React.createElement(Page, {
              core: emptyCore,
              params: {},
              searchParams: { q: "sem-resultados" },
            }),
          ),
        );
        assert.ok(empty.length > 100, "Empty state renders: " + file);
      }
      assert.ok(
        !html.includes("/api/crm/"),
        "No missing Next.js API references: " + file,
      );
    }
  } finally {
    await vite.close();
    await db.close();
  }
});
test("Supabase form conversion preserves empty arrays and validates dates and enums", () => {
  const contact = schema.contacts.columns,
    prop = schema.properties.columns;
  assert.deepEqual(
    encodeRow(
      { name: "Lead", score: null, status: "", gdprConsent: false },
      contact,
      true,
    ),
    { name: "Lead", gdpr_consent: false },
  );
  assert.deepEqual(encodeRow({ features: "", photos: "" }, prop), {
    features: [],
    photos: [],
  });
  assert.equal(encodeRow({ price: 200000, agentId: "x" }, prop).agent_id, "x");
  assert.throws(
    () => encodeRow({ status: "unknown" }, contact),
    /Opção inválida/,
  );
  assert.throws(
    () => encodeRow({ dueAt: "not-a-date" }, schema.activities.columns),
    /Data inválida/,
  );
  assert.equal(
    decodeRow(
      { created_at: "2026-01-01T10:00:00Z" },
      { createdAt: { name: "created_at", kind: "timestamp" } },
    ).createdAt.getTime(),
    Date.parse("2026-01-01T10:00:00Z"),
  );
});
test("CSV exports escape spreadsheet formulas and preserve line breaks and quotes", () => {
  const csv = csvText([{ name: "=1+1", notes: 'one;two\n"quoted"' }]);
  assert.ok(csv.startsWith("\ufeff"));
  assert.ok(csv.includes('"\'=1+1"'));
  assert.ok(csv.includes('"one;two\n""quoted"""'));
});

test("CRM theme keeps the website teal and violet palettes", async () => {
  const { default: config } = await import("../tailwind.config.js");
  const { default: resolveConfig } = await import(
    "tailwindcss/resolveConfig.js"
  );
  const theme = resolveConfig(config).theme;
  assert.equal(theme.colors.teal.DEFAULT, "#14b8a6");
  assert.equal(theme.colors.teal[50], "#f0fdfa");
  assert.equal(theme.colors.teal[500], "#14b8a6");
  assert.equal(theme.colors.violet[500], "#8b5cf6");
  assert.equal(theme.colors.accent, "#7cfa27");
});
