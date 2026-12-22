import Link from "@crm/lib/link";
import {
  LEAD_SOURCE,
  LEAD_STATUS,
  PIPELINE_ORDER,
  DEAL_STAGE,
  PROPERTY_STATUS,
  VISIT_STATUS,
  compactEur,
  eur,
  fmtDateTime,
  fmtTime,
  relativeTime,
  toneOf,
} from "@crm/lib/utils";
import {
  agentPerformance,
  amountOf,
  commissionOf,
  dashboard,
  groupCount,
  matchesForProperty,
  priceOf,
  seriesByMonth,
  userName,
} from "@crm/lib/data";
import { buildOptions } from "@crm/lib/options";
import {
  AreaChart,
  BarsChart,
  Donut,
  FunnelChart,
  HBars,
} from "@crm/components/charts";
import {
  Avatar,
  Badge,
  Card,
  EmptyState,
  PageHeader,
  Progress,
  ScoreRing,
  SectionCard,
  StatCard,
} from "@crm/components/ui";
import { PropertyCard } from "@crm/components/cards";
import { CreateButton } from "@crm/components/forms";
import {
  activityFields,
  contactFields,
  dealFields,
  visitFields,
} from "@crm/lib/fields";
import {
  IconCalendar,
  IconCheck,
  IconClock,
  IconDoc,
  IconEuro,
  IconHome,
  IconMail,
  IconPhone,
  IconPin,
  IconStar,
  IconTarget,
  IconTrend,
  IconUsers,
} from "@crm/components/icons";

const PALETTE = [
  "#7cfa27",
  "#14b8a6",
  "#3b82f6",
  "#a855f7",
  "#f59e0b",
  "#ec4899",
  "#22c55e",
  "#0d9488",
];

export default function DashboardPage({
  core,
  params = {},
  searchParams = {},
}: {
  core: any;
  params?: any;
  searchParams?: any;
}) {
  const s = dashboard(core);
  const opt = buildOptions(core);

  const funnel = PIPELINE_ORDER.filter((st) => st !== "perdido").map((st) => ({
    label: DEAL_STAGE[st].label,
    value: core.deals.filter((d) => d.stage === st).length,
    color: DEAL_STAGE[st].hex,
  }));

  const won = core.deals.filter((d) => d.stage === "ganho");
  const revenueSeries = seriesByMonth(
    won,
    (d) => d.closedAt ?? d.createdAt,
    (d) => amountOf(d),
    6,
  );
  const commissionSeries = seriesByMonth(
    won,
    (d) => d.closedAt ?? d.createdAt,
    (d) => commissionOf(d),
    6,
  );
  const leadsSeries = seriesByMonth(
    core.contacts,
    (c) => c.createdAt,
    () => 1,
    6,
  );

  const sources = groupCount(
    core.contacts,
    (c) => LEAD_SOURCE[c.source] ?? c.source,
  )
    .slice(0, 6)
    .map((x, i) => ({ ...x, color: PALETTE[i % PALETTE.length] }));

  const agents = agentPerformance(core);
  const now = Date.now();
  const isToday = (d: Date) =>
    new Date(d).toDateString() === new Date().toDateString();

  const agenda = [
    ...core.visits
      .filter(
        (v) =>
          v.scheduledAt.getTime() > now - 3600_000 && isToday(v.scheduledAt),
      )
      .map((v) => ({
        at: v.scheduledAt,
        kind: "Visita",
        title: `${core.propertyById.get(v.propertyId ?? "")?.reference ?? "Imóvel"} · ${core.contactById.get(v.contactId ?? "")?.name ?? "Cliente"}`,
        sub: userName(core, v.agentId),
        href: `/crm/visitas`,
        tone: VISIT_STATUS[v.status],
      })),
    ...core.activities
      .filter(
        (a) =>
          a.dueAt &&
          isToday(a.dueAt) &&
          (a.status === "pendente" || a.status === "em_curso"),
      )
      .map((a) => ({
        at: a.dueAt as Date,
        kind: "Tarefa",
        title: a.title,
        sub: userName(core, a.userId),
        href: "/crm/tarefas",
        tone: {
          label: a.priority,
          cls: "bg-warn/15 text-[#fcd34d]",
          dot: "#f59e0b",
          hex: "#f59e0b",
        },
      })),
  ].sort((a, b) => a.at.getTime() - b.at.getTime());

  const overdue = core.activities
    .filter(
      (a) =>
        a.dueAt &&
        a.dueAt.getTime() < now &&
        a.status !== "concluida" &&
        a.status !== "cancelada",
    )
    .sort((a, b) => (a.dueAt as Date).getTime() - (b.dueAt as Date).getTime())
    .slice(0, 6);

  const expiringDocs = core.documents
    .filter(
      (d) =>
        d.expiresAt && new Date(d.expiresAt).getTime() - now < 45 * 86_400_000,
    )
    .slice(0, 4);

  const hotLeads = [...core.contacts]
    .filter((c) => c.status !== "perdido" && c.status !== "cliente")
    .sort((a, b) => b.score - a.score)
    .slice(0, 6);

  const topProperties = [...core.properties]
    .filter((p) => ["ativo", "exclusivo", "reservado"].includes(p.status))
    .sort((a, b) => b.views - a.views)
    .slice(0, 3);

  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? "Bom dia" : hour < 20 ? "Boa tarde" : "Boa noite";

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${greeting}, ${core.users.find((u) => u.role === "diretor")?.name.split(" ")[0] ?? "Equipa"} 👋`}
        subtitle={`Hoje é ${new Date().toLocaleDateString("pt-PT", { weekday: "long", day: "numeric", month: "long" })}. Aqui está o estado comercial da TRATA Imobiliária.`}
        icon={<IconTarget />}
        actions={
          <>
            <CreateButton
              entity="contacts"
              label="Novo lead"
              fields={contactFields(opt)}
              title="Novo lead / cliente"
              wide
            />
            <CreateButton
              entity="deals"
              label="Novo negócio"
              fields={dealFields(opt)}
              title="Novo negócio"
            />
            <CreateButton
              entity="visits"
              label="Agendar visita"
              fields={visitFields(opt)}
              title="Agendar visita"
            />
            <CreateButton
              entity="activities"
              label="Tarefa"
              fields={activityFields(opt)}
              title="Nova tarefa"
              compact
            />
          </>
        }
      />

      {/* ---------------------------------------------------------- KPIs */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard
          label="Pipeline aberto"
          value={compactEur(s.pipeline.total)}
          hint={`${s.pipeline.count} negócios em curso`}
          icon={<IconTrend />}
          href="/crm/pipeline"
          delta={12.4}
        />
        <StatCard
          label="Pipeline ponderado"
          value={compactEur(s.pipeline.weighted)}
          hint="Valor × probabilidade"
          icon={<IconTarget />}
          color="#14b8a6"
          href="/crm/pipeline"
          delta={8.1}
        />
        <StatCard
          label="Comissão prevista"
          value={compactEur(s.pipeline.commission)}
          hint={`Fechados 30d: ${compactEur(s.won30Commission)}`}
          icon={<IconEuro />}
          color="#a855f7"
          href="/crm/relatorios"
          delta={5.6}
        />
        <StatCard
          label="Leads (30 dias)"
          value={String(s.newLeads30)}
          hint={`${s.hotLeads} leads quentes · ${s.leadsTotal} totais`}
          icon={<IconUsers />}
          color="#3b82f6"
          href="/crm/leads"
          delta={18.2}
        />
        <StatCard
          label="Visitas agendadas"
          value={String(s.visitsUpcoming)}
          hint={`${s.visitsToday} hoje · ${s.visitsDone30} realizadas`}
          icon={<IconPin />}
          color="#f59e0b"
          href="/crm/visitas"
        />
        <StatCard
          label="Taxa de conversão"
          value={`${s.conversion}%`}
          hint={`Ciclo médio: ${s.avgDealCycle} dias`}
          icon={<IconStar />}
          color="#ec4899"
          href="/crm/relatorios"
          delta={3.3}
        />
      </div>

      {/* --------------------------------------------- funil + receita */}
      <div className="grid gap-4 xl:grid-cols-3">
        <SectionCard
          className="xl:col-span-1"
          title="Funil de vendas"
          subtitle="Negócios por etapa do processo"
          action={
            <Link
              href="/crm/pipeline"
              className="text-[11px] font-semibold text-accent hover:underline"
            >
              Abrir pipeline →
            </Link>
          }
        >
          <FunnelChart data={funnel} />
        </SectionCard>

        <SectionCard
          className="xl:col-span-2"
          title="Volume de negócios fechados"
          subtitle="Últimos 6 meses (valor de escritura)"
          action={
            <div className="hidden items-center gap-3 text-[11px] sm:flex">
              <span className="flex items-center gap-1.5 text-t3">
                <span className="size-2 rounded-full bg-accent" /> Receita
              </span>
              <span className="flex items-center gap-1.5 text-t3">
                <span className="size-2 rounded-full bg-teal" /> Comissão
              </span>
            </div>
          }
        >
          <AreaChart
            data={revenueSeries}
            format={(v) => eur(v)}
            color="#7cfa27"
            height={150}
          />
          <div className="mt-3 border-t border-line/60 pt-3">
            <p className="mb-2 text-[11px] font-semibold tracking-wide text-t4 uppercase">
              Comissão gerada
            </p>
            <AreaChart
              data={commissionSeries}
              format={(v) => eur(v)}
              color="#14b8a6"
              height={90}
            />
          </div>
        </SectionCard>
      </div>

      {/* ------------------------------------------- agenda + alertas */}
      <div className="grid gap-4 xl:grid-cols-3">
        <SectionCard
          className="xl:col-span-2"
          title="Agenda de hoje"
          subtitle="Visitas e tarefas programadas"
          action={
            <Link
              href="/crm/agenda"
              className="text-[11px] font-semibold text-accent hover:underline"
            >
              Ver agenda →
            </Link>
          }
        >
          {agenda.length === 0 ? (
            <EmptyState
              title="Sem compromissos para hoje"
              hint="Agende uma visita ou crie uma tarefa para manter o pipeline ativo."
              icon={<IconCalendar />}
            />
          ) : (
            <ul className="divide-y divide-line/50">
              {agenda.map((a, i) => (
                <li key={i}>
                  <Link
                    href={a.href}
                    className="flex items-center gap-3 py-2.5 transition hover:bg-white/[0.02]"
                  >
                    <span className="w-12 shrink-0 text-center text-xs font-bold text-accent">
                      {fmtTime(a.at)}
                    </span>
                    <span className="h-8 w-px bg-line" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-medium text-t1">
                        {a.title}
                      </span>
                      <span className="block truncate text-[11px] text-t4">
                        {a.kind} · {a.sub}
                      </span>
                    </span>
                    <Badge
                      label={a.tone.label}
                      cls={a.tone.cls}
                      dot={a.tone.dot}
                      size="sm"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>

        <div className="space-y-4">
          <SectionCard
            title="Alertas inteligentes"
            subtitle="Prioridades que precisam de ação"
          >
            <ul className="space-y-2">
              {overdue.length > 0 ? (
                <li className="rounded-xl border border-danger/25 bg-danger/[0.07] p-3">
                  <Link href="/crm/tarefas" className="flex items-start gap-2">
                    <IconClock
                      className="mt-0.5 shrink-0 text-danger"
                      width={16}
                      height={16}
                    />
                    <span>
                      <span className="block text-[13px] font-semibold text-[#fca5a5]">
                        {s.overdueTasks} tarefas em atraso
                      </span>
                      <span className="block text-[11px] text-t4">
                        {overdue[0].title}
                      </span>
                    </span>
                  </Link>
                </li>
              ) : null}
              {s.pendingValuations > 0 ? (
                <li className="rounded-xl border border-warn/25 bg-warn/[0.07] p-3">
                  <Link
                    href="/crm/avaliacoes"
                    className="flex items-start gap-2"
                  >
                    <IconStar
                      className="mt-0.5 shrink-0 text-warn"
                      width={16}
                      height={16}
                    />
                    <span>
                      <span className="block text-[13px] font-semibold text-[#fcd34d]">
                        {s.pendingValuations} avaliações pendentes
                      </span>
                      <span className="block text-[11px] text-t4">
                        SLA de resposta: 24 horas
                      </span>
                    </span>
                  </Link>
                </li>
              ) : null}
              {expiringDocs.map((d) => (
                <li
                  key={d.id}
                  className="rounded-xl border border-line bg-white/[0.02] p-3"
                >
                  <Link
                    href="/crm/documentos"
                    className="flex items-start gap-2"
                  >
                    <IconDoc
                      className="mt-0.5 shrink-0 text-t3"
                      width={16}
                      height={16}
                    />
                    <span className="min-w-0">
                      <span className="block truncate text-[13px] font-medium text-t1">
                        {d.name}
                      </span>
                      <span className="block text-[11px] text-t4">
                        Expira em breve — renovar
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
              {s.pendingValuations === 0 &&
              overdue.length === 0 &&
              expiringDocs.length === 0 ? (
                <li>
                  <EmptyState
                    title="Tudo em dia"
                    hint="Sem alertas ativos neste momento."
                    icon={<IconCheck />}
                  />
                </li>
              ) : null}
            </ul>
          </SectionCard>

          <SectionCard
            title="Leads por origem"
            subtitle="De onde vêm os contactos"
          >
            <Donut
              data={sources}
              centerLabel="leads"
              centerValue={String(core.contacts.length)}
              size={150}
              thickness={18}
            />
          </SectionCard>
        </div>
      </div>

      {/* --------------------------------------------- leads + equipa */}
      <div className="grid gap-4 xl:grid-cols-3">
        <SectionCard
          className="xl:col-span-2"
          title="Leads quentes"
          subtitle="Ordenados por pontuação de qualificação"
          action={
            <Link
              href="/crm/leads"
              className="text-[11px] font-semibold text-accent hover:underline"
            >
              Todos os leads →
            </Link>
          }
          bodyClass="p-0"
        >
          <ul className="divide-y divide-line/50">
            {hotLeads.map((c) => {
              const st = toneOf(LEAD_STATUS, c.status);
              return (
                <li key={c.id}>
                  <Link
                    href={`/crm/leads/${c.id}`}
                    className="table-row flex items-center gap-3 px-4 py-3 transition sm:px-5"
                  >
                    <ScoreRing value={c.score} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13.5px] font-semibold text-t1">
                        {c.name}
                      </p>
                      <p className="truncate text-[11.5px] text-t4">
                        {LEAD_SOURCE[c.source]} ·{" "}
                        {c.preferredLocation ?? "zona a definir"}
                        {c.budgetMax ? ` · até ${eur(c.budgetMax)}` : ""}
                      </p>
                    </div>
                    <Badge
                      label={st.label}
                      cls={st.cls}
                      dot={st.dot}
                      size="sm"
                    />
                    <Avatar
                      name={userName(core, c.assignedTo)}
                      color={
                        core.userById.get(c.assignedTo ?? "")?.avatarColor ??
                        "#7cfa27"
                      }
                      size={30}
                    />
                  </Link>
                </li>
              );
            })}
          </ul>
        </SectionCard>

        <SectionCard
          title="Desempenho da equipa"
          subtitle="Volume fechado por consultor"
          action={
            <Link
              href="/crm/equipa"
              className="text-[11px] font-semibold text-accent hover:underline"
            >
              Equipa →
            </Link>
          }
        >
          <HBars
            data={agents.slice(0, 5).map((a) => ({
              label: a.user.name,
              value: Math.round(a.volume / 1000),
              color: a.user.avatarColor,
            }))}
            format={(v) => `${v}k €`}
          />
          <div className="mt-4 space-y-2 border-t border-line/60 pt-3">
            {agents.slice(0, 3).map((a) => (
              <div key={a.user.id} className="flex items-center gap-2">
                <Avatar
                  name={a.user.name}
                  color={a.user.avatarColor}
                  size={26}
                />
                <span className="min-w-0 flex-1 truncate text-[11.5px] text-t3">
                  {a.user.name}
                </span>
                <span className="text-[11px] font-semibold text-t1">
                  {a.conversion}%
                </span>
              </div>
            ))}
          </div>
        </SectionCard>
      </div>

      {/* --------------------------------------- novos leads + imóveis */}
      <div className="grid gap-4 xl:grid-cols-3">
        <SectionCard
          className="xl:col-span-1"
          title="Novos leads (6 meses)"
          subtitle="Entradas mensais na carteira"
        >
          <BarsChart data={leadsSeries} color="#3b82f6" height={150} />
        </SectionCard>

        <SectionCard
          className="xl:col-span-2"
          title="Imóveis em destaque"
          subtitle="Mais vistos no website — com leads compatíveis"
          action={
            <Link
              href="/crm/imoveis"
              className="text-[11px] font-semibold text-accent hover:underline"
            >
              Carteira →
            </Link>
          }
        >
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {topProperties.map((p) => (
              <PropertyCard
                key={p.id}
                property={p}
                href={`/crm/imoveis/${p.id}`}
                footer={
                  <div className="flex items-center justify-between gap-2 border-t border-line/60 pt-2 text-[11px]">
                    <span className="text-t4">{p.views} visualizações</span>
                    <span className="font-semibold text-accent">
                      {matchesForProperty(core, p).length} leads compatíveis
                    </span>
                  </div>
                }
              />
            ))}
          </div>
        </SectionCard>
      </div>

      {/* ------------------------------------------------ comunicação */}
      <div className="grid gap-4 xl:grid-cols-3">
        <SectionCard
          className="xl:col-span-2"
          title="Últimas comunicações"
          subtitle="Histórico de contactos com clientes"
          action={
            <Link
              href="/crm/comunicacoes"
              className="text-[11px] font-semibold text-accent hover:underline"
            >
              Ver tudo →
            </Link>
          }
          bodyClass="p-0"
        >
          <ul className="divide-y divide-line/50">
            {core.communications.slice(0, 7).map((c) => (
              <li
                key={c.id}
                className="table-row flex items-start gap-3 px-4 py-2.5 sm:px-5"
              >
                <span
                  className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg"
                  style={{
                    background:
                      c.direction === "entrada"
                        ? "rgba(59,130,246,.14)"
                        : "rgba(124,250,39,.12)",
                    color: c.direction === "entrada" ? "#93c5fd" : "#7cfa27",
                  }}
                >
                  {c.channel === "telefone" ? (
                    <IconPhone width={14} height={14} />
                  ) : c.channel === "email" ? (
                    <IconMail width={14} height={14} />
                  ) : (
                    <IconPin width={14} height={14} />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-medium text-t1">
                    {c.subject}
                  </p>
                  <p className="truncate text-[11px] text-t4">
                    {core.contactById.get(c.contactId ?? "")?.name ?? "—"} ·{" "}
                    {c.channel} ·{" "}
                    {c.direction === "entrada" ? "recebido" : "enviado"}
                  </p>
                </div>
                <span className="shrink-0 text-[11px] text-t5">
                  {relativeTime(c.at)}
                </span>
              </li>
            ))}
          </ul>
        </SectionCard>

        <SectionCard
          title="Carteira de imóveis"
          subtitle="Estado do portefólio"
        >
          <div className="space-y-3">
            {(
              [
                "ativo",
                "exclusivo",
                "reservado",
                "vendido",
                "angariacao",
              ] as const
            ).map((st, i) => {
              const list = core.properties.filter((p) => p.status === st);
              const value = list.reduce((acc, p) => acc + priceOf(p), 0);
              const t2 = toneOf(PROPERTY_STATUS, st);
              return (
                <div key={st}>
                  <div className="mb-1 flex items-center justify-between text-[11.5px]">
                    <span className="flex items-center gap-1.5 font-medium text-t2">
                      <span
                        className="size-2 rounded-full"
                        style={{ background: t2.hex }}
                      />{" "}
                      {t2.label}
                    </span>
                    <span className="text-t4">
                      {list.length} ·{" "}
                      <b className="text-t1">{compactEur(value)}</b>
                    </span>
                  </div>
                  <Progress
                    value={
                      (list.length / Math.max(1, core.properties.length)) * 100
                    }
                    color={PALETTE[i % PALETTE.length]}
                  />
                </div>
              );
            })}
          </div>
          <Card className="mt-4 bg-accent/[0.06] p-3">
            <p className="text-[11px] text-t3">
              Valor total em comercialização:{" "}
              <b className="text-accent">{eur(s.portfolioValue)}</b> (
              {s.propertiesActive} imóveis)
            </p>
          </Card>
        </SectionCard>
      </div>

      {/* ---------------------------------------------------- visitas */}
      <SectionCard
        title="Próximas visitas"
        subtitle="Agendadas e confirmadas"
        action={
          <Link
            href="/crm/visitas"
            className="text-[11px] font-semibold text-accent hover:underline"
          >
            Gestão de visitas →
          </Link>
        }
        bodyClass="p-0"
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left">
            <thead className="border-b border-line/60 text-[10.5px] uppercase tracking-wider text-t5">
              <tr>
                <th className="px-4 py-2.5">Quando</th>
                <th className="px-4 py-2.5">Cliente</th>
                <th className="px-4 py-2.5">Imóvel</th>
                <th className="px-4 py-2.5">Consultor</th>
                <th className="px-4 py-2.5">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/40">
              {core.visits
                .filter(
                  (v) =>
                    ["agendada", "confirmada", "reagendada"].includes(
                      v.status,
                    ) && v.scheduledAt.getTime() > now - 86_400_000,
                )
                .sort(
                  (a, b) => a.scheduledAt.getTime() - b.scheduledAt.getTime(),
                )
                .slice(0, 6)
                .map((v) => {
                  const p = core.propertyById.get(v.propertyId ?? "");
                  const st = toneOf(VISIT_STATUS, v.status);
                  return (
                    <tr key={v.id} className="table-row text-[13px]">
                      <td className="px-4 py-2.5 font-semibold text-accent">
                        {fmtDateTime(v.scheduledAt)}
                      </td>
                      <td className="px-4 py-2.5">
                        <Link
                          className="text-t1 hover:text-accent"
                          href={`/crm/leads/${v.contactId}`}
                        >
                          {core.contactById.get(v.contactId ?? "")?.name ?? "—"}
                        </Link>
                      </td>
                      <td className="px-4 py-2.5 text-t3">
                        {p ? (
                          <Link
                            className="hover:text-accent"
                            href={`/crm/imoveis/${p.id}`}
                          >
                            {p.reference} · {p.municipality}
                          </Link>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-t3">
                        {userName(core, v.agentId)}
                      </td>
                      <td className="px-4 py-2.5">
                        <Badge
                          label={st.label}
                          cls={st.cls}
                          dot={st.dot}
                          size="sm"
                        />
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </SectionCard>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "Imóveis ativos",
            value: String(s.propertiesActive),
            href: "/crm/imoveis",
            icon: <IconHome />,
          },
          {
            label: "Avaliações pedidas",
            value: String(core.valuations.length),
            href: "/crm/avaliacoes",
            icon: <IconStar />,
          },
          {
            label: "Tarefas abertas",
            value: String(s.openTasks),
            href: "/crm/tarefas",
            icon: <IconCheck />,
          },
          {
            label: "Negócios ganhos (30d)",
            value: String(s.won30Count),
            href: "/crm/relatorios",
            icon: <IconEuro />,
          },
        ].map((k) => (
          <Link key={k.label} href={k.href}>
            <Card hover className="flex items-center gap-3 p-4">
              <span className="grid size-10 place-items-center rounded-xl bg-accent/10 text-accent">
                {k.icon}
              </span>
              <div>
                <p className="text-xl font-bold text-t1">{k.value}</p>
                <p className="text-[11.5px] text-t4">{k.label}</p>
              </div>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
