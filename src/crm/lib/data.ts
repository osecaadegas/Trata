import type {
  Activity,
  Campaign,
  Communication,
  Contact,
  Deal,
  DocumentRow,
  Notification,
  Property,
  User,
  Valuation,
  Visit,
} from "../db/schema";
export const N = (v: unknown) => Number(v ?? 0);
export const priceOf = (p: Property) => N(p.price);
export const amountOf = (d: Deal) => N(d.amount);
export const commissionOf = (d: Deal) =>
  (N(d.amount) * N(d.commissionPercent)) / 100;
export const budgetOf = (c: Contact) =>
  [N(c.budgetMin), N(c.budgetMax)] as const;

export type Core = {
  users: User[];
  contacts: Contact[];
  properties: Property[];
  deals: Deal[];
  activities: Activity[];
  visits: Visit[];
  communications: Communication[];
  campaigns: Campaign[];
  valuations: Valuation[];
  documents: DocumentRow[];
  notifications: Notification[];
  userById: Map<string, User>;
  contactById: Map<string, Contact>;
  propertyById: Map<string, Property>;
  dealById: Map<string, Deal>;
  campaignById: Map<string, Campaign>;
};

const byId = <T extends { id: string }>(rows: T[]) =>
  new Map(rows.map((r) => [r.id, r]));

export const userName = (core: Core, id: string | null) =>
  id ? (core.userById.get(id)?.name ?? "—") : "Não atribuído";
export const contactName = (core: Core, id: string | null) =>
  id ? (core.contactById.get(id)?.name ?? "—") : "—";
export const propertyRef = (core: Core, id: string | null) =>
  id ? (core.propertyById.get(id)?.reference ?? "—") : "—";

/* --------------------------------------------------- matching (interligação) */

export function matchesForProperty(core: Core, prop: Property) {
  const price = priceOf(prop);
  return core.contacts
    .filter((c) => {
      if (c.status === "perdido" || c.status === "inativo") return false;
      if (
        c.type === "vendedor" ||
        c.type === "senhorio" ||
        c.type === "parceiro"
      )
        return false;
      const [min, max] = budgetOf(c);
      if (max > 0 && price > max * 1.12) return false;
      if (min > 0 && price < min * 0.6) return false;
      const geo =
        !c.preferredDistrict ||
        c.preferredDistrict.toLowerCase() === prop.district?.toLowerCase() ||
        (c.preferredLocation ?? "").toLowerCase() ===
          (prop.municipality ?? "").toLowerCase();
      const type = !c.propertyType || c.propertyType === prop.type;
      return geo || type;
    })
    .map((c) => {
      const [min, max] = budgetOf(c);
      let score = 0;
      if (max > 0 && price <= max) score += 35;
      if (min > 0 && price >= min) score += 10;
      if (c.propertyType === prop.type) score += 25;
      if (c.preferredDistrict && c.preferredDistrict === prop.district)
        score += 20;
      if (
        (c.preferredLocation ?? "").toLowerCase() ===
        (prop.municipality ?? "").toLowerCase()
      )
        score += 10;
      if (!c.bedroomsNeeded || (prop.bedrooms ?? 0) >= c.bedroomsNeeded)
        score += 10;
      return { contact: c, fit: Math.min(100, score) };
    })
    .sort((a, b) => b.fit - a.fit)
    .slice(0, 12);
}

export function matchesForContact(core: Core, contact: Contact) {
  const [min, max] = budgetOf(contact);
  return core.properties
    .filter((p) => {
      if (!["ativo", "exclusivo", "reservado"].includes(p.status)) return false;
      const price = priceOf(p);
      if (max > 0 && price > max * 1.15) return false;
      if (min > 0 && price < min * 0.5) return false;
      if (contact.propertyType && contact.propertyType !== p.type) return false;
      if (contact.preferredDistrict && contact.preferredDistrict !== p.district)
        return false;
      return true;
    })
    .map((p) => {
      const price = priceOf(p);
      let score = 40;
      if (max > 0 && price <= max) score += 25;
      if (min > 0 && price >= min) score += 10;
      if (p.district === contact.preferredDistrict) score += 15;
      if (contact.bedroomsNeeded && (p.bedrooms ?? 0) >= contact.bedroomsNeeded)
        score += 10;
      return { property: p, fit: Math.min(100, score) };
    })
    .sort((a, b) => b.fit - a.fit)
    .slice(0, 12);
}

/* --------------------------------------------------------------- métricas */

export function openDeals(deals: Deal[]) {
  return deals.filter((d) => d.stage !== "ganho" && d.stage !== "perdido");
}

export function pipelineValue(deals: Deal[]) {
  const open = openDeals(deals);
  return {
    count: open.length,
    total: open.reduce((s, d) => s + amountOf(d), 0),
    weighted: open.reduce(
      (s, d) => s + (amountOf(d) * N(d.probability)) / 100,
      0,
    ),
    commission: open.reduce((s, d) => s + commissionOf(d), 0),
  };
}

export function closedDeals(deals: Deal[], sinceDays = 30) {
  const limit = Date.now() - sinceDays * 86_400_000;
  return deals.filter(
    (d) =>
      d.stage === "ganho" && (d.closedAt ?? d.updatedAt).getTime() >= limit,
  );
}

export function conversionRate(deals: Deal[]) {
  const won = deals.filter((d) => d.stage === "ganho").length;
  const lost = deals.filter((d) => d.stage === "perdido").length;
  const total = won + lost || 1;
  return Math.round((won / total) * 100);
}

export function monthKey(d: Date | string | null | undefined) {
  if (!d) return "";
  const date = typeof d === "string" ? new Date(d) : d;
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

export const MONTHS_PT = [
  "jan",
  "fev",
  "mar",
  "abr",
  "mai",
  "jun",
  "jul",
  "ago",
  "set",
  "out",
  "nov",
  "dez",
];

export function lastMonths(count: number) {
  const out: { key: string; label: string }[] = [];
  const now = new Date();
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    out.push({ key: monthKey(d), label: MONTHS_PT[d.getMonth()] });
  }
  return out;
}

export function seriesByMonth<T>(
  rows: T[],
  dateOf: (r: T) => Date | string | null | undefined,
  valueOf: (r: T) => number,
  count = 6,
) {
  const months = lastMonths(count);
  const map = new Map(months.map((m) => [m.key, 0]));
  for (const r of rows) {
    const k = monthKey(dateOf(r));
    if (map.has(k)) map.set(k, (map.get(k) ?? 0) + valueOf(r));
  }
  return months.map((m) => ({ label: m.label, value: map.get(m.key) ?? 0 }));
}

export function groupCount<T>(rows: T[], keyOf: (r: T) => string) {
  const map = new Map<string, number>();
  for (const r of rows) {
    const k = keyOf(r);
    map.set(k, (map.get(k) ?? 0) + 1);
  }
  return [...map.entries()]
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value);
}

export function dashboard(core: Core) {
  const deals = core.deals;
  const pipe = pipelineValue(deals);
  const won30 = closedDeals(deals, 30);
  const now = Date.now();
  const day = 86_400_000;

  const newLeads30 = core.contacts.filter(
    (c) => now - new Date(c.createdAt).getTime() < 30 * day,
  ).length;
  const upcomingVisits = core.visits.filter(
    (v) =>
      ["agendada", "confirmada", "reagendada"].includes(v.status) &&
      v.scheduledAt.getTime() > now - 6 * 3600_000,
  );
  const todayVisits = upcomingVisits.filter(
    (v) => new Date(v.scheduledAt).toDateString() === new Date().toDateString(),
  );
  const overdueTasks = core.activities.filter(
    (a) =>
      a.status !== "concluida" &&
      a.status !== "cancelada" &&
      a.dueAt &&
      a.dueAt.getTime() < now,
  );
  const todayTasks = core.activities.filter(
    (a) =>
      (a.status === "pendente" || a.status === "em_curso") &&
      a.dueAt &&
      new Date(a.dueAt).toDateString() === new Date().toDateString(),
  );
  const activeProperties = core.properties.filter((p) =>
    ["ativo", "exclusivo", "reservado"].includes(p.status),
  );
  const pendingValuations = core.valuations.filter((v) =>
    ["recebido", "em_analise", "visita_marcada"].includes(v.status),
  );

  return {
    pipeline: pipe,
    won30Count: won30.length,
    won30Value: won30.reduce((s, d) => s + amountOf(d), 0),
    won30Commission: won30.reduce((s, d) => s + commissionOf(d), 0),
    conversion: conversionRate(deals),
    leadsTotal: core.contacts.length,
    newLeads30,
    qualifiedLeads: core.contacts.filter((c) => c.status === "qualificado")
      .length,
    hotLeads: core.contacts.filter(
      (c) => c.score >= 75 && c.status !== "perdido",
    ).length,
    visitsUpcoming: upcomingVisits.length,
    visitsToday: todayVisits.length,
    visitsDone30: core.visits.filter(
      (v) =>
        v.status === "realizada" && now - v.scheduledAt.getTime() < 30 * day,
    ).length,
    overdueTasks: overdueTasks.length,
    todayTasks: todayTasks.length,
    openTasks: core.activities.filter(
      (a) => a.status === "pendente" || a.status === "em_curso",
    ).length,
    propertiesTotal: core.properties.length,
    propertiesActive: activeProperties.length,
    portfolioValue: activeProperties.reduce((s, p) => s + priceOf(p), 0),
    pendingValuations: pendingValuations.length,
    unreadNotifications: core.notifications.filter((n) => !n.read).length,
    avgDealCycle: Math.round(
      deals
        .filter((d) => d.stage === "ganho" && d.closedAt)
        .reduce(
          (s, d) =>
            s +
            ((d.closedAt as Date).getTime() - new Date(d.createdAt).getTime()) /
              day,
          0,
        ) /
        Math.max(
          1,
          deals.filter((d) => d.stage === "ganho" && d.closedAt).length,
        ),
    ),
  };
}

export function agentPerformance(core: Core) {
  return core.users
    .filter((u) => u.role !== "marketing")
    .map((u) => {
      const deals = core.deals.filter((d) => d.agentId === u.id);
      const won = deals.filter((d) => d.stage === "ganho");
      const open = openDeals(deals);
      const leads = core.contacts.filter((c) => c.assignedTo === u.id);
      const visits = core.visits.filter((v) => v.agentId === u.id);
      const volume = won.reduce((s, d) => s + amountOf(d), 0);
      const target = N(u.monthlyTarget) || 1;
      return {
        user: u,
        leads: leads.length,
        openDeals: open.length,
        wonDeals: won.length,
        visits: visits.length,
        volume,
        commission: won.reduce((s, d) => s + commissionOf(d), 0),
        pipeline: open.reduce((s, d) => s + amountOf(d), 0),
        conversion: deals.length
          ? Math.round((won.length / deals.length) * 100)
          : 0,
        targetProgress: Math.round((volume / target) * 100),
      };
    })
    .sort((a, b) => b.volume - a.volume);
}
