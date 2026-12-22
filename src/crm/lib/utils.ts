export function cn(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(" ");
}

/* ------------------------------------------------------------- formatação */

export const eur = (v: number | string | null | undefined) =>
  new Intl.NumberFormat("pt-PT", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  }).format(Number(v ?? 0));

export const compactEur = (v: number | string | null | undefined) => {
  const n = Number(v ?? 0);
  if (n >= 1_000_000)
    return `${(n / 1_000_000).toFixed(n >= 10_000_000 ? 0 : 1).replace(".", ",")}M €`;
  if (n >= 1_000) return `${Math.round(n / 1_000)}k €`;
  return `${n} €`;
};

export const num = (v: number | string | null | undefined) =>
  new Intl.NumberFormat("pt-PT").format(Number(v ?? 0));

export const pct = (v: number | string | null | undefined) =>
  `${Number(v ?? 0).toFixed(0)}%`;

export function fmtDate(v: Date | string | null | undefined) {
  if (!v) return "—";
  const d = typeof v === "string" ? new Date(v) : v;
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("pt-PT", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function fmtDateTime(v: Date | string | null | undefined) {
  if (!v) return "—";
  const d = typeof v === "string" ? new Date(v) : v;
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("pt-PT", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function fmtTime(v: Date | string | null | undefined) {
  if (!v) return "—";
  const d = typeof v === "string" ? new Date(v) : v;
  return d.toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" });
}

export function relativeTime(v: Date | string | null | undefined) {
  if (!v) return "nunca";
  const d = typeof v === "string" ? new Date(v) : v;
  const diff = Date.now() - d.getTime();
  const min = Math.round(diff / 60000);
  if (min < 1) return "agora mesmo";
  if (min < 60) return `há ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `há ${h} h`;
  const days = Math.round(h / 24);
  if (days < 31) return `há ${days} d`;
  const months = Math.round(days / 30);
  if (months < 12) return `há ${months} mes${months > 1 ? "es" : ""}`;
  return `há ${Math.round(months / 12)} ano(s)`;
}

export function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

/* ---------------------------------------------------------------- labels */

type Tone = {
  label: string;
  cls: string;
  dot: string;
  hex: string;
};

const tone = (label: string, bg: string, fg: string, hex: string): Tone => ({
  label,
  cls: `${bg} ${fg}`,
  dot: hex,
  hex,
});

export const LEAD_STATUS: Record<string, Tone> = {
  novo: tone("Novo", "bg-info/15 text-[#93c5fd]", "#3b82f6", "#3b82f6"),
  contactado: tone(
    "Contactado",
    "bg-violet/15 text-[#d8b4fe]",
    "#a855f7",
    "#a855f7",
  ),
  qualificado: tone(
    "Qualificado",
    "bg-accent/15 text-accent",
    "#7cfa27",
    "#7cfa27",
  ),
  em_negociacao: tone(
    "Em negociação",
    "bg-warn/15 text-[#fcd34d]",
    "#f59e0b",
    "#f59e0b",
  ),
  cliente: tone("Cliente", "bg-teal/15 text-[#5eead4]", "#14b8a6", "#14b8a6"),
  perdido: tone("Perdido", "bg-danger/15 text-[#fca5a5]", "#ef4444", "#ef4444"),
  inativo: tone("Inativo", "bg-white/5 text-t4", "#64748b", "#64748b"),
};

export const DEAL_STAGE: Record<string, Tone> = {
  novo: tone("Novo", "bg-info/15 text-[#93c5fd]", "#3b82f6", "#3b82f6"),
  qualificado: tone(
    "Qualificado",
    "bg-violet/15 text-[#d8b4fe]",
    "#a855f7",
    "#a855f7",
  ),
  visita: tone("Visita", "bg-warn/15 text-[#fcd34d]", "#f59e0b", "#f59e0b"),
  proposta: tone(
    "Proposta",
    "bg-[#f97316]/15 text-[#fdba74]",
    "#f97316",
    "#f97316",
  ),
  cpcv: tone("CPCV", "bg-teal/15 text-[#5eead4]", "#14b8a6", "#14b8a6"),
  escritura: tone(
    "Escritura",
    "bg-accent/20 text-accent",
    "#7cfa27",
    "#7cfa27",
  ),
  ganho: tone("Ganho", "bg-accent/25 text-accent-mist", "#4ade80", "#4ade80"),
  perdido: tone("Perdido", "bg-danger/15 text-[#fca5a5]", "#ef4444", "#ef4444"),
};

export const PIPELINE_ORDER = [
  "novo",
  "qualificado",
  "visita",
  "proposta",
  "cpcv",
  "escritura",
  "ganho",
  "perdido",
] as const;

export const PROPERTY_STATUS: Record<string, Tone> = {
  angariacao: tone(
    "Angariação",
    "bg-info/15 text-[#93c5fd]",
    "#3b82f6",
    "#3b82f6",
  ),
  ativo: tone("Ativo", "bg-accent/15 text-accent", "#7cfa27", "#7cfa27"),
  exclusivo: tone(
    "Exclusivo",
    "bg-violet/15 text-[#d8b4fe]",
    "#a855f7",
    "#a855f7",
  ),
  reservado: tone(
    "Reservado",
    "bg-warn/15 text-[#fcd34d]",
    "#f59e0b",
    "#f59e0b",
  ),
  vendido: tone("Vendido", "bg-teal/20 text-[#5eead4]", "#14b8a6", "#14b8a6"),
  arrendado: tone(
    "Arrendado",
    "bg-teal/15 text-[#99f6e4]",
    "#0d9488",
    "#0d9488",
  ),
  suspenso: tone("Suspenso", "bg-white/5 text-t4", "#64748b", "#64748b"),
};

export const PROPERTY_TYPE: Record<string, string> = {
  moradia: "Moradia",
  apartamento: "Apartamento",
  terreno: "Terreno",
  quinta: "Quinta / Herdade",
  loja: "Loja",
  escritorio: "Escritório",
  armazem: "Armazém",
  predio: "Prédio",
  garagem: "Garagem",
  imovel_negocio: "Imóvel com Negócio",
};

export const BUSINESS_TYPE: Record<string, string> = {
  venda: "Venda",
  arrendamento: "Arrendamento",
  trespasse: "Trespasse",
  cedencia: "Cedência",
};

export const CONTACT_TYPE: Record<string, string> = {
  comprador: "Comprador",
  vendedor: "Vendedor",
  arrendatario: "Arrendatário",
  senhorio: "Senhorio",
  investidor: "Investidor",
  parceiro: "Parceiro",
};

export const LEAD_SOURCE: Record<string, string> = {
  website: "Website",
  idealista: "Idealista",
  imovirtual: "Imovirtual",
  supercasa: "Supercasa",
  facebook: "Facebook",
  instagram: "Instagram",
  google: "Google",
  telefone: "Telefone",
  referencia: "Referência",
  porta_fria: "Porta fria",
  evento: "Evento",
  outro: "Outro",
};

export const ACTIVITY_TYPE: Record<string, string> = {
  tarefa: "Tarefa",
  chamada: "Chamada",
  email: "E-mail",
  reuniao: "Reunião",
  visita: "Visita",
  whatsapp: "WhatsApp",
  follow_up: "Follow-up",
};

export const ACTIVITY_STATUS: Record<string, Tone> = {
  pendente: tone("Pendente", "bg-warn/15 text-[#fcd34d]", "#f59e0b", "#f59e0b"),
  em_curso: tone("Em curso", "bg-info/15 text-[#93c5fd]", "#3b82f6", "#3b82f6"),
  concluida: tone(
    "Concluída",
    "bg-accent/15 text-accent",
    "#7cfa27",
    "#7cfa27",
  ),
  cancelada: tone("Cancelada", "bg-white/5 text-t4", "#64748b", "#64748b"),
};

export const PRIORITY: Record<string, Tone> = {
  baixa: tone("Baixa", "bg-white/5 text-t3", "#64748b", "#64748b"),
  media: tone("Média", "bg-info/15 text-[#93c5fd]", "#3b82f6", "#3b82f6"),
  alta: tone("Alta", "bg-warn/15 text-[#fcd34d]", "#f59e0b", "#f59e0b"),
  urgente: tone("Urgente", "bg-danger/15 text-[#fca5a5]", "#ef4444", "#ef4444"),
};

export const VISIT_STATUS: Record<string, Tone> = {
  agendada: tone("Agendada", "bg-info/15 text-[#93c5fd]", "#3b82f6", "#3b82f6"),
  confirmada: tone(
    "Confirmada",
    "bg-violet/15 text-[#d8b4fe]",
    "#a855f7",
    "#a855f7",
  ),
  realizada: tone(
    "Realizada",
    "bg-accent/15 text-accent",
    "#7cfa27",
    "#7cfa27",
  ),
  no_show: tone(
    "Não compareceu",
    "bg-danger/15 text-[#fca5a5]",
    "#ef4444",
    "#ef4444",
  ),
  cancelada: tone("Cancelada", "bg-white/5 text-t4", "#64748b", "#64748b"),
  reagendada: tone(
    "Reagendada",
    "bg-warn/15 text-[#fcd34d]",
    "#f59e0b",
    "#f59e0b",
  ),
};

export const CAMPAIGN_STATUS: Record<string, Tone> = {
  rascunho: tone("Rascunho", "bg-white/5 text-t3", "#64748b", "#64748b"),
  ativa: tone("Ativa", "bg-accent/15 text-accent", "#7cfa27", "#7cfa27"),
  pausada: tone("Pausada", "bg-warn/15 text-[#fcd34d]", "#f59e0b", "#f59e0b"),
  concluida: tone(
    "Concluída",
    "bg-teal/15 text-[#5eead4]",
    "#14b8a6",
    "#14b8a6",
  ),
  cancelada: tone(
    "Cancelada",
    "bg-danger/15 text-[#fca5a5]",
    "#ef4444",
    "#ef4444",
  ),
};

export const VALUATION_STATUS: Record<string, Tone> = {
  recebido: tone("Recebido", "bg-info/15 text-[#93c5fd]", "#3b82f6", "#3b82f6"),
  em_analise: tone(
    "Em análise",
    "bg-violet/15 text-[#d8b4fe]",
    "#a855f7",
    "#a855f7",
  ),
  visita_marcada: tone(
    "Visita marcada",
    "bg-warn/15 text-[#fcd34d]",
    "#f59e0b",
    "#f59e0b",
  ),
  concluida: tone(
    "Concluída",
    "bg-accent/15 text-accent",
    "#7cfa27",
    "#7cfa27",
  ),
  enviada: tone("Enviada", "bg-teal/15 text-[#5eead4]", "#14b8a6", "#14b8a6"),
  recusada: tone(
    "Recusada",
    "bg-danger/15 text-[#fca5a5]",
    "#ef4444",
    "#ef4444",
  ),
};

export const CHANNEL: Record<string, string> = {
  email: "E-mail",
  telefone: "Telefone",
  whatsapp: "WhatsApp",
  sms: "SMS",
  reuniao: "Reunião",
  presencial: "Presencial",
  portal: "Portal",
};

export const DOC_TYPE: Record<string, string> = {
  contrato_mediacao: "Contrato de Mediação",
  cpcv: "CPCV",
  escritura: "Escritura",
  caderneta_predial: "Caderneta Predial",
  certidao_permanente: "Certidão Permanente",
  avaliacao: "Relatório de Avaliação",
  fotografias: "Fotografias",
  planta: "Planta",
  identificacao: "Identificação",
  comprovativo: "Comprovativo",
  outro: "Outro",
};

export const USER_ROLE: Record<string, string> = {
  admin: "Administrador",
  diretor: "Diretor Comercial",
  consultor: "Consultor",
  marketing: "Marketing",
  assistente: "Assistente",
};

export const DISTRICTS = [
  "Braga",
  "Viana do Castelo",
  "Porto",
  "Coimbra",
  "Vila Real",
  "Aveiro",
];

export const toneOf = (
  map: Record<string, Tone>,
  key: string | null | undefined,
): Tone =>
  map[key ?? ""] ??
  tone(String(key ?? "—"), "bg-white/5 text-t3", "#64748b", "#64748b");

export function scoreColor(score: number) {
  if (score >= 75) return "#7cfa27";
  if (score >= 50) return "#14b8a6";
  if (score >= 25) return "#f59e0b";
  return "#ef4444";
}

export function daysUntil(v: Date | string | null | undefined) {
  if (!v) return null;
  const d = typeof v === "string" ? new Date(v) : v;
  return Math.ceil((d.getTime() - Date.now()) / 86_400_000);
}
