import Link from "@crm/lib/link";
import {
  BUSINESS_TYPE,
  PROPERTY_STATUS,
  PROPERTY_TYPE,
  compactEur,
  eur,
  fmtDate,
  num,
  toneOf,
} from "@crm/lib/utils";
import { matchesForProperty, priceOf, userName } from "@crm/lib/data";
import { buildOptions } from "@crm/lib/options";
import {
  BUSINESS_TYPES,
  DISTRICTS,
  PROPERTY_STATUSES,
  PROPERTY_TYPES,
  propertyFields,
} from "@crm/lib/fields";
import {
  Avatar,
  Badge,
  Card,
  EmptyState,
  PageHeader,
  SectionCard,
  StatCard,
} from "@crm/components/ui";
import { PropertyCard } from "@crm/components/cards";
import {
  CreateButton,
  DeleteButton,
  EditButton,
  InlineSelect,
} from "@crm/components/forms";
import { BarsChart } from "@crm/components/charts";
import { IconHome, IconPin, IconUsers } from "@crm/components/icons";

type SP = {
  q?: string;
  status?: string;
  type?: string;
  business?: string;
  district?: string;
  agent?: string;
  min?: string;
  max?: string;
  view?: string;
  sort?: string;
};

export default function PropertiesPage({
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
  const view = sp.view === "lista" ? "lista" : "grelha";

  const rows = core.properties
    .filter((p) => {
      if (sp.status && p.status !== sp.status) return false;
      if (sp.type && p.type !== sp.type) return false;
      if (sp.business && p.business !== sp.business) return false;
      if (sp.district && p.district !== sp.district) return false;
      if (sp.agent && p.agentId !== sp.agent) return false;
      if (sp.min && priceOf(p) < Number(sp.min)) return false;
      if (sp.max && priceOf(p) > Number(sp.max)) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.reference.toLowerCase().includes(q) ||
        (p.municipality ?? "").toLowerCase().includes(q) ||
        (p.parish ?? "").toLowerCase().includes(q) ||
        (p.address ?? "").toLowerCase().includes(q)
      );
    })
    .sort((a, b) => {
      switch (sp.sort) {
        case "price_asc":
          return priceOf(a) - priceOf(b);
        case "price_desc":
          return priceOf(b) - priceOf(a);
        case "recent":
          return (
            new Date(b.listedAt).getTime() - new Date(a.listedAt).getTime()
          );
        case "views":
          return b.views - a.views;
        default:
          return priceOf(b) - priceOf(a);
      }
    });

  const active = core.properties.filter((p) =>
    ["ativo", "exclusivo", "reservado"].includes(p.status),
  );
  const portfolioValue = active.reduce((s, p) => s + priceOf(p), 0);
  const avgPrice = Math.round(portfolioValue / Math.max(1, active.length));
  const newListing30 = core.properties.filter(
    (p) => Date.now() - new Date(p.listedAt).getTime() < 30 * 86_400_000,
  ).length;

  const byDistrict = Object.entries(
    core.properties.reduce<Record<string, number>>((acc, p) => {
      const k = p.district ?? "—";
      acc[k] = (acc[k] ?? 0) + 1;
      return acc;
    }, {}),
  )
    .map(([label, value], i) => ({
      label,
      value,
      color: ["#7cfa27", "#14b8a6", "#3b82f6", "#a855f7", "#f59e0b", "#ec4899"][
        i % 6
      ],
    }))
    .sort((a, b) => b.value - a.value);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Carteira de imóveis"
        subtitle="Cada imóvel liga-se ao proprietário, ao consultor angariador, aos leads compatíveis, às visitas e aos negócios."
        icon={<IconHome />}
        actions={
          <CreateButton
            entity="properties"
            label="Novo imóvel"
            fields={propertyFields(opt)}
            title="Novo imóvel (angariação)"
            wide
          />
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <StatCard
          label="Imóveis ativos"
          value={String(active.length)}
          hint={`${core.properties.length} no total`}
          icon={<IconHome />}
          href="/crm/imoveis?status=ativo"
        />
        <StatCard
          label="Valor em carteira"
          value={compactEur(portfolioValue)}
          icon={<IconPin />}
          color="#14b8a6"
        />
        <StatCard
          label="Preço médio"
          value={compactEur(avgPrice)}
          icon={<IconHome />}
          color="#3b82f6"
        />
        <StatCard
          label="Angariações (30d)"
          value={String(newListing30)}
          icon={<IconUsers />}
          color="#a855f7"
        />
        <StatCard
          label="Exclusivos"
          value={String(core.properties.filter((p) => p.exclusivity).length)}
          icon={<IconHome />}
          color="#f59e0b"
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_300px]">
        <SectionCard
          title={`${rows.length} imóveis`}
          subtitle={view === "grelha" ? "Vista em grelha" : "Vista em lista"}
          bodyClass="p-0"
          action={
            <form className="flex flex-wrap items-center gap-2">
              <input type="hidden" name="view" value={view} />
              <input
                name="q"
                defaultValue={sp.q}
                placeholder="Ref., título, concelho…"
                className="field !w-44"
              />
              <select
                name="status"
                defaultValue={sp.status ?? ""}
                className="field !w-32"
              >
                <option value="">Estado</option>
                {PROPERTY_STATUSES.map((o) => (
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
                <option value="">Tipologia</option>
                {PROPERTY_TYPES.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
              <select
                name="business"
                defaultValue={sp.business ?? ""}
                className="field !w-32"
              >
                <option value="">Negócio</option>
                {BUSINESS_TYPES.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
              <select
                name="district"
                defaultValue={sp.district ?? ""}
                className="field !w-36"
              >
                <option value="">Distrito</option>
                {DISTRICTS.map((o) => (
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
              <input
                name="min"
                defaultValue={sp.min}
                type="number"
                placeholder="Preço mín."
                className="field !w-28"
              />
              <input
                name="max"
                defaultValue={sp.max}
                type="number"
                placeholder="Preço máx."
                className="field !w-28"
              />
              <select
                name="sort"
                defaultValue={sp.sort ?? ""}
                className="field !w-36"
              >
                <option value="">Preço (alto→baixo)</option>
                <option value="price_asc">Preço (baixo→alto)</option>
                <option value="recent">Mais recentes</option>
                <option value="views">Mais vistos</option>
              </select>
              <button className="btn-ghost px-3 py-2 text-xs" type="submit">
                Filtrar
              </button>
              <Link
                href={`/crm/imoveis?${new URLSearchParams({ ...sp, view: view === "grelha" ? "lista" : "grelha" })}`}
                className="btn-ghost px-3 py-2 text-xs"
              >
                {view === "grelha" ? "Lista" : "Grelha"}
              </Link>
            </form>
          }
        >
          {rows.length === 0 ? (
            <div className="p-4">
              <EmptyState
                title="Nenhum imóvel encontrado"
                hint="Ajuste os filtros ou angarie um novo imóvel."
                icon={<IconHome />}
              />
            </div>
          ) : view === "grelha" ? (
            <div className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-3">
              {rows.map((p) => (
                <PropertyCard
                  key={p.id}
                  property={p}
                  href={`/crm/imoveis/${p.id}`}
                  footer={
                    <div className="flex items-center justify-between gap-2 border-t border-line/60 pt-2 text-[11px]">
                      <span className="flex items-center gap-1.5 truncate text-t4">
                        <Avatar
                          name={userName(core, p.agentId)}
                          size={18}
                          color={
                            core.userById.get(p.agentId ?? "")?.avatarColor ??
                            "#7cfa27"
                          }
                        />
                        {userName(core, p.agentId).split(" ")[0]}
                      </span>
                      <span className="font-semibold text-accent">
                        {matchesForProperty(core, p).length} leads
                      </span>
                    </div>
                  }
                />
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1000px] text-left">
                <thead className="border-b border-line/60 text-[10.5px] uppercase tracking-wider text-t5">
                  <tr>
                    <th className="px-4 py-2.5">Imóvel</th>
                    <th className="px-4 py-2.5">Estado</th>
                    <th className="px-4 py-2.5 text-right">Preço</th>
                    <th className="px-4 py-2.5">Localização</th>
                    <th className="px-4 py-2.5">T / Área</th>
                    <th className="px-4 py-2.5">Consultor</th>
                    <th className="px-4 py-2.5">Leads</th>
                    <th className="px-4 py-2.5">Publicado</th>
                    <th className="px-4 py-2.5" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/40">
                  {rows.map((p) => (
                    <tr key={p.id} className="table-row text-[13px]">
                      <td className="px-4 py-2.5">
                        <Link
                          href={`/crm/imoveis/${p.id}`}
                          className="font-semibold text-t1 hover:text-accent"
                        >
                          {p.reference}
                        </Link>
                        <p className="max-w-[280px] truncate text-[11.5px] text-t4">
                          {p.title}
                        </p>
                      </td>
                      <td className="px-4 py-2.5">
                        <InlineSelect
                          entity="properties"
                          id={p.id}
                          field="status"
                          value={p.status}
                          options={PROPERTY_STATUSES}
                          className="!w-32"
                        />
                      </td>
                      <td className="px-4 py-2.5 text-right font-semibold text-accent">
                        {eur(priceOf(p))}
                      </td>
                      <td className="px-4 py-2.5 text-t3">
                        {p.municipality}
                        <span className="block text-[11px] text-t5">
                          {p.district}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-t3">
                        T{p.bedrooms ?? 0} · {num(p.area)} m²
                      </td>
                      <td className="px-4 py-2.5 text-t3">
                        {userName(core, p.agentId)}
                      </td>
                      <td className="px-4 py-2.5">
                        <span className="rounded-md bg-accent/10 px-1.5 py-0.5 text-[11px] font-bold text-accent">
                          {matchesForProperty(core, p).length}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-[11.5px] text-t4">
                        {fmtDate(p.listedAt)}
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex justify-end gap-1.5">
                          <EditButton
                            entity="properties"
                            row={p as unknown as Record<string, unknown>}
                            fields={propertyFields(opt)}
                            label="Editar"
                            wide
                            title={p.title}
                          />
                          <DeleteButton
                            entity="properties"
                            id={p.id}
                            confirmText={`Eliminar ${p.reference}?`}
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </SectionCard>

        <div className="space-y-4">
          <SectionCard title="Por distrito" subtitle="Distribuição da carteira">
            <BarsChart data={byDistrict} height={150} />
          </SectionCard>

          <SectionCard title="Estado dos imóveis">
            <ul className="space-y-1.5">
              {PROPERTY_STATUSES.map((o) => {
                const list = core.properties.filter(
                  (p) => p.status === o.value,
                );
                const tone = toneOf(PROPERTY_STATUS, o.value);
                return (
                  <li key={o.value}>
                    <Link
                      href={`/crm/imoveis?status=${o.value}`}
                      className="flex items-center gap-2 rounded-lg px-2 py-1.5 transition hover:bg-white/[0.04]"
                    >
                      <Badge
                        label={tone.label}
                        cls={tone.cls}
                        dot={tone.dot}
                        size="sm"
                      />
                      <span className="ml-auto text-[12px] font-semibold text-t1">
                        {list.length}
                      </span>
                      <span className="text-[11px] text-t4">
                        {compactEur(list.reduce((s, p) => s + priceOf(p), 0))}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </SectionCard>

          <SectionCard title="Tipologias">
            <ul className="space-y-1.5">
              {Object.entries(
                core.properties.reduce<Record<string, number>>((acc, p) => {
                  acc[p.type] = (acc[p.type] ?? 0) + 1;
                  return acc;
                }, {}),
              )
                .sort((a, b) => b[1] - a[1])
                .map(([k, v]) => (
                  <li key={k}>
                    <Link
                      href={`/crm/imoveis?type=${k}`}
                      className="flex items-center justify-between rounded-lg px-2 py-1.5 text-[12px] text-t3 transition hover:bg-white/[0.04] hover:text-t1"
                    >
                      <span>{PROPERTY_TYPE[k] ?? k}</span>
                      <span className="font-semibold text-t1">{v}</span>
                    </Link>
                  </li>
                ))}
            </ul>
          </SectionCard>

          <Card className="p-4">
            <p className="text-[12px] leading-relaxed text-t3">
              <b className="text-accent">Sem custos iniciais:</b> a TRATA só
              cobra comissão no fecho da escritura. Use o estado «Angariação»
              para imóveis ainda em negociação com o proprietário.
            </p>
            <Link
              href="/"
              className="mt-2 inline-block text-[11px] font-semibold text-accent hover:underline"
            >
              Ver montra pública do website →
            </Link>
          </Card>
        </div>
      </div>
    </div>
  );
}
