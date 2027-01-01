import assert from "node:assert/strict";
import { test } from "node:test";
import { randomUUID } from "node:crypto";
import { setup } from "./fixtures/crm-database.mjs";
const id = (n) => "00000000-0000-4000-8000-00000000000" + n;
const ADMIN = id(1), SELLER = id(2), CUSTOMER = id(3), ANGELA = "00000000-0000-4000-8000-000000000011", RUI = "00000000-0000-4000-8000-000000000012", ANA = "00000000-0000-4000-8000-000000000013";

test("Projetos e Pica Ponto: picagens, horas, acertos e permissões", async () => {
  const db = await setup();
  // Runs as a signed-in account and keeps the result, like a real request.
  const as = async (uid, sql, params = [], role = "authenticated") => {
    await db.exec("begin");
    try {
      await db.query("select set_config('request.jwt.claim.sub',$1,true),set_config('request.jwt.claim.role',$2,true)", [uid || "", role]);
      await db.exec("set local role " + role);
      const r = await db.query(sql, params);
      await db.exec("commit");
      return r.rows;
    } catch (e) { await db.exec("rollback"); throw e; }
  };
  const punch = async (uid, kind, o = {}) =>
    (await as(uid, "select public.ponto_punch($1,$2,$3,$4,$5,$6,$7,$8) r", [kind, o.client || randomUUID(), o.project || null, o.lat ?? null, o.lng ?? null, o.acc ?? null, o.at || null, o.loc || null]))[0].r;
  try {
    await db.query("insert into public.users(id,email,name,role) values($1,'angela@example.test','Angela','administrativo'),($2,'rui@example.test','Rui','user'),($3,'ana@example.test','Ana','user')", [ANGELA, RUI, ANA]);
    assert.deepEqual((await as(ANGELA, "select public.crm_access() r"))[0].r, { allowed: true, admin: false, obras: true });
    assert.equal((await as(SELLER, "select public.crm_access() r"))[0].r.obras, false);
    assert.equal((await as(RUI, "select public.crm_access() r"))[0].r.allowed, false);

    // Worker registration needs approval by the office.
    assert.equal((await as(RUI, "select public.ponto_my_state() r"))[0].r.status, "nao_registado");
    assert.equal((await as(RUI, "select public.ponto_request_access('Rui Silva') r"))[0].r.status, "pendente");
    await assert.rejects(punch(RUI, "entrada"), /ainda não está ativa/);
    await assert.rejects(as(RUI, "select public.ponto_set_worker($1,'ativo')", [RUI]), /permissão/);
    await as(ANGELA, "select public.ponto_set_worker($1,'ativo',null,'Obras Lda')", [RUI]);
    assert.equal((await db.query("select role from public.users where id=$1", [RUI])).rows[0].role, "trabalhador");
    // The office role can approve workers but cannot hand out any other role.
    await assert.rejects(as(ANGELA, "update public.users set role='admin' where id=$1", [ANGELA]), /administradores/);
    // Assigning the role in user management also activates the worker.
    await as(ADMIN, "update public.users set role='trabalhador' where id=$1", [ANA]);
    assert.equal((await db.query("select status from public.ponto_workers where user_id=$1", [ANA])).rows[0].status, "ativo");

    const mk = async (name) => (await as(ANGELA, "insert into public.crm_projects(name,latitude,longitude,radius_m,budget) values($1,41.5350,-8.4408,200,5000) returning id", [name]))[0].id;
    const p1 = await mk("Obra A");
    await assert.rejects(as(SELLER, "insert into public.crm_projects(name) values('x')"), /row-level security/);
    assert.equal((await as(SELLER, "select * from public.crm_projects")).length, 0);
    await as(ANGELA, "update public.crm_projects set status='pausado'");
    await assert.rejects(punch(RUI, "entrada"), /não está em curso/);
    await as(ANGELA, "update public.crm_projects set status='em_curso'");
    // GPS starts switched off; switching it on shows every worker the notice again.
    assert.equal((await as(RUI, "select public.ponto_my_state() r"))[0].r.gps, false);
    const state = async () => (await as(RUI, "select public.ponto_my_state() r"))[0].r;
    const ink = "M10 10" + "L20 30L40 12".repeat(5);
    const sign = async (version, signature = ink) => (await as(RUI, "select public.ponto_sign_rules($1,$2) r", [version, signature]))[0].r;
    const first = await state();
    assert.ok(!first.informed && !first.rules.join().includes("sítio"));
    await assert.rejects(sign(first.rules_version, ""), /Assine com o dedo/);
    await assert.rejects(sign(first.rules_version, ink + '"><script>'), /Assine com o dedo/);
    await assert.rejects(sign("outra"), /regras mudaram/);
    assert.equal((await sign(first.rules_version)).informed, true);
    await sign(first.rules_version); // repeating never adds a second one
    const signed = (await as(ANGELA, "select public.ponto_worker_signatures($1) r", [RUI]))[0].r;
    assert.equal(signed.length, 1);
    assert.deepEqual([signed[0].name, signed[0].email, signed[0].rules, signed[0].signature], ["Rui Silva", "rui@example.test", first.rules.join("\n"), ink]);
    await assert.rejects(as(RUI, "select public.ponto_worker_signatures($1)", [RUI]), /permissão/);
    await assert.rejects(as(ANGELA, "select * from public.ponto_signatures"), /permission denied/);
    await assert.rejects(db.exec("update public.ponto_signatures set name='x'"), /não podem ser alteradas/);
    await assert.rejects(db.exec("delete from public.ponto_signatures"), /não podem ser alteradas/);
    await as(ADMIN, "update public.crm_settings set value=jsonb_set(value,'{gps}','true') where key='pica_ponto'");
    const on = (await as(RUI, "select public.ponto_my_state() r"))[0].r;
    assert.deepEqual([on.gps, on.informed], [true, false]);
    await assert.rejects(sign(first.rules_version), /regras mudaram/);
    assert.equal((await sign(on.rules_version)).informed, true);
    await as(ADMIN, "update public.crm_settings set value=jsonb_set(value,'{guardar_coordenadas}','true') where key='pica_ponto'");
    let st = (await as(RUI, "select public.ponto_my_state() r"))[0].r;
    assert.deepEqual(Object.keys(st.projects[0]).sort(), ["address", "id", "lat", "lng", "name", "radius_m"], "no budget or client data reaches the worker");

    // State machine, single assigned project, location and retries.
    await assert.rejects(punch(RUI, "saida"), /entrada/);
    const client = randomUUID();
    st = await punch(RUI, "entrada", { client, lat: 41.5351, lng: -8.4409, acc: 10 });
    assert.equal(st.state, "a_trabalhar");
    await punch(RUI, "entrada", { client });
    assert.equal((await db.query("select count(*)::int n from public.ponto_punches")).rows[0].n, 1);
    await assert.rejects(punch(RUI, "entrada"), /Já tem uma entrada/);
    await punch(RUI, "pausa", { lat: 41.56, lng: -8.44, acc: 15 });
    await assert.rejects(punch(RUI, "pausa"), /Já está em pausa/);
    await assert.rejects(punch(RUI, "retoma", { lat: 41.56, lng: -8.44, acc: 15 }), /longe desta obra/);
    await punch(RUI, "retoma", { lat: 41.5385, lng: -8.4408, acc: 400 });
    assert.equal((await punch(RUI, "saida")).state, "fora");
    assert.deepEqual((await db.query("select location_status s from public.ponto_punches order by seq")).rows.map((r) => r.s), ["na_obra", "fora", "impreciso", "sem_localizacao"]);

    // Two projects in progress: the worker chooses, nobody has to assign anything.
    const p2 = await mk("Obra B");
    await assert.rejects(punch(RUI, "entrada"), /Escolha a obra/);

    // Without storing coordinates, only the phone's answer arrives; far away blocks starting, never leaving.
    await as(ADMIN, "update public.crm_settings set value=jsonb_set(value,'{guardar_coordenadas}','false') where key='pica_ponto'");
    await assert.rejects(punch(RUI, "entrada", { project: p2, loc: "fora" }), /longe desta obra/);
    await punch(RUI, "entrada", { project: p2, loc: "na_obra", lat: 41.535, lng: -8.4408, acc: 5 });
    await punch(RUI, "saida", { loc: "fora" });
    await punch(RUI, "entrada", { project: p1, loc: "invented" });
    await punch(RUI, "saida");
    assert.deepEqual((await db.query("select location_status s,lat from public.ponto_punches order by seq desc limit 4")).rows.map((r) => [r.s, r.lat]), [["sem_localizacao", null], ["sem_localizacao", null], ["fora", null], ["na_obra", null]]);

    // Hours: fixed past days, entered directly as history.
    await db.exec("delete from public.ponto_punches");
    const ins = (w, p, kind, at) => db.query("insert into public.ponto_punches(client_id,worker_id,project_id,kind,at,lat,lng,location_status) values(gen_random_uuid(),$1,$2,$3,$4,41.5,-8.4,'na_obra')", [w, p, kind, at]);
    for (const [k, t] of [["entrada", "08:00"], ["pausa", "12:00"], ["retoma", "13:00"], ["saida", "17:30"]]) await ins(RUI, p1, k, `2026-11-10T${t}:00Z`);
    await ins(RUI, p1, "entrada", "2026-11-11T08:00:00Z"); // forgot to leave
    await ins(RUI, p2, "entrada", "2026-11-12T08:00:00Z");
    await ins(RUI, p2, "saida", "2026-11-12T10:00:00Z");
    const month = async (uid) => (await as(uid, "select public.ponto_my_month('2026-11-01') r"))[0].r;
    let m = await month(RUI);
    assert.equal(m.total, 8.5 * 60 + 120);
    assert.equal(m.days.find((d) => d.day === "2026-11-11").missing, true);
    assert.equal(m.days.find((d) => d.day === "2026-11-11").total, 0);
    assert.ok(!("lat" in m.days[0].punches[0]));

    // Corrections are separate, explained, visible to the worker and reversible.
    const adjust = (uid, mins, reason, day = "2026-11-11") => as(uid, "select public.ponto_adjust($1,$2,$3,$4,$5) r", [RUI, p1, day, mins, reason]);
    await assert.rejects(adjust(RUI, 60, "quero mais"), /permissão/);
    await assert.rejects(adjust(ANGELA, 60, " "), /motivo/);
    await assert.rejects(adjust(ANGELA, -60, "a mais"), /retirar mais horas/);
    await assert.rejects(adjust(ANGELA, 60, "futuro", "2099-01-01"), /futuro/);
    await adjust(ANGELA, 480, "Esqueceu-se da saída");
    m = await month(RUI);
    assert.equal(m.total, 8.5 * 60 + 120 + 480);
    const a = m.days.find((d) => d.day === "2026-11-11").adjustments[0];
    assert.equal(a.reason, "Esqueceu-se da saída"); assert.equal(a.by, "Angela");
    await as(ANGELA, "select public.ponto_void_adjustment($1)", [a.id]);
    assert.equal((await month(RUI)).total, 8.5 * 60 + 120);

    const team = (await as(ANGELA, "select public.ponto_team('2026-11-01') r"))[0].r;
    const rui = team.workers.find((w) => w.id === RUI);
    assert.equal(rui.worked, 630); assert.equal(rui.missing, 1);
    assert.equal(team.projects.find((x) => x.project_id === p2).minutes, 120);

    // Nobody but the office sees the team, and history cannot be rewritten.
    for (const uid of [RUI, SELLER, CUSTOMER]) {
      await assert.rejects(as(uid, "select public.ponto_team('2026-11-01')"), /permissão/);
      await assert.rejects(as(uid, "select public.ponto_worker_month($1,'2026-11-01')", [RUI]), /permissão/);
      assert.equal((await as(uid, "select * from public.ponto_punches")).length, 0);
    }
    await assert.rejects(as(ANGELA, "update public.ponto_punches set at=now()"), /permission denied/);
    await assert.rejects(as(ANGELA, "delete from public.ponto_punches"), /permission denied/);
    await assert.rejects(as(ANGELA, "delete from public.crm_projects where id=$1", [p1]), /foreign key/);
    await assert.rejects(as(null, "select public.ponto_my_state()", [], "anon"), /permission denied/);

    // Offline punches keep the phone time and are flagged; old or out-of-order ones are refused.
    await assert.rejects(punch(ANA, "entrada", { at: "2026-01-01T08:00:00Z" }), /antiga/);
    const t = (h) => new Date(Date.now() - h * 3600e3).toISOString();
    await punch(ANA, "entrada", { at: t(5), project: p1 });
    await assert.rejects(punch(ANA, "saida", { at: t(6) }), /depois desta hora/);
    await punch(ANA, "saida", { at: t(1) });
    assert.ok((await db.query("select bool_and(offline) b from public.ponto_punches where worker_id=$1", [ANA])).rows[0].b);
    await ins(ANA, p1, "entrada", "2026-10-01T08:00:00Z");
    assert.equal((await db.query("select private.ponto_purge_coordinates() n")).rows[0].n, 1);
    // Exact coordinates older than the limit were erased by the last punch; the result stays.
    const old = (await db.query("select count(lat)::int n,count(location_status)::int s from public.ponto_punches where at<now()-interval '30 days'")).rows[0];
    assert.equal(old.n, 0); assert.ok(old.s > 0);

    // GPS can be switched off for everyone; then no coordinates are stored at all.
    await db.exec("update public.crm_settings set value=jsonb_set(value,'{gps}','false') where key='pica_ponto'");
    await punch(ANA, "entrada", { project: p1, lat: 41.535, lng: -8.4408, acc: 5 });
    const last = (await db.query("select lat,location_status s from public.ponto_punches order by seq desc limit 1")).rows[0];
    assert.equal(last.lat, null); assert.equal(last.s, "desligada");

    // Deactivating removes the role and stops further punches.
    await as(ANGELA, "select public.ponto_set_worker($1,'inativo')", [ANA]);
    await assert.rejects(punch(ANA, "saida"), /ativa/);
  } finally { await db.close(); }
});

test("Contas: o público só vê os contactos dos vendedores", async () => {
  const db = await setup();
  const as = async (role, uid, sql) => {
    await db.exec("begin");
    try {
      await db.query("select set_config('request.jwt.claim.sub',$1,true),set_config('request.jwt.claim.role',$2,true)", [uid || "", role]);
      await db.exec("set local role " + role);
      return (await db.query(sql)).rows;
    } finally { await db.exec("rollback"); }
  };
  try {
    const emails = (rows) => rows.map((r) => r.email).sort();
    assert.deepEqual(emails(await as("anon", null, "select email from public.users")), ["seller@example.test"]);
    // An admin is only public while responsible for a published property.
    await db.query("update public.properties set seller_id=$1", [ADMIN]);
    assert.deepEqual(emails(await as("anon", null, "select email from public.users")), ["admin@example.test", "seller@example.test"]);
    await db.query("update public.properties set seller_id=$1", [SELLER]);
    await assert.rejects(as("anon", null, "select updated_at from public.users"), /permission denied/);
    assert.deepEqual(emails(await as("authenticated", CUSTOMER, "select email from public.users where role='user'")), ["customer@example.test"]);
    assert.equal((await as("authenticated", SELLER, "select * from public.users")).length, 3);
    // Changing a role, or one's own profile, goes through the same policies as the website.
    assert.equal((await as("authenticated", ADMIN, `update public.users set role='trabalhador' where id='${CUSTOMER}' returning role`))[0].role, "trabalhador");
    assert.equal((await as("authenticated", CUSTOMER, `update public.users set phone='910000000' where id='${CUSTOMER}' returning phone`)).length, 1);
    assert.equal((await as("authenticated", SELLER, `update public.users set phone='1' where id='${CUSTOMER}' returning id`)).length, 0);
  } finally { await db.close(); }
});
