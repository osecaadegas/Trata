import { test } from "node:test";
import assert from "node:assert/strict";
import { createPunchStore, applyQueue, inkEnough, inkPath, locateOnce, whereIs } from "../src/ponto/punches.js";
import { createServer } from "vite";

const memory = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };
const active = { status: "ativo", state: "fora", projects: [{ id: "p1", name: "Obra A" }] };

test("sem rede as picagens ficam guardadas por ordem e seguem uma única vez", async () => {
  let online = false; const got = [];
  const rpc = async (name, a) => {
    if (!online) return { error: { code: "", message: "Failed to fetch" } };
    if (name === "ponto_punch") got.push(a);
    return { data: { ...active, last_at: "2027-01-01T08:00:00Z" } };
  };
  const store = createPunchStore({ userId: "u", rpc, storage: memory() });
  assert.equal((await store.punch({ kind: "entrada", project: "p1", position: { lat: 1, lng: 2, accuracy: 3 } })).saved, "telemovel");
  assert.equal((await store.punch({ kind: "pausa", position: {} })).saved, "telemovel");
  assert.equal(applyQueue(active, store.queue()).state, "pausa");
  online = true;
  await Promise.all([store.flush(), store.flush()]);
  assert.deepEqual(got.map((a) => a.p_kind), ["entrada", "pausa"]);
  assert.ok(got.every((a) => a.p_at), "a hora é a do momento em que carregou");
  assert.equal(store.queue().length, 0);
});

test("resposta perdida repete o mesmo identificador; servidor em baixo não perde a picagem", async () => {
  const ids = []; let calls = 0;
  const rpc = async (_n, a) => { ids.push(a.p_client_id); calls += 1; return calls < 3 ? { error: calls === 1 ? { message: "timeout" } : { code: "PGRST301", message: "JWT expired" } } : { data: active }; };
  const store = createPunchStore({ userId: "u", rpc, storage: memory() });
  await store.punch({ kind: "entrada", position: {} });
  await store.flush(); assert.equal(store.queue().length, 1);
  await store.flush(); assert.equal(store.queue().length, 0);
  assert.equal(new Set(ids).size, 1);
});

test("uma recusa é mostrada e não bloqueia as picagens seguintes", async () => {
  let online = false;
  const rpc = async (_n, a) => !online ? { error: { message: "Failed to fetch" } } : a.p_kind === "entrada" ? { error: { code: "P0001", message: "Já tem uma entrada marcada." } } : { data: active };
  const store = createPunchStore({ userId: "u", rpc, storage: memory() });
  await store.punch({ kind: "entrada", position: {} });
  await store.punch({ kind: "pausa", position: {} });
  online = true; await store.flush();
  assert.deepEqual(store.queue().map((p) => [p.kind, p.error]), [["entrada", "Já tem uma entrada marcada."]]);
  await assert.rejects(store.punch({ kind: "entrada", position: {} }), { message: /Já tem/ });
});

test("a distância à obra é vista no telemóvel e na dúvida não bloqueia", () => {
  const obra = { lat: "41.5350", lng: "-8.4408", radius_m: 200 };
  const at = (lat, accuracy) => whereIs({ lat, lng: -8.4408, accuracy }, obra).location;
  assert.equal(at(41.5351, 10), "na_obra");
  assert.equal(at(41.56, 15), "fora");
  assert.equal(at(41.5385, 400), "impreciso");
  assert.equal(whereIs({}, obra).location, "sem_localizacao");
  assert.equal(whereIs({ lat: 41, lng: -8 }, { lat: null }).location, "obra_sem_morada");
});

test("um toque ou um risco pequeno não conta como assinatura", () => {
  assert.equal(inkEnough([]), false);
  assert.equal(inkEnough([[[10, 10]], [[10, 20], [30, 30]]]), false);
  const ok = [[[10, 10], [200, 200], [300, 20], [310, 180]], [[400, 100]]];
  assert.equal(inkEnough(ok), true);
  assert.match(inkPath(ok), /^M[ML0-9 ]+$/);
});

test("sem autorização de localização a picagem continua", async () => {
  assert.deepEqual(await locateOnce({ getCurrentPosition: (_ok, no) => no({ code: 1 }) }), {});
  assert.deepEqual(await locateOnce(undefined), {});
  assert.deepEqual(await locateOnce({ getCurrentPosition() {} }, -1990), {});
});

test("o escritório pode colar coordenadas ou um link do mapa, e escrever horas como fala", async () => {
  const vite = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: "custom", optimizeDeps: { noDiscovery: true, include: [] } });
  try {
    const { parseCoords, parseDuration, hm } = await vite.ssrLoadModule("/src/crm/lib/ponto.ts");
    const braga = { lat: 41.535, lng: -8.4408 };
    for (const t of ["41.5350, -8.4408", "https://www.google.com/maps/place/X/@41.5,-8.4,17z/data=!3d41.5350!4d-8.4408", "https://www.google.com/maps/@41.5350,-8.4408,17z", "https://www.google.com/maps?q=41.5350,-8.4408"]) assert.deepEqual(parseCoords(t), braga, t);
    for (const t of ["", "Rua do Souto", "https://maps.app.goo.gl/abc", "141.5, -8.4"]) assert.equal(parseCoords(t), null, t);
    assert.deepEqual(["1:30", "1h30", "1,5", "8", "0:15", "1:75", "abc"].map(parseDuration), [90, 90, 90, 480, 15, null, null]);
    assert.equal(hm(-90), "-1h30");
  } finally { await vite.close(); }
});
