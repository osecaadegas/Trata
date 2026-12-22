import Link from "@crm/lib/link";
import {
  CAMPAIGN_STATUS,
  CHANNEL,
  compactEur,
  eur,
  fmtDate,
  num,
  toneOf,
} from "@crm/lib/utils";
import { userName } from "@crm/lib/data";
import { buildOptions } from "@crm/lib/options";
import { CAMPAIGN_STATUSES, campaignFields } from "@crm/lib/fields";
import {
  Avatar,
  Badge,
  Card,
  EmptyState,
  PageHeader,
  Progress,
  SectionCard,
  StatCard,
} from "@crm/components/ui";
import {
  CreateButton,
  DeleteButton,
  EditButton,
  InlineSelect,
} from "@crm/components/forms";
import { BarsChart, Donut, FunnelChart } from "@crm/components/charts";
import {
  IconMegaphone,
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
];
const N = (v: unknown) => Number(v ?? 0);

export default function CampaignsPage({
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

  const rows = core.campaigns.filter(
    (c) => !sp.status || c.status === sp.status,
  );

  const spent = core.campaigns.reduce((s, c) => s + N(c.spent), 0);
  const budget = core.campaigns.reduce((s, c) => s + N(c.budget), 0);
  const leads = core.campaigns.reduce((s, c) => s + N(c.leadsGenerated), 0);
  const deals = core.campaigns.reduce((s, c) => s + N(c.dealsGenerated), 0);
  const revenue = core.campaigns.reduce((s, c) => s + N(c.revenue), 0);
  const audience = core.campaigns.reduce((s, c) => s + N(c.audience), 0);
  const roi = spent > 0 ? Math.round(((revenue - spent) / spent) * 100) : 0;
  const cpl = leads > 0 ? spent / leads : 0;
  const wonFromCampaign = core.contacts.filter(
    (c) => c.campaignId && c.status === "cliente",
  ).length;

  const funnel = [
    { label: "Alcance", value: Math.round(audience / 1000), color: "#3b82f6" },
    { label: "Leads", value: leads, color: "#14b8a6" },
    { label: "Negócios", value: deals, color: "#a855f7" },
    { label: "Clientes", value: wonFromCampaign, color: "#7cfa27" },
  ];

  const leadsByCampaign = core.campaigns
    .map((c, i) => ({
      label: c.name.split("—")[0].trim().slice(0, 22),
      value: N(c.leadsGenerated),
      color: PALETTE[i % PALETTE.length],
    }))
    .filter((x) => x.value > 0);

  const revenueByCampaign = core.campaigns
    .map((c, i) => ({
      label: c.name.split("—")[0].trim().slice(0, 18),
      value: Math.round(N(c.revenue) / 1000),
      color: PALETTE[i % PALETTE.length],
    }))
    .filter((x) => x.value > 0);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Marketing & Campanhas"
        subtitle="Registe campanhas, orçamento e resultados de marketing. A importação automática de anúncios e portais requer a ligação desses serviços."
        icon={<IconMegaphone />}
        actions={
          <>
            <form className="flex items-center gap-2">
              <select
                name="status"
                defaultValue={sp.status ?? ""}
                className="field !w-40"
              >
                <option value="">Todas as campanhas</option>
                {CAMPAIGN_STATUSES.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
              <button className="btn-ghost px-3 py-2 text-xs" type="submit">
                Filtrar
              </button>
            </form>
            <CreateButton
              entity="campaigns"
              label="Nova campanha"
              fields={campaignFields(opt)}
              title="Nova campanha de marketing"
              wide
            />
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard
          label="Campanhas ativas"
          value={String(
            core.campaigns.filter((c) => c.status === "ativa").length,
          )}
          hint={`${core.campaigns.length} no total`}
          icon={<IconMegaphone />}
        />
        <StatCard
          label="Investimento"
          value={compactEur(spent)}
          hint={`orçamento ${compactEur(budget)}`}
          icon={<IconTarget />}
          color="#f59e0b"
        />
        <StatCard
          label="Leads gerados"
          value={String(leads)}
          icon={<IconUsers />}
          color="#3b82f6"
        />
        <StatCard
          label="Custo por lead"
          value={`${cpl.toFixed(2)} €`}
          icon={<IconTarget />}
          color="#a855f7"
        />
        <StatCard
          label="Receita atribuída"
          value={compactEur(revenue)}
          icon={<IconTrend />}
          color="#14b8a6"
        />
        <StatCard
          label="ROI"
          value={`${roi}%`}
          hint={`${deals} negócios gerados`}
          icon={<IconTrend />}
          color={roi >= 0 ? "#7cfa27" : "#ef4444"}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <SectionCard
          title="Funil de marketing"
          subtitle="Do alcance à escritura (alcance em milhares)"
        >
          <FunnelChart data={funnel} />
        </SectionCard>
        <SectionCard title="Leads por campanha">
          <Donut
            data={leadsByCampaign}
            centerLabel="leads"
            centerValue={String(leads)}
            size={150}
            thickness={18}
          />
        </SectionCard>
        <SectionCard title="Receita por campanha (mil €)">
          <BarsChart
            data={revenueByCampaign}
            height={150}
            format={(v) => `${v}k €`}
          />
        </SectionCard>
      </div>

      {rows.length === 0 ? (
        <EmptyState
          title="Sem campanhas"
          hint="Crie a primeira campanha para medir o retorno do investimento em portais."
          icon={<IconMegaphone />}
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {rows.map((c, i) => {
            const tone = toneOf(CAMPAIGN_STATUS, c.status);
            const campLeads = core.contacts.filter(
              (x) => x.campaignId === c.id,
            );
            const used = N(c.budget) > 0 ? (N(c.spent) / N(c.budget)) * 100 : 0;
            const campRoi =
              N(c.spent) > 0
                ? Math.round(((N(c.revenue) - N(c.spent)) / N(c.spent)) * 100)
                : 0;
            return (
              <Card key={c.id} hover className="p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge label={tone.label} cls={tone.cls} dot={tone.dot} />
                      <Badge
                        label={CHANNEL[c.channel] ?? c.channel}
                        cls="bg-white/5 text-t3"
                        size="sm"
                      />
                      <span className="text-[11px] text-t4">{c.platform}</span>
                    </div>
                    <h3 className="mt-1.5 text-[15px] font-bold text-t1">
                      {c.name}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-[12px] text-t4">
                      {c.description}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Avatar
                      name={userName(core, c.createdBy)}
                      size={30}
                      color={
                        core.userById.get(c.createdBy ?? "")?.avatarColor ??
                        PALETTE[i % 6]
                      }
                    />
                    <InlineSelect
                      entity="campaigns"
                      id={c.id}
                      field="status"
                      value={c.status}
                      options={CAMPAIGN_STATUSES}
                      className="!w-32"
                    />
                    <EditButton
                      entity="campaigns"
                      row={c as unknown as Record<string, unknown>}
                      fields={campaignFields(opt)}
                      label=""
                      wide
                      title={c.name}
                    />
                    <DeleteButton
                      entity="campaigns"
                      id={c.id}
                      confirmText={`Eliminar campanha ${c.name}?`}
                    />
                  </div>
                </div>

                <div className="mt-3">
                  <div className="mb-1 flex items-center justify-between text-[11px] text-t4">
                    <span>
                      Orçamento: <b className="text-t2">{eur(c.budget)}</b> ·
                      gasto <b className="text-t2">{eur(c.spent)}</b>
                    </span>
                    <span
                      className={
                        used > 100 ? "font-bold text-danger" : "text-t3"
                      }
                    >
                      {Math.round(used)}%
                    </span>
                  </div>
                  <Progress
                    value={used}
                    color={used > 100 ? "#ef4444" : PALETTE[i % PALETTE.length]}
                  />
                </div>

                <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-line/60 pt-3 sm:grid-cols-4">
                  <div>
                    <dt className="text-[10.5px] uppercase tracking-wide text-t5">
                      Leads
                    </dt>
                    <dd className="text-[15px] font-bold text-t1">
                      {c.leadsGenerated}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[10.5px] uppercase tracking-wide text-t5">
                      Negócios
                    </dt>
                    <dd className="text-[15px] font-bold text-t1">
                      {c.dealsGenerated}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[10.5px] uppercase tracking-wide text-t5">
                      Receita
                    </dt>
                    <dd className="text-[15px] font-bold text-accent">
                      {compactEur(c.revenue)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[10.5px] uppercase tracking-wide text-t5">
                      ROI
                    </dt>
                    <dd
                      className={`text-[15px] font-bold ${campRoi >= 0 ? "text-accent" : "text-danger"}`}
                    >
                      {campRoi}%
                    </dd>
                  </div>
                </dl>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-t4">
                  <span>
                    {fmtDate(c.startDate)} → {fmtDate(c.endDate)}
                  </span>
                  <span>Alcance: {num(c.audience)}</span>
                  <Link
                    href={`/crm/leads?q=${encodeURIComponent(c.name.split("—")[0].trim())}`}
                    className="font-semibold text-accent hover:underline"
                  >
                    {campLeads.length} leads ligados →
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Card className="p-4">
        <p className="text-[12px] leading-relaxed text-t3">
          <b className="text-accent">Interligação:</b> os leads que chegam
          através de uma campanha ficam com a origem associada (Idealista,
          Facebook, Google…). O custo por lead e o ROI são calculados até à
          escritura do negócio.
        </p>
      </Card>
    </div>
  );
}
