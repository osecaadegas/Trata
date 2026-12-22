import Link from "@crm/lib/link";
import {
  DEAL_STAGE,
  PIPELINE_ORDER,
  compactEur,
  eur,
  fmtDate,
} from "@crm/lib/utils";
import {
  amountOf,
  commissionOf,
  conversionRate,
  openDeals,
  pipelineValue,
  userName,
} from "@crm/lib/data";
import { buildOptions } from "@crm/lib/options";
import { dealFields } from "@crm/lib/fields";
import { Kanban, type KCard, type KColumn } from "@crm/components/kanban";
import {
  Badge,
  Card,
  EmptyState,
  PageHeader,
  SectionCard,
  StatCard,
} from "@crm/components/ui";
import { CreateButton, EditButton } from "@crm/components/forms";
import { Donut, HBars } from "@crm/components/charts";
import {
  IconEuro,
  IconPipeline,
  IconTarget,
  IconTrend,
} from "@crm/components/icons";

const NEXT: Record<string, string[]> = {
  novo: ["qualificado", "perdido"],
  qualificado: ["visita", "perdido"],
  visita: ["proposta", "perdido"],
  proposta: ["cpcv", "perdido"],
  cpcv: ["escritura", "perdido"],
  escritura: ["ganho", "perdido"],
  ganho: [],
  perdido: ["novo"],
};

export default function PipelinePage({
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

  const filtered = core.deals.filter((d) => {
    if (sp.agent && d.agentId !== sp.agent) return false;
    if (!q) return true;
    const c = core.contactById.get(d.contactId ?? "");
    return (
      d.title.toLowerCase().includes(q) ||
      (c?.name ?? "").toLowerCase().includes(q) ||
      (core.propertyById.get(d.propertyId ?? "")?.reference ?? "")
        .toLowerCase()
        .includes(q)
    );
  });

  const pipe = pipelineValue(filtered);
  const columns: KColumn[] = PIPELINE_ORDER.map((stage) => ({
    stage,
    label: DEAL_STAGE[stage].label,
    color: DEAL_STAGE[stage].hex,
    cards: filtered
      .filter((d) => d.stage === stage)
      .sort((a, b) => amountOf(b) - amountOf(a))
      .map<KCard>((d) => ({
        id: d.id,
        title: d.title,
        contact: core.contactById.get(d.contactId ?? "")?.name ?? "—",
        contactId: d.contactId,
        property: core.propertyById.get(d.propertyId ?? "")?.reference ?? null,
        propertyId: d.propertyId,
        amount: amountOf(d),
        commission: commissionOf(d),
        probability: Number(d.probability),
        agent: userName(core, d.agentId),
        agentColor:
          core.userById.get(d.agentId ?? "")?.avatarColor ?? "#7cfa27",
        closeDate: d.expectedCloseDate,
        ageDays: Math.round(
          (Date.now() - new Date(d.createdAt).getTime()) / 86_400_000,
        ),
      })),
  }));

  const lost = core.deals.filter((d) => d.stage === "perdido");
  const won = core.deals.filter((d) => d.stage === "ganho");
  const lostReasons = lost.reduce<Record<string, number>>((acc, d) => {
    const k = d.lostReason ?? "Não indicado";
    acc[k] = (acc[k] ?? 0) + 1;
    return acc;
  }, {});
  const lostValue = lost.reduce((s, d) => s + amountOf(d), 0);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Pipeline de negócios"
        subtitle="Arraste os cartões entre etapas. Ao mover, o estado do lead, a probabilidade e as notificações são atualizados automaticamente."
        icon={<IconPipeline />}
        actions={
          <>
            <form className="flex items-center gap-2">
              <input
                name="q"
                defaultValue={sp.q}
                placeholder="Filtrar negócios…"
                className="field !w-44"
              />
              <select
                name="agent"
                defaultValue={sp.agent ?? ""}
                className="field !w-44"
              >
                <option value="">Todos os consultores</option>
                {opt.users.map((u) => (
                  <option key={u.value} value={u.value}>
                    {u.label}
                  </option>
                ))}
              </select>
              <button className="btn-ghost px-3 py-2 text-xs" type="submit">
                Aplicar
              </button>
            </form>
            <CreateButton
              entity="deals"
              label="Novo negócio"
              fields={dealFields(opt)}
              title="Novo negócio"
            />
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <StatCard
          label="Negócios abertos"
          value={String(pipe.count)}
          icon={<IconPipeline />}
        />
        <StatCard
          label="Valor em pipeline"
          value={compactEur(pipe.total)}
          icon={<IconTrend />}
          color="#14b8a6"
        />
        <StatCard
          label="Valor ponderado"
          value={compactEur(pipe.weighted)}
          icon={<IconTarget />}
          color="#3b82f6"
        />
        <StatCard
          label="Comissão prevista"
          value={compactEur(pipe.commission)}
          icon={<IconEuro />}
          color="#a855f7"
        />
        <StatCard
          label="Taxa de conversão"
          value={`${conversionRate(core.deals)}%`}
          hint={`${won.length} ganhos · ${lost.length} perdidos`}
          icon={<IconTarget />}
          color="#f59e0b"
        />
      </div>

      <Card className="p-3">
        {filtered.length === 0 ? (
          <EmptyState
            title="Sem negócios com estes filtros"
            hint="Crie um novo negócio ou limpe os filtros."
            icon={<IconPipeline />}
          />
        ) : (
          <Kanban columns={columns} nextStages={NEXT} />
        )}
      </Card>

      <div className="grid gap-4 xl:grid-cols-3">
        <SectionCard
          className="xl:col-span-2"
          title="Negócios em detalhe"
          subtitle="Ordenados por valor"
          bodyClass="p-0"
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left">
              <thead className="border-b border-line/60 text-[10.5px] uppercase tracking-wider text-t5">
                <tr>
                  <th className="px-4 py-2.5">Negócio</th>
                  <th className="px-4 py-2.5">Etapa</th>
                  <th className="px-4 py-2.5 text-right">Valor</th>
                  <th className="px-4 py-2.5 text-right">Comissão</th>
                  <th className="px-4 py-2.5 text-center">Prob.</th>
                  <th className="px-4 py-2.5">Fecho previsto</th>
                  <th className="px-4 py-2.5">Consultor</th>
                  <th className="px-4 py-2.5" />
                </tr>
              </thead>
              <tbody className="divide-y divide-line/40">
                {[...filtered]
                  .sort((a, b) => amountOf(b) - amountOf(a))
                  .slice(0, 14)
                  .map((d) => {
                    const st = DEAL_STAGE[d.stage];
                    return (
                      <tr key={d.id} className="table-row text-[13px]">
                        <td className="px-4 py-2.5">
                          <p className="font-medium text-t1">{d.title}</p>
                          <p className="text-[11px] text-t4">
                            {core.contactById.get(d.contactId ?? "")?.name ??
                              "—"}
                            {d.propertyId
                              ? ` · ${core.propertyById.get(d.propertyId)?.reference}`
                              : ""}
                          </p>
                        </td>
                        <td className="px-4 py-2.5">
                          <Badge
                            label={st.label}
                            cls={st.cls}
                            dot={st.dot}
                            size="sm"
                          />
                        </td>
                        <td className="px-4 py-2.5 text-right font-semibold text-t1">
                          {eur(amountOf(d))}
                        </td>
                        <td className="px-4 py-2.5 text-right text-accent">
                          {eur(commissionOf(d))}
                        </td>
                        <td className="px-4 py-2.5 text-center text-t3">
                          {d.probability}%
                        </td>
                        <td className="px-4 py-2.5 text-t3">
                          {fmtDate(d.expectedCloseDate)}
                        </td>
                        <td className="px-4 py-2.5 text-t3">
                          {userName(core, d.agentId)}
                        </td>
                        <td className="px-4 py-2.5">
                          <div className="flex justify-end gap-1.5">
                            <EditButton
                              entity="deals"
                              row={d as unknown as Record<string, unknown>}
                              fields={dealFields(opt)}
                              label="Editar"
                              title={d.title}
                            />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </SectionCard>

        <div className="space-y-4">
          <SectionCard
            title="Motivos de perda"
            subtitle={`${eur(lostValue)} perdidos`}
          >
            {Object.keys(lostReasons).length ? (
              <HBars
                data={Object.entries(lostReasons)
                  .map(([label, value], i) => ({
                    label,
                    value,
                    color: [
                      "#ef4444",
                      "#f59e0b",
                      "#a855f7",
                      "#3b82f6",
                      "#14b8a6",
                    ][i % 5],
                  }))
                  .sort((a, b) => b.value - a.value)}
                format={(v) => `${v} negócio${v > 1 ? "s" : ""}`}
              />
            ) : (
              <p className="text-xs text-t4">
                Sem negócios perdidos registados.
              </p>
            )}
          </SectionCard>

          <SectionCard
            title="Negócios ganhos"
            subtitle="Histórico de escrituras"
          >
            {won.length === 0 ? (
              <p className="text-xs text-t4">Ainda sem negócios ganhos.</p>
            ) : (
              <ul className="space-y-2">
                {won.map((d) => (
                  <li
                    key={d.id}
                    className="rounded-xl border border-line/70 bg-white/[0.02] p-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-[12.5px] font-medium text-t1">
                        {d.title}
                      </span>
                      <span className="shrink-0 text-[12.5px] font-bold text-accent">
                        {eur(amountOf(d))}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-t4">
                      {fmtDate(d.closedAt ?? d.updatedAt)} · comissão{" "}
                      {eur(commissionOf(d))}
                    </p>
                    {d.contactId ? (
                      <Link
                        href={`/crm/leads/${d.contactId}`}
                        className="mt-1 inline-block text-[11px] text-accent hover:underline"
                      >
                        Ver cliente →
                      </Link>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>

          <SectionCard
            title="Distribuição por etapa"
            subtitle="Peso de cada fase no pipeline"
          >
            <Donut
              size={140}
              thickness={18}
              centerLabel="abertos"
              centerValue={String(openDeals(filtered).length)}
              data={PIPELINE_ORDER.filter((s) => s !== "perdido").map((st) => ({
                label: DEAL_STAGE[st].label,
                value: filtered.filter((d) => d.stage === st).length,
                color: DEAL_STAGE[st].hex,
              }))}
            />
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
