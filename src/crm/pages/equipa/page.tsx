import Link from "@crm/lib/link";
import { USER_ROLE, compactEur, eur, num } from "@crm/lib/utils";
import { agentPerformance } from "@crm/lib/data";
import { userFields } from "@crm/lib/fields";
import {
  Avatar,
  Badge,
  Card,
  PageHeader,
  Progress,
  SectionCard,
  StatCard,
} from "@crm/components/ui";
import { CreateButton, EditButton, InlineSelect } from "@crm/components/forms";
import { HBars } from "@crm/components/charts";
import {
  IconMail,
  IconPhone,
  IconTarget,
  IconTeam,
  IconTrend,
  IconUsers,
} from "@crm/components/icons";

const ROLE_OPTS = [
  { value: "admin", label: "Administrador" },
  { value: "diretor", label: "Diretor Comercial" },
  { value: "consultor", label: "Consultor" },
  { value: "marketing", label: "Marketing" },
  { value: "assistente", label: "Assistente" },
];

export default function TeamPage({
  core,
  params = {},
  searchParams = {},
}: {
  core: any;
  params?: any;
  searchParams?: any;
}) {
  const perf = agentPerformance(core);
  const teamVolume = perf.reduce((s, a) => s + a.volume, 0);
  const teamCommission = perf.reduce((s, a) => s + a.commission, 0);
  const teamPipeline = perf.reduce((s, a) => s + a.pipeline, 0);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Equipa TRATA"
        subtitle="Perfis comerciais, objetivos e desempenho. Para dar acesso a uma conta, atribua a função de vendedor em Gerir Utilizadores."
        icon={<IconTeam />}
        actions={
          <CreateButton
            entity="users"
            label="Adicionar membro"
            fields={userFields()}
            title="Novo membro da equipa"
          />
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Colaboradores"
          value={String(core.users.filter((u) => u.active).length)}
          hint={`${core.users.length} no total`}
          icon={<IconUsers />}
        />
        <StatCard
          label="Volume fechado"
          value={compactEur(teamVolume)}
          icon={<IconTrend />}
          color="#7cfa27"
        />
        <StatCard
          label="Comissão gerada"
          value={compactEur(teamCommission)}
          icon={<IconTrend />}
          color="#a855f7"
        />
        <StatCard
          label="Pipeline da equipa"
          value={compactEur(teamPipeline)}
          icon={<IconTarget />}
          color="#14b8a6"
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <div className="space-y-4 xl:col-span-2">
          <div className="grid gap-3 md:grid-cols-2">
            {core.users.map((u) => {
              const p = perf.find((x) => x.user.id === u.id);
              return (
                <Card key={u.id} hover className="p-4">
                  <div className="flex items-start gap-3">
                    <Avatar name={u.name} size={46} color={u.avatarColor} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[14px] font-bold text-t1">
                        {u.name}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <Badge
                          label={USER_ROLE[u.role] ?? u.role}
                          cls="bg-accent/12 text-accent"
                          size="sm"
                        />
                        {!u.active ? (
                          <Badge
                            label="Inativo"
                            cls="bg-white/5 text-t4"
                            size="sm"
                          />
                        ) : null}
                      </div>
                      <p className="mt-1 truncate text-[11px] text-t4">
                        {u.languages}
                      </p>
                    </div>
                    <div className="flex gap-1.5">
                      <InlineSelect
                        entity="users"
                        id={u.id}
                        field="role"
                        value={u.role}
                        options={ROLE_OPTS}
                        className="!w-32"
                      />
                      <EditButton
                        entity="users"
                        row={u as unknown as Record<string, unknown>}
                        fields={userFields()}
                        label=""
                        title={u.name}
                      />
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2 text-[11.5px]">
                    {u.phone ? (
                      <a
                        href={`tel:${u.phone}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-line px-2 py-1 text-t3 hover:border-accent/40 hover:text-accent"
                      >
                        <IconPhone width={12} height={12} /> {u.phone}
                      </a>
                    ) : null}
                    {u.email ? (
                      <a
                        href={`mailto:${u.email}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-line px-2 py-1 text-t3 hover:border-accent/40 hover:text-accent"
                      >
                        <IconMail width={12} height={12} /> {u.email}
                      </a>
                    ) : null}
                  </div>

                  <dl className="mt-3 grid grid-cols-4 gap-2 border-t border-line/60 pt-3 text-center">
                    <div>
                      <dt className="text-[10px] uppercase text-t5">Leads</dt>
                      <dd className="text-[14px] font-bold text-t1">
                        {p?.leads ?? 0}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[10px] uppercase text-t5">Abertos</dt>
                      <dd className="text-[14px] font-bold text-t1">
                        {p?.openDeals ?? 0}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[10px] uppercase text-t5">Ganhos</dt>
                      <dd className="text-[14px] font-bold text-accent">
                        {p?.wonDeals ?? 0}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[10px] uppercase text-t5">Visitas</dt>
                      <dd className="text-[14px] font-bold text-t1">
                        {p?.visits ?? 0}
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-3 border-t border-line/60 pt-3">
                    <div className="mb-1 flex items-center justify-between text-[11px]">
                      <span className="text-t4">
                        Volume fechado:{" "}
                        <b className="text-t1">{eur(p?.volume ?? 0)}</b>
                      </span>
                      <span className="text-t4">
                        Objetivo:{" "}
                        <b className="text-accent">{p?.targetProgress ?? 0}%</b>
                      </span>
                    </div>
                    <Progress
                      value={Math.min(100, p?.targetProgress ?? 0)}
                      color={u.avatarColor}
                    />
                    <p className="mt-2 flex items-center justify-between text-[11px] text-t4">
                      <span>
                        Comissão:{" "}
                        <b className="text-t2">{eur(p?.commission ?? 0)}</b>
                      </span>
                      <span>
                        Split: <b className="text-t2">{u.commissionRate}%</b>
                      </span>
                      <span>
                        Conversão:{" "}
                        <b className="text-t2">{p?.conversion ?? 0}%</b>
                      </span>
                    </p>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>

        <div className="space-y-4">
          <SectionCard title="Ranking de volume fechado">
            <HBars
              data={perf.map((p) => ({
                label: p.user.name,
                value: Math.round(p.volume / 1000),
                color: p.user.avatarColor,
              }))}
              format={(v) => `${v}k €`}
            />
          </SectionCard>

          <SectionCard
            title="Ranking de conversão"
            subtitle="% de negócios ganhos"
          >
            <HBars
              data={[...perf]
                .sort((a, b) => b.conversion - a.conversion)
                .map((p) => ({
                  label: p.user.name,
                  value: p.conversion,
                  color: p.user.avatarColor,
                }))}
              format={(v) => `${v}%`}
            />
          </SectionCard>

          <SectionCard title="Distribuição da carteira" bodyClass="p-0">
            <table className="w-full text-left text-[12px]">
              <thead className="border-b border-line/60 text-[10px] uppercase tracking-wide text-t5">
                <tr>
                  <th className="px-4 py-2">Consultor</th>
                  <th className="px-4 py-2 text-right">Imóveis</th>
                  <th className="px-4 py-2 text-right">Valor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/40">
                {core.users.map((u) => {
                  const list = core.properties.filter(
                    (p) => p.agentId === u.id,
                  );
                  return (
                    <tr key={u.id} className="table-row">
                      <td className="px-4 py-2 text-t2">
                        {u.name.split(" ")[0]}
                      </td>
                      <td className="px-4 py-2 text-right text-t1">
                        {list.length}
                      </td>
                      <td className="px-4 py-2 text-right text-accent">
                        {compactEur(
                          list.reduce((s, p) => s + Number(p.price), 0),
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </SectionCard>

          <Card className="p-4">
            <p className="text-[12px] leading-relaxed text-t3">
              <b className="text-accent">Sem custos iniciais:</b> a equipa TRATA
              acompanha cada cliente em {num(core.users.length * 5)}+ portais
              internacionais e trata de toda a burocracia.
            </p>
            <Link
              href="/crm/relatorios"
              className="mt-2 inline-block text-[11px] font-semibold text-accent hover:underline"
            >
              Ver relatórios completos →
            </Link>
          </Card>
        </div>
      </div>
    </div>
  );
}
