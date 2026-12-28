import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";
import { setup } from "./fixtures/crm-database.mjs";
const ADMIN = "00000000-0000-4000-8000-000000000001",
  SELLER = "00000000-0000-4000-8000-000000000002",
  CUSTOMER = "00000000-0000-4000-8000-000000000003",
  PROPERTY = "00000000-0000-4000-8000-000000000004";
async function scalar(db, sql, params = []) {
  return (await db.query(sql, params)).rows[0];
}
async function asRole(db, role, id, query) {
  await db.exec("begin");
  try {
    await db.query(
      "select set_config('request.jwt.claim.sub',$1,true),set_config('request.jwt.claim.role',$2,true)",
      [id || "", role],
    );
    await db.exec("set local role " + role);
    const result = await db.query(query);
    await db.exec("rollback");
    return result;
  } catch (e) {
    await db.exec("rollback");
    throw e;
  }
}
test("CRM migration, website capture, transactions, workflow and access control", async () => {
  const db = await setup();
  await db.exec(fs.readFileSync(new URL('../supabase/migrations/20261228175523_add_inquiry_privacy_consent.sql', import.meta.url), 'utf8'));
  try {
    await db.exec('begin');
    await db.query("insert into public.inquiries(name,email,phone,message,property_id,inquiry_type,privacy_consent,preferred_contact) values('Pedregais Buyer','pedregais@example.test','912345678','Capitais próprios; visita presencial',$1,'visit',true,'telefone')", [PROPERTY]);
    const landingLead = await scalar(db, "select c.gdpr_consent,c.type,m.channel,m.body,m.property_id from public.crm_contacts c join public.crm_communications m on m.contact_id=c.id where c.email='pedregais@example.test'");
    assert.equal(landingLead.gdpr_consent, true);
    assert.equal(landingLead.type, 'comprador');
    assert.equal(landingLead.channel, 'telefone');
    assert.equal(landingLead.property_id, PROPERTY);
    assert.match(landingLead.body, /Capitais próprios/);
    await db.exec('rollback');
    assert.equal(
      (await scalar(db, "select count(*)::int n from public.crm_properties")).n,
      1,
    );
    assert.equal(
      (await scalar(db, "select count(*)::int n from public.crm_users")).n,
      2,
    );
    await db.query(
      "insert into public.messages(name,email,subject,message,privacy_consent,valuation_details) values('Owner','owner@example.test','avaliacao','Please value this property',true,$1)",
      [
        JSON.stringify({
          rua: "Rua Teste",
          localidade: "Braga",
          area: "150",
          propertyType: "moradia",
          sellerId: SELLER,
        }),
      ],
    );
    const contact = await scalar(
      db,
      "select * from public.crm_contacts where email='owner@example.test'",
    );
    assert.equal(contact.type, "vendedor");
    assert.equal(contact.gdpr_consent, true);
    assert.ok(contact.assigned_to);
    assert.equal(
      (
        await scalar(
          db,
          "select count(*)::int n from public.crm_activities where contact_id='" +
            contact.id +
            "'",
        )
      ).n,
      1,
    );
    assert.equal(
      (await scalar(db, "select request_address from public.crm_valuations"))
        .request_address,
      "Rua Teste, Braga",
    );
    await db.query(
      "insert into public.inquiries(name,email,message,property_id,inquiry_type) values('Owner','owner@example.test','Interested in this house',$1,'info')",
      [PROPERTY],
    );
    assert.equal(
      (await scalar(db, "select count(*)::int n from public.crm_contacts")).n,
      1,
    );
    assert.equal(
      (
        await scalar(
          db,
          "select count(*)::int n from public.crm_communications",
        )
      ).n,
      2,
    );
    const deal = await scalar(db, "select * from public.crm_deals");
    assert.equal(deal.property_id, PROPERTY);
    await db.query(
      "insert into public.crm_visits(property_id,contact_id,deal_id,agent_id,scheduled_at) values($1,$2,$3,$4,now()+interval '1 day')",
      [PROPERTY, contact.id, deal.id, SELLER],
    );
    const visit = await scalar(db, "select * from public.crm_visits");
    await db.query(
      "update public.crm_visits set status='realizada' where id=$1",
      [visit.id],
    );
    await db.query(
      "update public.crm_visits set feedback='Updated once more' where id=$1",
      [visit.id],
    );
    assert.equal(
      (
        await scalar(
          db,
          "select count(*)::int n from public.crm_activities where visit_id='" +
            visit.id +
            "' and type='follow_up'",
        )
      ).n,
      1,
    );
    assert.equal(
      (await scalar(db, "select stage from public.crm_deals")).stage,
      "proposta",
    );
    await db.query("update public.crm_deals set stage='ganho' where id=$1", [
      deal.id,
    ]);
    assert.equal(
      (await scalar(db, "select status from public.properties")).status,
      "sold",
    );
    assert.equal(
      (await scalar(db, "select status from public.crm_contacts")).status,
      "cliente",
    );
    // Updates in the existing website flow remain visible in the CRM.
    await db.query(
      "update public.properties set title='Updated on website',price=250000 where id=$1",
      [PROPERTY],
    );
    assert.equal(
      (await scalar(db, "select title from public.crm_properties")).title,
      "Updated on website",
    );
    // Drafts stay private; publishing and suspending propagate in both directions.
    const draft = await scalar(
      db,
      "insert into public.crm_properties(reference,title,status,price) values('DRAFT','Draft property','angariacao',100) returning id",
    );
    assert.equal(
      (
        await scalar(
          db,
          "select count(*)::int n from public.properties where id='" +
            draft.id +
            "'",
        )
      ).n,
      0,
    );
    await db.query(
      "update public.crm_properties set status='ativo' where id=$1",
      [draft.id],
    );
    assert.equal(
      (
        await scalar(
          db,
          "select crm_visible from public.properties where id='" +
            draft.id +
            "'",
        )
      ).crm_visible,
      true,
    );
    await db.query(
      "update public.crm_properties set status='suspenso' where id=$1",
      [draft.id],
    );
    const publicStock = await asRole(
      db,
      "anon",
      null,
      "select id from public.properties",
    );
    assert.ok(!publicStock.rows.find((r) => r.id === draft.id));
    // Public visitors and customer accounts cannot read CRM records or grant themselves access.
    await assert.rejects(
      asRole(db, "anon", null, "select * from public.crm_contacts"),
      /permission denied/,
    );
    assert.equal(
      (
        await asRole(
          db,
          "authenticated",
          CUSTOMER,
          "select * from public.crm_contacts",
        )
      ).rows.length,
      0,
    );
    assert.equal(
      (
        await asRole(
          db,
          "authenticated",
          CUSTOMER,
          "select public.crm_access() result",
        )
      ).rows[0].result.allowed,
      false,
    );
    await assert.rejects(
      asRole(
        db,
        "authenticated",
        CUSTOMER,
        "update public.users set role='admin' where id='" + CUSTOMER + "'",
      ),
      /administradores/,
    );
    await assert.rejects(
      asRole(
        db,
        "authenticated",
        CUSTOMER,
        "insert into public.crm_contacts(name) values('No access')",
      ),
      /row-level security/,
    );
    assert.equal(
      (
        await asRole(
          db,
          "authenticated",
          SELLER,
          "select public.crm_access() result",
        )
      ).rows[0].result.allowed,
      true,
    );
    assert.ok(
      (
        await asRole(
          db,
          "authenticated",
          SELLER,
          "select * from public.crm_contacts",
        )
      ).rows.length > 0,
    );
    assert.equal(
      (
        await asRole(
          db,
          "authenticated",
          SELLER,
          "update public.crm_settings set value='{}' returning id",
        )
      ).rows.length,
      0,
    );
    assert.ok(
      (
        await asRole(
          db,
          "authenticated",
          ADMIN,
          "update public.crm_settings set value=value returning id",
        )
      ).rows.length > 0,
    );
    // A deleted source listing must not be re-created by a recursive sync trigger.
    await db.query("delete from public.properties where id=$1", [draft.id]);
    assert.equal(
      (
        await scalar(
          db,
          "select count(*)::int n from public.crm_properties where id='" +
            draft.id +
            "'",
        )
      ).n,
      0,
    );
    await assert.rejects(
      db.exec(
        "insert into public.crm_deals(title,amount,probability) values('Invalid',-1,200)",
      ),
      /check constraint/,
    );
    await assert.rejects(
      db.exec(
        "insert into public.crm_documents(name,url) values('Invalid','javascript:alert(1)')",
      ),
      /check constraint/,
    );
  } finally {
    await db.close();
  }
});
