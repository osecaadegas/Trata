// @ts-check
import { waitUntil } from '@vercel/functions';
import { sendEmailResend, PROPERTY_INQUIRY_EMAIL } from './email.js';
import { webLeadAlertTemplate } from '../_templates/web-lead-alert.js';

/** @param {string} path @param {Record<string, unknown>} body */
async function rpc(path, body) {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error('CRM alert database configuration missing');
  const response = await fetch(`${url}/rest/v1/rpc/${path}`, {
    method: 'POST', headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body), signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error(`CRM alert RPC ${path}: ${response.status}`);
  return response.json();
}

/** Process a durable, service-only outbox entry after the inquiry transaction commits.
 * @param {string} inquiryId */
export async function sendWebLeadAlert(inquiryId) {
  /** @type {import('../../src/crm/lib/web-lead-types').WebLeadAlertClaim | null} */
  let claim = null;
  try {
    const raw = process.env.CRM_SALES_ALERT_RECIPIENTS;
    const override = raw ? [...new Set(raw.split(/[,;\s]+/).map(v => v.trim().toLowerCase()).filter(Boolean))] : null;
    if (override && (override.length > 50 || override.some(v => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)))) throw new Error('Invalid CRM_SALES_ALERT_RECIPIENTS');
    claim = await rpc('crm_claim_web_lead_alert', { p_inquiry_id: inquiryId, p_recipients: override, p_fallback: PROPERTY_INQUIRY_EMAIL });
    if (!claim) return;
    if (!claim.recipients.length || claim.recipients.length > 50) throw new Error('CRM sales recipient count outside provider limits');
    const template = webLeadAlertTemplate(claim.payload);
    const sent = await sendEmailResend({ to: claim.recipients, replyTo: claim.payload.email || undefined,
      ...template, idempotencyKey: `crm-web-lead/${claim.id}` });
    const marked = await rpc('crm_complete_web_lead_alert', { p_alert_id: claim.id, p_token: claim.token, p_provider_id: sent.messageId });
    if (!marked) throw new Error('CRM alert acknowledgement not recorded');
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown notification failure';
    console.error('CRM web lead alert failed', { inquiryId, error: message });
    if (claim) {
      try { await rpc('crm_complete_web_lead_alert', { p_alert_id: claim.id, p_token: claim.token, p_error: message }); }
      catch { console.error('CRM alert failure could not be recorded', { inquiryId }); }
    }
  }
}

/** Vercel keeps the background promise alive after returning the successful submission.
 * @param {string} inquiryId */
export function scheduleWebLeadAlert(inquiryId) {
  try { waitUntil(sendWebLeadAlert(inquiryId)); }
  catch { console.error('CRM alert scheduling failed', { inquiryId }); }
}
