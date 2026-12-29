import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import { createServer as createHttpServer } from 'node:http';
import { createServer } from 'vite';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { setup } from './fixtures/crm-database.mjs';
import { decodeRow, makeCore } from '../src/crm/lib/records.mjs';

process.env.VITE_SUPABASE_URL = 'https://example.supabase.co';
process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-role';
process.env.RESEND_API_KEY = 're_test';
process.env.PROPERTY_INQUIRY_EMAIL = 'agency@example.test';
const { webLeadAlertTemplate } = await import('../api/_templates/web-lead-alert.js');
const { createPedregaisHandler, PROPERTY_ID } = await import('../api/pedregais-inquiry.js');
const { sendWebLeadAlert } = await import('../api/_utils/crm-lead-alerts.js');
const payload = {
  id: '12345678-1234-4234-8234-123456789abc', name: 'Cliente Qualificado', phone: '912345678', email: 'qualified@example.test',
  financing_method: 'Capitais próprios', move_timeframe: 'Nos próximos 3 meses', visit_type: 'Online, video chamada',
  privacy_accepted: true, source_url: 'https://www.trataimobiliaria.pt/pedregais/', property_id: PROPERTY_ID, property_slug: 'pedregais',
};
const request = data => new Request('https://www.trataimobiliaria.pt/api/pedregais-inquiry', {
  method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data),
});

test('Pedregais API -> PostgreSQL hydration -> real lead view -> all active sales recipients, with retry guards', { timeout: 60000 }, async () => {
  const db = await setup();
  const originalFetch = globalThis.fetch;
  const emails = [], jobs = [];
  let failMail = false, releaseMail;
  let mailGate = new Promise(resolve => { releaseMail = resolve; });
  const vite = await createServer({ server: { middlewareMode: true, hmr: { server: createHttpServer() } }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } });
  try {
    await db.query('insert into public.properties(id,title,location,price,property_type,bedrooms) values($1,$2,$3,696000,$4,4)', [PROPERTY_ID, 'Moradia T4 Pedregais', 'Vila Verde', 'house']);
    await db.exec("insert into public.crm_users(name,email,role,active) values('Comercial A','a@example.test','consultor',true),('Diretor B','b@example.test','diretor',true),('Marketing','marketing@example.test','marketing',true),('Inativo','inactive@example.test','consultor',false)");
    const expectedRecipients = (await db.query("select lower(email) email from public.crm_users where active and role in ('consultor','diretor','admin') order by lower(email)")).rows.map(r => r.email);
    const columns = new Set((await db.query("select column_name from information_schema.columns where table_schema='public' and table_name='inquiries'")).rows.map(r => r.column_name));
    globalThis.fetch = async (input, options = {}) => {
      const url = new URL(String(input));
      const body = options.body ? JSON.parse(options.body) : {};
      if (url.pathname.endsWith('/rpc/check_rate_limit')) return Response.json(true);
      if (url.pathname.endsWith('/inquiries') && options.method === 'POST') {
        const keys = Object.keys(body).filter(k => columns.has(k));
        const values = keys.map(k => k === 'qualification' ? JSON.stringify(body[k]) : body[k]);
        const inserted = await db.query(`insert into public.inquiries(${keys.join(',')}) values(${keys.map((_, i) => '$' + (i + 1)).join(',')}) on conflict(id) do nothing returning *`, values);
        return Response.json(inserted.rows, { status: 201 });
      }
      if (url.pathname.endsWith('/inquiries')) return Response.json((await db.query('select * from public.inquiries where id=$1', [url.searchParams.get('id').slice(3)])).rows);
      if (url.pathname.endsWith('/rpc/crm_claim_web_lead_alert')) {
        const result = await db.query('select public.crm_claim_web_lead_alert($1,$2,$3) value', [body.p_inquiry_id, body.p_recipients, body.p_fallback]);
        return Response.json(result.rows[0].value);
      }
      if (url.pathname.endsWith('/rpc/crm_complete_web_lead_alert')) {
        const result = await db.query('select public.crm_complete_web_lead_alert($1,$2,$3,$4) value', [body.p_alert_id, body.p_token, body.p_provider_id || null, body.p_error || null]);
        return Response.json(result.rows[0].value);
      }
      if (url.href === 'https://api.resend.com/emails') {
        emails.push({ body, headers: options.headers });
        await mailGate;
        return failMail ? Response.json({ message: 'Provider unavailable' }, { status: 503 }) : Response.json({ id: `mail-${emails.length}` });
      }
      throw new Error(`Unexpected request ${url}`);
    };
    const handler = createPedregaisHandler({ scheduleAlert(id) { jobs.push(sendWebLeadAlert(id)); } });
    const response = await handler(request(payload));
    assert.equal(response.status, 200, 'a successful DB commit is returned while email is still pending');
    const lead = (await db.query('select * from public.crm_contacts where email=$1', [payload.email])).rows[0];
    assert.equal(lead.financing, payload.financing_method);
    assert.equal(lead.bedrooms_needed, 4);
    assert.equal(lead.preferred_location, 'Vila Verde');
    assert.equal(lead.budget_max, '696000');
    assert.equal(lead.primary_property_id, PROPERTY_ID);
    assert.ok(lead.score >= 75);
    assert.equal(lead.qualification.move_timeframe, payload.move_timeframe);
    assert.equal(lead.qualification.visit_type, payload.visit_type);
    releaseMail(); await Promise.all(jobs.splice(0));
    assert.equal(emails.length, 1);
    assert.deepEqual([...emails[0].body.to].sort(), expectedRecipients);
    assert.match(emails[0].body.subject, /^\[Nova Lead\] Cliente Qualificado/);
    for (const value of ['Capitais próprios', 'Nos próximos 3 meses', 'Online, video chamada', 'Vila Verde', lead.id, 'Quente']) {
      assert.ok(emails[0].body.html.includes(value), value);
      assert.ok(emails[0].body.text.includes(value), value);
    }
    assert.ok(emails[0].body.html.includes(`/crm/leads/${lead.id}`));
    const schema = JSON.parse(fs.readFileSync(new URL('../src/crm/lib/schema.json', import.meta.url)));
    const core = makeCore(Object.fromEntries(await Promise.all(Object.entries(schema).map(async ([entity, s]) => [entity, (await db.query('select * from public.' + s.table)).rows.map(r => decodeRow(r, s.columns))]))));
    const { default: Page } = await vite.ssrLoadModule('/src/crm/pages/leads/[id]/page.tsx');
    const { CrmContext } = await vite.ssrLoadModule('/src/crm/lib/context.ts');
    const html = renderToString(React.createElement(CrmContext.Provider, { value: { core, access: { allowed: true, admin: true }, logout() {} } }, React.createElement(Page, { core, params: { id: lead.id }, searchParams: {} })));
    for (const value of ['Respostas do formulário', 'Capitais próprios', 'Nos próximos 3 meses', 'Online, video chamada', 'Vila Verde', 'T4', 'Lead quente']) assert.ok(html.includes(value), value);
    assert.ok(html.indexOf('Imóvel de origem / interesse principal') < html.indexOf('Imóveis compatíveis'));
    await handler(request(payload)); await Promise.all(jobs.splice(0));
    assert.equal(emails.length, 1, 'retries cannot re-send a completed lead alert');
    assert.equal((await db.query('select count(*)::int n from public.crm_contacts where email=$1', [payload.email])).rows[0].n, 1);
    await db.query("update public.crm_contacts set financing='Edição manual',preferred_location='Porto',budget_max=800000,score=42 where id=$1", [lead.id]);
    await db.query('select private.crm_hydrate_web_lead(to_jsonb(i),true) from public.inquiries i where id=$1', [payload.id]);
    const manual = (await db.query('select financing,preferred_location,budget_max,score from public.crm_contacts where id=$1', [lead.id])).rows[0];
    assert.deepEqual(manual, { financing: 'Edição manual', preferred_location: 'Porto', budget_max: '800000', score: 42 });

    const second = { ...payload, id: '22345678-1234-4234-8234-123456789abc', email: 'second@example.test' };
    mailGate = Promise.resolve(); failMail = true;
    assert.equal((await handler(request(second))).status, 200, 'mail failure cannot break lead submission');
    await Promise.all(jobs.splice(0));
    const failed = (await db.query('select * from private.crm_web_lead_alerts where inquiry_id=$1', [second.id])).rows[0];
    assert.equal(failed.status, 'failed'); assert.match(failed.last_error, /Provider unavailable/);
    failMail = false;
    await handler(request(second)); await Promise.all(jobs.splice(0));
    assert.equal(emails.at(-1).headers['Idempotency-Key'], emails.at(-2).headers['Idempotency-Key']);
    assert.equal((await db.query('select status from private.crm_web_lead_alerts where inquiry_id=$1', [second.id])).rows[0].status, 'sent');
    const third = { ...payload, id: '32345678-1234-4234-8234-123456789abc', email: 'third@example.test' };
    const pausedHandler = createPedregaisHandler({ scheduleAlert() {} });
    assert.equal((await pausedHandler(request(third))).status, 200);
    const beforeConcurrent = emails.length;
    await Promise.all([sendWebLeadAlert(third.id), sendWebLeadAlert(third.id)]);
    assert.equal(emails.length, beforeConcurrent + 1, 'atomic claims prevent simultaneous duplicate notifications');
    const fourth = { ...payload, id: '42345678-1234-4234-8234-123456789abc', email: 'fourth@example.test' };
    await pausedHandler(request(fourth));
    process.env.CRM_SALES_ALERT_RECIPIENTS = 'override@example.test, OVERRIDE@example.test; second-override@example.test';
    await sendWebLeadAlert(fourth.id);
    assert.deepEqual(emails.at(-1).body.to, ['override@example.test', 'second-override@example.test']);
    delete process.env.CRM_SALES_ALERT_RECIPIENTS;
    const old = { ...payload, id: '52345678-1234-4234-8234-123456789abc', email: 'old-attempt@example.test' };
    await pausedHandler(request(old));
    await db.query("update private.crm_web_lead_alerts set status='failed',first_attempt_at=now()-interval '25 hours' where inquiry_id=$1", [old.id]);
    const beforeOldRetry = emails.length;
    await sendWebLeadAlert(old.id);
    assert.equal(emails.length, beforeOldRetry, 'an ambiguous attempt outside provider idempotency is not resent');
    assert.equal((await db.query('select status from private.crm_web_lead_alerts where inquiry_id=$1', [old.id])).rows[0].status, 'needs_review');
    const legacy = (await db.query("insert into public.inquiries(name,email,property_id,message,inquiry_type,privacy_consent) values('Legacy','legacy@example.test',$1,$2,'visit',true) returning id", [PROPERTY_ID, 'Pedido de visita — LP Pedregais\nComo pretende comprar: Capitais próprios\nQuando pretende mudar-se: Nos próximos 3 meses\nVisita: Presencial'])).rows[0];
    await db.query("update public.crm_contacts set financing='Já editado',budget_max=900000 where email='legacy@example.test'");
    const sql = fs.readFileSync(new URL('../supabase/migrations/20261229151805_hydrate_web_leads_and_sales_alerts.sql', import.meta.url), 'utf8');
    await db.exec(sql.slice(sql.indexOf('-- Backfill only')));
    const restored = (await db.query("select * from public.crm_contacts where email='legacy@example.test'")).rows[0];
    assert.equal(restored.financing, 'Já editado');
    assert.equal(restored.budget_max, '900000');
    assert.equal(restored.qualification.financing_method, 'Capitais próprios');
    assert.equal(restored.primary_property_id, PROPERTY_ID);
    assert.equal((await db.query('select count(*)::int n from private.crm_web_lead_alerts where inquiry_id=$1', [legacy.id])).rows[0].n, 0, 'backfill never sends retrospective email');
    await db.exec('begin; set local role authenticated');
    await assert.rejects(db.query('select public.crm_claim_web_lead_alert($1,null,null)', [payload.id]), /permission denied/);
    await db.exec('rollback');
  } finally {
    delete process.env.CRM_SALES_ALERT_RECIPIENTS;
    releaseMail(); await Promise.allSettled(jobs);
    globalThis.fetch = originalFetch;
    await vite.close(); await db.close();
  }
});

test('mail template escapes HTML, supports absent optional fields and never changes the CRM origin', () => {
  const template = webLeadAlertTemplate({ lead_id: 'lead-id', name: '<img src=x>', email: null, phone: null, score: 55, assigned_consultant: null, qualification: { source_url: 'https://www.trataimobiliaria.pt/pedregais/' } });
  assert.ok(template.html.includes('&lt;img src=x&gt;'));
  assert.ok(!template.html.includes('<img src=x>'));
  assert.match(template.text, /Morna/);
  assert.ok(template.html.includes('https://www.trataimobiliaria.pt/crm/leads/lead-id'));
});
