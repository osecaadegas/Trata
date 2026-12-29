// @ts-check
import { leadTemperature, qualificationAnswers } from '../../src/crm/lib/qualification.mjs';
import { SITE_URL } from '../_utils/email.js';

/** @param {unknown} value */
const escape = (value) => String(value ?? '—').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/** @param {import('../../src/crm/lib/web-lead-types').WebLeadAlertPayload} lead */
export function webLeadAlertTemplate(lead) {
  const q = lead.qualification || {};
  const price = q.property_price != null ? new Intl.NumberFormat('pt-PT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(q.property_price) : '';
  const property = [q.property_title || q.source_property_title, price].filter(Boolean).join(' · ') || 'Pedido pelo website';
  const subject = `[Nova Lead] ${lead.name} — ${property}${q.financing_method ? ` (${q.financing_method})` : ''}`.replace(/[\r\n]/g, ' ');
  const profileUrl = new URL(`/crm/leads/${encodeURIComponent(lead.lead_id)}`, SITE_URL).href;
  const rows = [
    ['Nome', lead.name], ['Telemóvel', lead.phone], ['Email', lead.email], ['Imóvel de origem', property],
    ...qualificationAnswers(q), ['Pontuação / temperatura', `${lead.score}/100 · ${leadTemperature(lead.score)}`],
    ['Consultor responsável', lead.assigned_consultant || 'Por atribuir'],
  ];
  return {
    subject,
    text: ['Nova lead — Trata Imobiliária', ...rows.map(([label, value]) => `${label}: ${value || '—'}`), `Abrir ficha no CRM: ${profileUrl}`].join('\n'),
    html: `<!doctype html><html lang="pt-PT"><body style="margin:0;background:#f1f5f9;font-family:Arial,sans-serif;color:#0f172a"><main style="max-width:640px;margin:32px auto;background:#fff;padding:28px;border-radius:12px"><h1 style="font-size:24px">Nova lead — Trata Imobiliária</h1><p>Foi recebido um novo pedido de visita através do website.</p><table style="width:100%;border-collapse:collapse">${rows.map(([label, value]) => `<tr><th style="padding:10px 12px;text-align:left;vertical-align:top;border-bottom:1px solid #e2e8f0">${escape(label)}</th><td style="padding:10px 12px;border-bottom:1px solid #e2e8f0">${escape(value)}</td></tr>`).join('')}</table><p style="margin-top:28px"><a href="${escape(profileUrl)}" style="background:#0f766e;color:#fff;text-decoration:none;padding:14px 20px;border-radius:8px;display:inline-block">Abrir ficha da lead no CRM</a></p></main></body></html>`,
  };
}
