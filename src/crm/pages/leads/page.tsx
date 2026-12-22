import Link from "@crm/lib/link";
import {
  CONTACT_TYPE,
  LEAD_SOURCE,
  LEAD_STATUS,
  eur,
  fmtDate,
  relativeTime,
  toneOf,
} from "@crm/lib/utils";
import { groupCount, matchesForContact, userName } from "@crm/lib/data";
import { buildOptions } from "@crm/lib/options";
import {
  CONTACT_TYPES,
  LEAD_STATUSES,
  SOURCES,
  contactFields,
} from "@crm/lib/fields";
import {
  Avatar,
  Badge,
  Card,
  EmptyState,
  PageHeader,
  ScoreRing,
  SectionCard,
  StatCard,
} from "@crm/components/ui";
import {
  CreateButton,
  DeleteButton,
  EditButton,
  InlineSelect,
} from "@crm/components/forms";
import { Donut } from "@crm/components/charts";
import { IconMail, IconPhone, IconUsers } from "@crm/components/icons";

type SP = {
  q?: string;
  status?: string;
  source?: string;
  type?: string;
  agent?: string;
  sort?: string;
};

export default function LeadsPage({
  core,
  params = {},
  searchParams = {},
}: {
  core: any;
  params?: any;
  searchParams?: any;
}) {
  const sp = searchParams;
  const opt = buildOptions(core);
  const q = (sp.q ?? "").toLowerCase();

  const rows = core.contacts
    .filter((c) => {
      if (sp.status && c.status !== sp.status) return false;
      if (sp.source && c.source !== sp.source) return false;
      if (sp.type && c.type !== sp.type) return false;
      if (sp.agent && c.assignedTo !== sp.agent) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        (c.email ?? "").toLowerCase().includes(q) ||
        (c.phone ?? "").includes(q) ||
        (c.preferredLocation ?? "").toLowerCase().includes(q)
      );
    })
    .sort((a, b) => {
      switch (sp.sort) {
        case "score":
          return b.score - a.score;
        case "recent":
          return (
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
        case "name":
          return a.name.localeCompare(b.name);
        case "budget":
          return Number(b.budgetMax ?? 0) - Number(a.budgetMax ?? 0);
        default:
          return b.score - a.score;
      }
    });

  const st = (s: string) =>
    `/crm/leads?${new URLSearchParams({ ...sp, status: s === "todos" ? "" : s })}`;
  const counts = {
    todos: core.contacts.length,
    novo: core.contacts.filter((c) => c.status === "novo").length,
    qualificado: core.contacts.filter((c) => c.status === "qualificado").length,
    em_negociacao: core.contacts.filter((c) => c.status === "em_negociacao")
      .length,
    cliente: core.contacts.filter((c) => c.status === "cliente").length,
    perdido: core.contacts.filter((c) => c.status === "perdido").length,
  };
  const sources = groupCount(
    core.contacts,
    (c) => LEAD_SOURCE[c.source] ?? c.source,
  )
    .slice(0, 6)
    .map((x, i) => ({
      ...x,
      color: ["#7cfa27", "#14b8a6", "#3b82f6", "#a855f7", "#f59e0b", "#ec4899"][
        i % 6
      ],
    }));

  const stale = core.contacts.filter(
    (c) =>
      c.status !== "perdido" &&
      c.status !== "cliente" &&
      (!c.lastContactAt ||
        Date.now() - new Date(c.lastContactAt).getTime() > 7 * 86_400_000),
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Leads & Clientes"
        subtitle="Base de dados central: cada lead liga-se a imóveis compatíveis, negócios, visitas, tarefas e comunicações."
        icon={<IconUsers />}
        actions={
          <CreateButton
            entity="contacts"
            label="Novo lead"
            fields={contactFields(opt)}
            title="Novo lead / cliente"
            wide
          />
        }
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {Object.entries(counts).map(([key, value]) => {
          const tone =
            key === "todos"
              ? { label: "Todos", cls: "bg-white/5 text-t2", dot: "#94a3b8" }
              : toneOf(LEAD_STATUS, key);
          const active = (sp.status ?? "todos") === key;
          return (
            <Link key={key} href={st(key)}>
              <Card
                hover
                className={`p-3.5 ${active ? "border-accent/50 shadow-[0_0_0_1px_rgba(124,250,39,.25)]" : ""}`}
              >
                <div className="flex items-center gap-2">
                  <span
                    className="size-2 rounded-full"
                    style={{ background: tone.dot }}
                  />
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-t4">
                    {tone.label}
                  </span>
                </div>
                <p className="mt-1 text-2xl font-bold text-t1">{value}</p>
              </Card>
            </Link>
          );
        })}
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_320px]">
        <SectionCard
          title={`${rows.length} contactos`}
          subtitle="Clique no nome para abrir a ficha completa"
          bodyClass="p-0"
          action={
            <form className="flex flex-wrap items-center gap-2">
              <input
                name="q"
                defaultValue={sp.q}
                placeholder="Nome, e-mail, telefone…"
                className="field !w-48"
              />
              <select
                name="status"
                defaultValue={sp.status ?? ""}
                className="field !w-36"
              >
                <option value="">Todos os estados</option>
                {LEAD_STATUSES.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
              <select
                name="source"
                defaultValue={sp.source ?? ""}
                className="field !w-32"
              >
                <option value="">Origem</option>
                {SOURCES.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
              <select
                name="type"
                defaultValue={sp.type ?? ""}
                className="field !w-32"
              >
                <option value="">Tipo</option>
                {CONTACT_TYPES.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
              <select
                name="agent"
                defaultValue={sp.agent ?? ""}
                className="field !w-36"
              >
                <option value="">Consultor</option>
                {opt.users.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
              <select
                name="sort"
                defaultValue={sp.sort ?? "score"}
                className="field !w-32"
              >
                <option value="score">Pontuação</option>
                <option value="recent">Mais recentes</option>
                <option value="name">Nome (A-Z)</option>
                <option value="budget">Orçamento</option>
              </select>
              <button className="btn-ghost px-3 py-2 text-xs" type="submit">
                Filtrar
              </button>
            </form>
          }
        >
          {rows.length === 0 ? (
            <div className="p-4">
              <EmptyState
                title="Nenhum contacto encontrado"
                hint="Ajuste os filtros ou crie um novo lead."
                icon={<IconUsers />}
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px] text-left">
                <thead className="border-b border-line/60 text-[10.5px] uppercase tracking-wider text-t5">
                  <tr>
                    <th className="px-4 py-2.5">Lead</th>
                    <th className="px-4 py-2.5">Score</th>
                    <th className="px-4 py-2.5">Tipo</th>
                    <th className="px-4 py-2.5">Estado</th>
                    <th className="px-4 py-2.5">Origem</th>
                    <th className="px-4 py-2.5">Orçamento</th>
                    <th className="px-4 py-2.5">Zona / tipologia</th>
                    <th className="px-4 py-2.5">Consultor</th>
                    <th className="px-4 py-2.5">Último contacto</th>
                    <th className="px-4 py-2.5" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/40">
                  {rows.map((c) => {
                    const tone = toneOf(LEAD_STATUS, c.status);
                    const matches = matchesForContact(core, c).length;
                    return (
                      <tr key={c.id} className="table-row text-[13px]">
                        <td className="px-4 py-2.5">
                          <Link
                            href={`/crm/leads/${c.id}`}
                            className="font-semibold text-t1 hover:text-accent"
                          >
                            {c.name}
                          </Link>
                          <div className="mt-0.5 flex items-center gap-2 text-[11px] text-t4">
                            {c.email ? (
                              <span className="inline-flex items-center gap-1">
                                <IconMail width={11} height={11} /> {c.email}
                              </span>
                            ) : null}
                            {c.phone ? (
                              <span className="inline-flex items-center gap-1">
                                <IconPhone width={11} height={11} /> {c.phone}
                              </span>
                            ) : null}
                          </div>
                        </td>
                        <td className="px-4 py-2.5">
                          <ScoreRing value={c.score} size={36} />
                        </td>
                        <td className="px-4 py-2.5 text-t3">
                          {CONTACT_TYPE[c.type]}
                        </td>
                        <td className="px-4 py-2.5">
                          <InlineSelect
                            entity="contacts"
                            id={c.id}
                            field="status"
                            value={c.status}
                            options={LEAD_STATUSES}
                            className="!w-36"
                          />
                        </td>
                        <td className="px-4 py-2.5 text-t3">
                          {LEAD_SOURCE[c.source]}
                        </td>
                        <td className="px-4 py-2.5 text-t3">
                          {c.budgetMax ? eur(c.budgetMax) : "—"}
                          {c.budgetMin ? (
                            <span className="block text-[10.5px] text-t5">
                              mín. {eur(c.budgetMin)}
                            </span>
                          ) : null}
                        </td>
                        <td className="px-4 py-2.5 text-t3">
                          {c.preferredLocation ?? "—"}
                          {matches > 0 ? (
                            <span className="mt-0.5 block text-[10.5px] font-semibold text-accent">
                              {matches} imóveis compatíveis
                            </span>
                          ) : null}
                        </td>
                        <td className="px-4 py-2.5">
                          <span className="flex items-center gap-2 text-t3">
                            <Avatar
                              name={userName(core, c.assignedTo)}
                              color={
                                core.userById.get(c.assignedTo ?? "")
                                  ?.avatarColor ?? "#7cfa27"
                              }
                              size={24}
                            />
                            <span className="truncate">
                              {userName(core, c.assignedTo).split(" ")[0]}
                            </span>
                          </span>
                        </td>
                        <td className="px-4 py-2.5 text-[11.5px] text-t4">
                          {relativeTime(c.lastContactAt)}
                        </td>
                        <td className="px-4 py-2.5">
                          <div className="flex justify-end gap-1.5">
                            <Link
                              href={`/crm/leads/${c.id}`}
                              className="rounded-lg border border-line px-2.5 py-1.5 text-xs font-medium text-t3 transition hover:border-accent/40 hover:text-accent"
                            >
                              Abrir
                            </Link>
                            <EditButton
                              entity="contacts"
                              row={c as unknown as Record<string, unknown>}
                              fields={contactFields(opt)}
                              label="Editar"
                              wide
                              title={c.name}
                            />
                            <DeleteButton
                              entity="contacts"
                              id={c.id}
                              confirmText={`Eliminar ${c.name}?`}
                            />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </SectionCard>

        <div className="space-y-4">
          <SectionCard title="Origem dos leads" subtitle="Canais de aquisição">
            <Donut
              data={sources}
              centerLabel="total"
              centerValue={String(core.contacts.length)}
              size={140}
              thickness={18}
            />
          </SectionCard>

          <SectionCard
            title="Sem contacto há +7 dias"
            subtitle={`${stale.length} leads por reativar`}
          >
            {stale.length === 0 ? (
              <p className="text-xs text-t4">
                Todos os leads foram contactados recentemente. 🎉
              </p>
            ) : (
              <ul className="space-y-1.5">
                {stale.slice(0, 7).map((c) => (
                  <li key={c.id}>
                    <Link
                      href={`/crm/leads/${c.id}`}
                      className="flex items-center gap-2 rounded-lg px-2 py-1.5 transition hover:bg-white/[0.04]"
                    >
                      <Avatar name={c.name} size={24} color="#f59e0b" />
                      <span className="min-w-0 flex-1 truncate text-[12px] text-t2">
                        {c.name}
                      </span>
                      <span className="shrink-0 text-[10.5px] text-t5">
                        {relativeTime(c.lastContactAt)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>

          <SectionCard title="Estado da carteira" subtitle="Resumo rápido">
            <div className="grid grid-cols-2 gap-2">
              <StatCard
                label="Score médio"
                value={String(
                  Math.round(
                    core.contacts.reduce((s, c) => s + c.score, 0) /
                      Math.max(1, core.contacts.length),
                  ),
                )}
                color="#3b82f6"
              />
              <StatCard
                label="Leads quentes"
                value={String(
                  core.contacts.filter(
                    (c) => c.score >= 75 && c.status !== "perdido",
                  ).length,
                )}
                color="#7cfa27"
              />
            </div>
            <p className="mt-3 text-[11px] text-t4">
              Última entrada:{" "}
              <b className="text-t2">
                {core.contacts[0]
                  ? `${core.contacts[0].name} · ${fmtDate(core.contacts[0].createdAt)}`
                  : "—"}
              </b>
            </p>
          </SectionCard>

          <Card className="p-4">
            <p className="text-[12px] leading-relaxed text-t3">
              <b className="text-accent">Ligação ao website:</b> os formulários
              de{" "}
              <Link href="/" className="text-accent underline">
                trataimobiliaria.pt
              </Link>{" "}
              (pedido de contacto e avaliação gratuita) criam automaticamente
              lead, tarefa de SLA 24h e notificação para o consultor.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
