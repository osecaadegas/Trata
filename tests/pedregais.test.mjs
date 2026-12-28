import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import vm from 'node:vm';

process.env.VITE_SUPABASE_URL = 'https://example.supabase.co';
process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-key';
process.env.RESEND_API_KEY = 're_test';
process.env.PROPERTY_INQUIRY_EMAIL = 'agency@example.com';
const { default: handler, PROPERTY_ID } = await import('../api/pedregais-inquiry.js');
const page = fs.readFileSync(new URL('../public/pedregais/index.html', import.meta.url), 'utf8');
const valid = { id: '12345678-1234-4234-8234-123456789abc', nome: 'Buyer Example', telemovel: '+351 912 345 678',
  email: 'buyer@example.com', pagamento: 'Capitais próprios', prazo: 'Nos próximos 3 meses', visita: 'Presencial',
  privacidade: 'on', utm_source: 'facebook', utm_campaign: 'pedregais', utm_content: 'garden' };
const request = (body, extra = {}) => new Request('https://www.trataimobiliaria.pt/api/pedregais-inquiry', {
  method: 'POST', headers: { 'Content-Type': 'application/json', origin: 'https://www.trataimobiliaria.pt', ...extra }, body: JSON.stringify(body),
});

test('Pedregais assets, standalone routes, metadata and scripts are installable', () => {
  assert.match(page, /data-endpoint="\/api\/pedregais-inquiry"/);
  assert.match(page, /name="robots" content="noindex"/);
  assert.match(page, /og:image" content="https:\/\/www.trataimobiliaria.pt\/pedregais\/assets\//);
  const assets = [...new Set(page.match(/\/pedregais\/assets\/[\w.-]+/g))];
  for (const asset of assets) assert.ok(fs.existsSync(new URL(`../public${asset}`, import.meta.url)), asset);
  const scripts = [...page.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  for (const [, script] of scripts) new vm.Script(script);
  const routing = JSON.parse(fs.readFileSync(new URL('../vercel.json', import.meta.url)));
  assert.equal(routing.redirects.find(r => r.source === '/pedregais').destination, '/pedregais/');
  assert.equal(routing.rewrites.find(r => r.source === '/pedregais/').destination, '/pedregais/index.html');
  assert.ok(!new RegExp(`^${routing.rewrites.at(-1).source}$`).test('/pedregais/assets/121428-m.jpg'));
});

test('Meta pixel never loads before consent and restores only an explicit acceptance', () => {
  const script = [...page.matchAll(/<script>([\s\S]*?)<\/script>/g)][0][1];
  for (const preference of [null, 'nao', 'sim']) {
    let injected = 0;
    const context = { localStorage: { getItem: () => preference },
      document: { createElement: () => ({}), getElementsByTagName: () => [{ parentNode: { insertBefore() { injected++; } } }] } };
    context.window = context;
    vm.runInNewContext(script, context);
    assert.equal(injected, preference === 'sim' ? 1 : 0);
    assert.equal(context.TRATA_CONSENT, preference === 'sim');
  }
  assert.match(page, /if \(window.TRATA_CONSENT && window.fbq\)/);
});

test('visit endpoint rejects invalid consent, choices, payloads and foreign origins without database calls', async () => {
  const original = globalThis.fetch;
  globalThis.fetch = () => { throw new Error('No network allowed for invalid input'); };
  try {
    for (const patch of [{ privacidade: false }, { pagamento: 'other' }, { telemovel: '123' }, { id: 'invalid' }, { nome: {} }, { email: [] }]) {
      assert.equal((await handler(request({ ...valid, ...patch }))).status, 400);
    }
    assert.equal((await handler(request(valid, { origin: 'https://foreign.example' }))).status, 403);
    assert.equal((await handler(request(null))).status, 400);
    assert.equal((await handler(new Request('https://www.trataimobiliaria.pt/api/pedregais-inquiry'))).status, 405);
  } finally { globalThis.fetch = original; }
});

test('visit saves answers and consent, links the property, emails agency, and retries without duplicate leads', async () => {
  const original = globalThis.fetch;
  let stored = null, emails = [], failMail = true, inserts = 0;
  globalThis.fetch = async (url, options = {}) => {
    url = String(url);
    if (url.includes('/rpc/check_rate_limit')) return Response.json(true);
    if (url.includes('inquiries?on_conflict')) {
      inserts++;
      const next = JSON.parse(options.body);
      if (stored) return Response.json([]);
      stored = next; return Response.json([stored], { status: 201 });
    }
    if (url.includes('/inquiries?id=') && options.method === 'PATCH') {
      Object.assign(stored, JSON.parse(options.body)); return new Response(null, { status: 204 });
    }
    if (url.includes('/inquiries?id=')) return Response.json([stored]);
    if (url === 'https://api.resend.com/emails') {
      emails.push(options);
      return failMail ? Response.json({ message: 'Test offline' }, { status: 503 }) : Response.json({ id: 'mail-id' });
    }
    throw new Error(`Unexpected fetch ${url}`);
  };
  try {
    assert.equal((await handler(request(valid))).status, 503);
    assert.equal(stored.property_id, PROPERTY_ID);
    assert.equal(stored.privacy_consent, true);
    assert.equal(stored.marketing_consent, false);
    assert.equal(stored.utm_source, 'facebook');
    assert.match(stored.message, /Capitais próprios/);
    assert.match(stored.message, /utm_content: garden/);
    failMail = false;
    const result = await handler(request(valid));
    assert.equal(result.status, 200);
    assert.equal((await result.json()).success, true);
    assert.equal(inserts, 2);
    assert.equal(emails[0].headers['Idempotency-Key'], emails[1].headers['Idempotency-Key']);
    assert.deepEqual(JSON.parse(emails[1].body).to, ['agency@example.com']);
    assert.match(JSON.parse(emails[1].body).html, /Capitais próprios/);
    assert.equal((await handler(request(valid))).status, 200);
    assert.equal(emails.length, 2, 'acknowledged emails are not resent');
    assert.equal((await handler(request({ ...valid, email: 'different@example.com' }))).status, 409);
  } finally { globalThis.fetch = original; }
});

test('rate limit and database errors do not report success or send email', async () => {
  const original = globalThis.fetch;
  try {
    globalThis.fetch = async () => Response.json(false);
    assert.equal((await handler(request(valid))).status, 429);
    globalThis.fetch = async url => String(url).includes('/rpc/') ? Response.json(true) : new Response(null, { status: 500 });
    assert.equal((await handler(request(valid))).status, 503);
  } finally { globalThis.fetch = original; }
});
