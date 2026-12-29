import { SITE_URL } from './_utils/email.js';
import { scheduleWebLeadAlert } from './_utils/crm-lead-alerts.js';

export const config = { runtime: 'edge' };
export const PROPERTY_ID = '4e68a24a-d3e5-4701-8247-20501318857e';
const TITLE = 'Moradia T4 de Pedregais, Vila Verde';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const choices = {
  pagamento: ['Capitais próprios', 'Crédito habitação já aprovado', 'Crédito habitação por pedir', 'Preciso de vender a minha casa primeiro'],
  prazo: ['Nos próximos 3 meses', 'Entre 3 e 6 meses', 'Daqui a mais de 6 meses'],
  visita: ['Presencial', 'Online, video chamada', 'Online, dentro da casa com o consultor'],
};
const text = (value, max) => typeof value === 'string' ? value.trim().slice(0, max) : '';
const reply = (status, data) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });

export function createPedregaisHandler({ scheduleAlert = scheduleWebLeadAlert } = {}) {
return async function handler(request) {
  if (request.method !== 'POST') return reply(405, { error: 'Método não permitido.' });
  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin) return reply(403, { error: 'Origem inválida.' });
  if (!request.headers.get('content-type')?.includes('application/json')) return reply(415, { error: 'Envie JSON.' });
  let data;
  try {
    const raw = await request.text();
    if (raw.length > 12000) return reply(413, { error: 'Pedido demasiado longo.' });
    data = JSON.parse(raw);
  } catch { return reply(400, { error: 'Pedido inválido.' }); }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return reply(400, { error: 'Pedido inválido.' });
  if (data.site) return reply(400, { error: 'Pedido inválido.' });
  // Accept current Portuguese fields and canonical webhook names.
  data = { ...data, nome: data.name ?? data.nome, telemovel: data.phone ?? data.telemovel,
    pagamento: data.financing_method ?? data.pagamento, prazo: data.move_timeframe ?? data.prazo,
    visita: data.visit_type ?? data.visita, privacidade: data.privacy_accepted ?? data.privacidade };
  if ((data.property_id && data.property_id !== PROPERTY_ID) || (data.property_slug && data.property_slug !== 'pedregais')) return reply(400, { error: 'Imóvel inválido.' });
  const name = text(data.nome, 150), email = text(data.email, 254).toLowerCase(), phone = text(data.telemovel, 30);
  if (!UUID.test(data.id || '') || name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      !/^\+?[\d\s]{9,30}$/.test(phone) || phone.replace(/\D/g, '').length > 15 ||
      ![true, 'on'].includes(data.privacidade) ||
      Object.entries(choices).some(([field, values]) => !values.includes(data[field]))) {
    return reply(400, { error: 'Confirme os dados e a autorização de contacto.' });
  }
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return reply(503, { error: 'Serviço temporariamente indisponível.' });
  const headers = { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' };
  const db = (path, options = {}) => fetch(`${url}/rest/v1/${path}`, { ...options, headers: { ...headers, ...options.headers }, signal: AbortSignal.timeout(8000) });
  let sourceUrl = `${SITE_URL}/pedregais/`;
  try {
    const submittedUrl = new URL(text(data.source_url ?? data.pagina, 1600));
    if (submittedUrl.origin === new URL(SITE_URL).origin && /^\/pedregais\/?$/.test(submittedUrl.pathname)) sourceUrl = submittedUrl.origin + submittedUrl.pathname + submittedUrl.search;
  } catch { /* Older forms did not send a source URL. */ }
  try {
    const ip = text(request.headers.get('x-forwarded-for')?.split(',')[0] || request.headers.get('x-real-ip'), 80);
    for (const identifier of [email, ...(ip ? [`ip:${ip}`] : [])]) {
      const limit = await db('rpc/check_rate_limit', { method: 'POST', body: JSON.stringify({
        p_identifier: identifier, p_action_type: 'pedregais_visit', p_max_attempts: 5, p_window_minutes: 60,
      }) });
      if (!limit.ok) throw new Error('Rate limit unavailable');
      if (await limit.json() !== true) return reply(429, { error: 'Demasiadas tentativas. Tente mais tarde.' });
    }
    const message = [
      'Pedido de visita — LP Pedregais', `Como pretende comprar: ${data.pagamento}`,
      `Quando pretende mudar-se: ${data.prazo}`, `Visita: ${data.visita}`,
      'Autorização de contacto e política de privacidade: aceite.',
      `Página: ${SITE_URL}/pedregais/`,
      ...['utm_source', 'utm_medium', 'utm_campaign', 'utm_content'].filter(k => text(data[k], 200)).map(k => `${k}: ${text(data[k], 200)}`),
    ].join('\n');
    const inquiry = {
      id: data.id, name, email, phone, message, property_id: PROPERTY_ID, property_title: TITLE,
      inquiry_type: 'visit', preferred_contact: 'telefone', status: 'new', source: 'website',
      marketing_consent: false, privacy_consent: true, consent_timestamp: new Date().toISOString(), consent_ip: ip || null,
      utm_source: text(data.utm_source, 200) || null, utm_medium: text(data.utm_medium, 200) || null,
      utm_campaign: text(data.utm_campaign, 200) || null, user_agent: text(request.headers.get('user-agent'), 500),
      notes: JSON.stringify({ landing: 'pedregais', notificationSent: false }),
      qualification: {
        form_id: 'pedregais', financing_method: data.pagamento, move_timeframe: data.prazo,
        visit_type: data.visita, privacy_accepted: true, source_url: sourceUrl,
        property_id: PROPERTY_ID, property_slug: 'pedregais', source_property_title: 'Moradia T4 · Vila Verde',
        source_property_municipality: 'Vila Verde', source_property_district: 'Braga',
      },
    };
    const inserted = await db('inquiries?on_conflict=id', { method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates,return=representation' }, body: JSON.stringify(inquiry) });
    if (!inserted.ok) throw new Error(`Inquiry save failed (${inserted.status})`);
    let [stored] = await inserted.json();
    if (!stored) {
      const existing = await db(`inquiries?id=eq.${data.id}&select=id,email,phone,message,notes,property_id,name`);
      if (!existing.ok) throw new Error('Inquiry retry lookup failed');
      [stored] = await existing.json();
      if (!stored || stored.email !== email || stored.phone !== phone || stored.name !== name || stored.message !== message || stored.property_id !== PROPERTY_ID) {
        return reply(409, { error: 'Este pedido já foi utilizado. Atualize a página para enviar um novo pedido.' });
      }
    }
    // The trigger has committed hydration and the durable outbox. Email cannot fail submission.
    try { scheduleAlert(data.id); } catch { console.error('CRM lead alert could not be scheduled', { inquiryId: data.id }); }
    return reply(200, { success: true, inquiryId: data.id });
  } catch (error) {
    console.error('Pedregais visit request:', error.message);
    return reply(503, { error: 'Não foi possível concluir o envio. Tente novamente ou contacte-nos pelo WhatsApp.' });
  }
}
}
export default createPedregaisHandler();
