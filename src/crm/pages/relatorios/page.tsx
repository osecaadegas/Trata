import { ExportLink } from "@crm/components/export-link";
import Link from "@crm/lib/link";
import {
  CHANNEL,
  DEAL_STAGE,
  LEAD_SOURCE,
  PIPELINE_ORDER,
  PROPERTY_TYPE,
  compactEur,
  eur,
} from "@crm/lib/utils";
import {
  agentPerformance,
  amountOf,
  commissionOf,
  conversionRate,
  groupCount,
  openDeals,
  priceOf,
  seriesByMonth,
} from "@crm/lib/data";
import {
  BarsChart,
  Donut,
  FunnelChart,
  HBars,
  AreaChart,
} from "@crm/components/charts";
import { Card, PageHeader, SectionCard, StatCard } from "@crm/components/ui";
import {
  IconChart,
  IconDownload,
  IconEuro,
  IconTarget,
  IconTrend,
} from "@crm/components/icons";

const PALETTE = [
  "#7cfa27",
  "#14b8a6",
  "#3b82f6",
  "#a855f7",
  "#f59e0b",
  "#ec4899",
  "#22c55e",
];

export default function ReportsPage({
  core,
  params = {},
  searchParams = {},
}: {
  core: any;
  params?: any;
  searchParams?: any;
}) {
  const won = core.deals.filter((d) => d.stage === "ganho");
  const lost = core.deals.filter((d) => d.stage === "perdido");
  const open = openDeals(core.deals);

  const revenue = seriesByMonth(
    won,
    (d) => d.closedAt ?? d.createdAt,
    (d) => amountOf(d),
    6,
  );
  const commission = seriesByMonth(
    won,
    (d) => d.closedAt ?? d.createdAt,
    (d) => commissionOf(d),
    6,
  );
  const newLeads = seriesByMonth(
    core.contacts,
    (c) => c.createdAt,
    () => 1,
    6,
  );
  const visitsSeries = seriesByMonth(
    core.visits,
    (v) => v.scheduledAt,
    () => 1,
    6,
  );

  const totalRevenue = won.reduce((s, d) => s + amountOf(d), 0);
  const totalCommission = won.reduce((s, d) => s + commissionOf(d), 0);
  const ticketMedio = won.length ? totalRevenue / won.length : 0;
  const activeProps = core.properties.filter((p) =>
    ["ativo", "exclusivo", "reservado"].includes(p.status),
  );

  const bySource = groupCount(
    core.contacts,
    (c) => LEAD_SOURCE[c.source] ?? c.source,
  )
    .slice(0, 7)
    .map((x, i) => ({ ...x, color: PALETTE[i % PALETTE.length] }));

  const byStage = PIPELINE_ORDER.map((st) => ({
    label: DEAL_STAGE[st].label,
    value: core.deals.filter((d) => d.stage === st).length,
    color: DEAL_STAGE[st].hex,
  }));

  const byType = groupCount(
    core.properties,
    (p) => PROPERTY_TYPE[p.type] ?? p.type,
  )
    .slice(0, 6)
    .map((x, i) => ({ ...x, color: PALETTE[(i + 2) % PALETTE.length] }));

  const byDistrict = groupCount(core.properties, (p) => p.district ?? "—")
    .slice(0, 6)
    .map((x, i) => ({ ...x, color: PALETTE[(i + 1) % PALETTE.length] }));

  const perf = agentPerformance(core);

  const funnel = [
    { label: "Leads", value: core.contacts.length, color: "#3b82f6" },
    {
      label: "Qualificados",
      value: core.contacts.filter((c) =>
        ["qualificado", "em_negociacao", "cliente"].includes(c.status),
      ).length,
      color: "#a855f7",
    },
    {
      label: "Visitas",
      value: new Set(core.visits.map((v) => v.contactId)).size,
      color: "#f59e0b",
    },
    {
      label: "Propostas",
      value: core.deals.filter((d) =>
        ["proposta", "cpcv", "escritura", "ganho"].includes(d.stage),
      ).length,
      color: "#14b8a6",
    },
    { label: "Escrituras", value: won.length, color: "#7cfa27" },
  ];

  const lostReasons = groupCount(
    lost,
    (d) => d.lostReason ?? "Não indicado",
  ).map((x, i) => ({
    ...x,
    color: ["#ef4444", "#f59e0b", "#a855f7", "#3b82f6"][i % 4],
  }));

  const sourceConversion = Object.keys(LEAD_SOURCE)
    .map((s) => {
      const list = core.contacts.filter((c) => c.source === s);
      const wonCount = list.filter((c) => c.status === "cliente").length;
      return {
        source: LEAD_SOURCE[s],
        total: list.length,
        won: wonCount,
        rate: list.length ? Math.round((wonCount / list.length) * 100) : 0,
      };
    })
    .filter((x) => x.total > 0)
    .sort((a, b) => b.total - a.total);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Relatórios & Análise"
        subtitle="Visão de negócio completa: receita, comissões, conversão, origem de leads, carteira de imóveis e desempenho da equipa."
        icon={<IconChart />}
        actions={
          <>
            <ExportLink
              className="btn-ghost inline-flex items-center gap-1.5 px-3 py-2 text-[13px]"
              entity="leads"
            >
              <IconDownload width={15} height={15} /> Leads CSV
            </ExportLink>
            <ExportLink
              className="btn-ghost inline-flex items-center gap-1.5 px-3 py-2 text-[13px]"
              entity="properties"
            >
              <IconDownload width={15} height={15} /> Imóveis CSV
            </ExportLink>
            <ExportLink
              className="btn-primary inline-flex items-center gap-1.5 px-3 py-2 text-[13px]"
              entity="deals"
            >
              <IconDownload width={15} height={15} /> Negócios CSV
            </ExportLink>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard
          label="Receita fechada"
          value={compactEur(totalRevenue)}
          icon={<IconEuro />}
        />
        <StatCard
          label="Comissão total"
          value={compactEur(totalCommission)}
          icon={<IconEuro />}
          color="#a855f7"
        />
        <StatCard
          label="Ticket médio"
          value={compactEur(ticketMedio)}
          icon={<IconTrend />}
          color="#14b8a6"
        />
        <StatCard
          label="Taxa de conversão"
          value={`${conversionRate(core.deals)}%`}
          hint={`${won.length} ganhos · ${lost.length} perdidos`}
          icon={<IconTarget />}
          color="#f59e0b"
        />
        <StatCard
          label="Pipeline aberto"
          value={compactEur(open.reduce((s, d) => s + amountOf(d), 0))}
          hint={`${open.length} negócios`}
          icon={<IconTrend />}
          color="#3b82f6"
        />
        <StatCard
          label="Carteira ativa"
          value={compactEur(activeProps.reduce((s, p) => s + priceOf(p), 0))}
          hint={`${activeProps.length} imóveis`}
          icon={<IconChart />}
          color="#ec4899"
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <SectionCard
          title="Receita mensal (6 meses)"
          subtitle="Valor de escrituras concluídas"
        >
          <AreaChart data={revenue} format={(v) => eur(v)} height={170} />
        </SectionCard>
        <SectionCard
          title="Comissão mensal"
          subtitle="5% médio sobre o valor de venda"
        >
          <BarsChart
            data={commission}
            format={(v) => eur(v)}
            height={170}
            color="#a855f7"
          />
        </SectionCard>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <SectionCard title="Novos leads por mês">
          <BarsChart
            data={newLeads}
            format={(v) => `${v} leads`}
            height={160}
            color="#3b82f6"
          />
        </SectionCard>
        <SectionCard title="Visitas realizadas por mês">
          <BarsChart
            data={visitsSeries}
            format={(v) => `${v} visitas`}
            height={160}
            color="#f59e0b"
          />
        </SectionCard>
      </div>

      <SectionCard title="Funil de conversão" subtitle="Do lead à escritura">
        <FunnelChart data={funnel} />
      </SectionCard>

      <div className="grid gap-4 xl:grid-cols-3">
        <SectionCard title="Leads por origem">
          <Donut
            data={bySource}
            centerLabel="leads"
            centerValue={String(core.contacts.length)}
            size={150}
            thickness={18}
          />
        </SectionCard>
        <SectionCard title="Negócios por etapa">
          <Donut
            data={byStage.filter((x) => x.value > 0)}
            centerLabel="negócios"
            centerValue={String(core.deals.length)}
            size={150}
            thickness={18}
          />
        </SectionCard>
        <SectionCard title="Motivos de perda">
          {lostReasons.length ? (
            <HBars data={lostReasons} format={(v) => `${v}`} />
          ) : (
            <p className="text-xs text-t4">Sem perdas registadas.</p>
          )}
        </SectionCard>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <SectionCard title="Carteira por tipologia">
          <HBars data={byType} format={(v) => `${v} imóveis`} />
        </SectionCard>
        <SectionCard title="Carteira por distrito">
          <HBars data={byDistrict} format={(v) => `${v} imóveis`} />
        </SectionCard>
      </div>

      <SectionCard
        title="Conversão por origem de lead"
        subtitle="Que canais trazem clientes reais"
        bodyClass="p-0"
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[620px] text-left">
            <thead className="border-b border-line/60 text-[10.5px] uppercase tracking-wider text-t5">
              <tr>
                <th className="px-4 py-2.5">Origem</th>
                <th className="px-4 py-2.5 text-right">Leads</th>
                <th className="px-4 py-2.5 text-right">Clientes</th>
                <th className="px-4 py-2.5 text-right">Conversão</th>
                <th className="px-4 py-2.5" />
              </tr>
            </thead>
            <tbody className="divide-y divide-line/40">
              {sourceConversion.map((r) => (
                <tr key={r.source} className="table-row text-[13px]">
                  <td className="px-4 py-2.5 font-medium text-t1">
                    {r.source}
                  </td>
                  <td className="px-4 py-2.5 text-right text-t2">{r.total}</td>
                  <td className="px-4 py-2.5 text-right text-accent">
                    {r.won}
                  </td>
                  <td className="px-4 py-2.5 text-right font-semibold text-t1">
                    {r.rate}%
                  </td>
                  <td className="px-4 py-2.5">
                    <div className="h-1.5 w-full max-w-[160px] overflow-hidden rounded-full bg-line/50">
                      <div
                        className="h-full rounded-full bg-accent"
                        style={{ width: `${r.rate}%` }}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>

      <div className="grid gap-4 xl:grid-cols-3">
        <SectionCard
          className="xl:col-span-2"
          title="Desempenho por consultor"
          bodyClass="p-0"
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left">
              <thead className="border-b border-line/60 text-[10.5px] uppercase tracking-wider text-t5">
                <tr>
                  <th className="px-4 py-2.5">Consultor</th>
                  <th className="px-4 py-2.5 text-right">Leads</th>
                  <th className="px-4 py-2.5 text-right">Negócios</th>
                  <th className="px-4 py-2.5 text-right">Visitas</th>
                  <th className="px-4 py-2.5 text-right">Volume</th>
                  <th className="px-4 py-2.5 text-right">Comissão</th>
                  <th className="px-4 py-2.5 text-right">Conv.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/40">
                {perf.map((p) => (
                  <tr key={p.user.id} className="table-row text-[13px]">
                    <td className="px-4 py-2.5 font-medium text-t1">
                      {p.user.name}
                    </td>
                    <td className="px-4 py-2.5 text-right text-t3">
                      {p.leads}
                    </td>
                    <td className="px-4 py-2.5 text-right text-t3">
                      {p.openDeals + p.wonDeals}
                    </td>
                    <td className="px-4 py-2.5 text-right text-t3">
                      {p.visits}
                    </td>
                    <td className="px-4 py-2.5 text-right font-semibold text-t1">
                      {eur(p.volume)}
                    </td>
                    <td className="px-4 py-2.5 text-right text-accent">
                      {eur(p.commission)}
                    </td>
                    <td className="px-4 py-2.5 text-right text-t2">
                      {p.conversion}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SectionCard>

        <SectionCard
          title="Canais de comunicação"
          subtitle="Interações registadas"
        >
          <HBars
            data={groupCount(
              core.communications,
              (c) => CHANNEL[c.channel] ?? c.channel,
            )
              .slice(0, 6)
              .map((x, i) => ({ ...x, color: PALETTE[i % PALETTE.length] }))}
            format={(v) => `${v}`}
          />
        </SectionCard>
      </div>

      <Card className="p-4">
        <p className="text-[12px] leading-relaxed text-t3">
          Dados exportáveis em CSV para contabilidade e reporting. Todos os
          indicadores são calculados em tempo real a partir de leads, imóveis,
          visitas, negócios e campanhas — sem folhas de cálculo paralelas. Veja
          também o{" "}
          <Link href="/crm/pipeline" className="text-accent hover:underline">
            pipeline
          </Link>{" "}
          e a{" "}
          <Link href="/crm/equipa" className="text-accent hover:underline">
            equipa
          </Link>
          .
        </p>
      </Card>
    </div>
  );
}
