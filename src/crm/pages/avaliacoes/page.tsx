import Link from "@crm/lib/link";
import {
  PROPERTY_TYPE,
  VALUATION_STATUS,
  eur,
  fmtDate,
  relativeTime,
  toneOf,
} from "@crm/lib/utils";
import { userName } from "@crm/lib/data";
import { buildOptions } from "@crm/lib/options";
import { VALUATION_STATUSES, valuationFields } from "@crm/lib/fields";
import {
  Avatar,
  Badge,
  Card,
  EmptyState,
  PageHeader,
  SectionCard,
  StatCard,
} from "@crm/components/ui";
import { CreateButton, EditButton, InlineSelect } from "@crm/components/forms";
import { IconClock, IconPin, IconStar, IconTrend } from "@crm/components/icons";

type SP = { status?: string; agent?: string; q?: string };

const COLUMNS = [
  "recebido",
  "em_analise",
  "visita_marcada",
  "concluida",
  "enviada",
] as const;

export default function ValuationsPage({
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

  const rows = core.valuations.filter((v) => {
    if (sp.status && v.status !== sp.status) return false;
    if (sp.agent && v.agentId !== sp.agent) return false;
    if (!q) return true;
    const c = core.contactById.get(v.contactId ?? "");
    return (
      (v.requestAddress ?? "").toLowerCase().includes(q) ||
      (c?.name ?? "").toLowerCase().includes(q)
    );
  });

  const pendentes = core.valuations.filter((v) =>
    ["recebido", "em_analise", "visita_marcada"].includes(v.status),
  );
  const concluidas = core.valuations.filter((v) =>
    ["concluida", "enviada"].includes(v.status),
  );
  const sla = concluidas.filter((v) => v.responseHours).length
    ? Math.round(
        concluidas.reduce((s, v) => s + (v.responseHours ?? 0), 0) /
          concluidas.filter((v) => v.responseHours).length,
      )
    : 0;
  const valorEstimado = concluidas.reduce(
    (s, v) => s + Number(v.valueMax ?? v.valueMin ?? 0),
    0,
  );
  const angariadas = concluidas.filter(
    (v) =>
      v.propertyId &&
      core.propertyById.get(v.propertyId)?.status !== "angariacao",
  ).length;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Avaliações gratuitas"
        subtitle="Pedidos recebidos em trataimobiliaria.pt e geridos pela equipa. Promessa da marca: resposta em 24 horas."
        icon={<IconStar />}
        actions={
          <>
            <form className="flex flex-wrap items-center gap-2">
              <input
                name="q"
                defaultValue={sp.q}
                placeholder="Morada ou cliente…"
                className="field !w-44"
              />
              <select
                name="status"
                defaultValue={sp.status ?? ""}
                className="field !w-36"
              >
                <option value="">Estado</option>
                {VALUATION_STATUSES.map((o) => (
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
              <button className="btn-ghost px-3 py-2 text-xs" type="submit">
                Filtrar
              </button>
            </form>
            <CreateButton
              entity="valuations"
              label="Nova avaliação"
              fields={valuationFields(opt)}
              title="Registar pedido de avaliação"
              wide
            />
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <StatCard
          label="Pedidos totais"
          value={String(core.valuations.length)}
          icon={<IconStar />}
        />
        <StatCard
          label="Por responder"
          value={String(pendentes.length)}
          icon={<IconClock />}
          color="#f59e0b"
          href="/crm/avaliacoes?status=recebido"
        />
        <StatCard
          label="Concluídas"
          value={String(concluidas.length)}
          icon={<IconStar />}
          color="#7cfa27"
        />
        <StatCard
          label="Tempo médio de resposta"
          value={`${sla}h`}
          hint="SLA da marca: 24h"
          icon={<IconClock />}
          color="#3b82f6"
        />
        <StatCard
          label="Valor estimado"
          value={eur(valorEstimado)}
          hint={`${angariadas} converteram em angariação`}
          icon={<IconTrend />}
          color="#a855f7"
        />
      </div>

      <div className="-mx-1 flex snap-x gap-3 overflow-x-auto px-1 pb-3">
        {COLUMNS.map((st) => {
          const list = rows.filter((v) => v.status === st);
          const tone = toneOf(VALUATION_STATUS, st);
          return (
            <section
              key={st}
              className="flex w-[290px] shrink-0 snap-start flex-col rounded-2xl border border-line/70 bg-base/40"
            >
              <header className="flex items-center gap-2 border-b border-line/60 px-3 py-2.5">
                <span
                  className="size-2.5 rounded-full"
                  style={{ background: tone.hex }}
                />
                <h3 className="text-[13px] font-bold text-t1">{tone.label}</h3>
                <span className="ml-auto rounded-md bg-white/5 px-1.5 py-0.5 text-[11px] font-bold text-t3">
                  {list.length}
                </span>
              </header>
              <div className="flex flex-1 flex-col gap-2 p-2.5">
                {list.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-line/70 px-3 py-6 text-center text-[11.5px] text-t5">
                    Vazio
                  </p>
                ) : null}
                {list.map((v) => {
                  const c = core.contactById.get(v.contactId ?? "");
                  const p = core.propertyById.get(v.propertyId ?? "");
                  return (
                    <Card key={v.id} className="p-3">
                      <p className="line-clamp-2 text-[12.5px] font-semibold text-t1">
                        {v.requestAddress}
                      </p>
                      <p className="mt-1 text-[11px] text-t4">
                        {PROPERTY_TYPE[v.requestType]} ·{" "}
                        {v.requestArea
                          ? `${v.requestArea} m²`
                          : "área s/ indicar"}{" "}
                        · T{v.requestBedrooms ?? 0}
                      </p>
                      <div className="mt-2 flex items-center gap-2 border-t border-line/60 pt-2">
                        {c ? (
                          <Link
                            href={`/crm/leads/${c.id}`}
                            className="flex min-w-0 items-center gap-1.5 text-[11.5px] text-t3 hover:text-accent"
                          >
                            <Avatar name={c.name} size={20} />
                            <span className="truncate">{c.name}</span>
                          </Link>
                        ) : (
                          <span className="text-[11.5px] text-t5">
                            Sem contacto
                          </span>
                        )}
                        <span className="ml-auto shrink-0 text-[10.5px] text-t5">
                          {relativeTime(v.requestedAt)}
                        </span>
                      </div>
                      {v.valueMin && v.valueMax ? (
                        <p className="mt-2 rounded-lg bg-accent/10 px-2 py-1 text-center text-[11.5px] font-bold text-accent">
                          {eur(v.valueMin)} — {eur(v.valueMax)}
                        </p>
                      ) : null}
                      <div className="mt-2 flex items-center gap-1.5">
                        <InlineSelect
                          entity="valuations"
                          id={v.id}
                          field="status"
                          value={v.status}
                          options={VALUATION_STATUSES}
                          className="!w-full"
                        />
                        <EditButton
                          entity="valuations"
                          row={v as unknown as Record<string, unknown>}
                          fields={valuationFields(opt)}
                          label=""
                          title="Avaliação"
                        />
                      </div>
                      {p ? (
                        <Link
                          href={`/crm/imoveis/${p.id}`}
                          className="mt-2 inline-flex items-center gap-1 text-[11px] text-accent hover:underline"
                        >
                          <IconPin width={12} height={12} /> {p.reference}
                        </Link>
                      ) : (
                        <span className="mt-2 block text-[10.5px] text-t5">
                          Ainda não angariado
                        </span>
                      )}
                    </Card>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      <SectionCard
        title="Histórico de pedidos"
        subtitle={`${rows.length} registos`}
        bodyClass="p-0"
      >
        {rows.length === 0 ? (
          <div className="p-4">
            <EmptyState
              title="Sem pedidos de avaliação"
              hint="Os pedidos do website aparecem aqui automaticamente."
              icon={<IconStar />}
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left">
              <thead className="border-b border-line/60 text-[10.5px] uppercase tracking-wider text-t5">
                <tr>
                  <th className="px-4 py-2.5">Pedido</th>
                  <th className="px-4 py-2.5">Cliente</th>
                  <th className="px-4 py-2.5">Estado</th>
                  <th className="px-4 py-2.5">Valor estimado</th>
                  <th className="px-4 py-2.5">Consultor</th>
                  <th className="px-4 py-2.5">Recebido</th>
                  <th className="px-4 py-2.5" />
                </tr>
              </thead>
              <tbody className="divide-y divide-line/40">
                {rows.map((v) => {
                  const tone = toneOf(VALUATION_STATUS, v.status);
                  return (
                    <tr key={v.id} className="table-row text-[13px]">
                      <td className="px-4 py-2.5">
                        <p className="font-medium text-t1">
                          {v.requestAddress}
                        </p>
                        <p className="text-[11px] text-t4">
                          {PROPERTY_TYPE[v.requestType]} ·{" "}
                          {v.requestArea ?? "—"} m² · T{v.requestBedrooms ?? 0}
                        </p>
                      </td>
                      <td className="px-4 py-2.5 text-t3">
                        {v.contactId ? (
                          <Link
                            href={`/crm/leads/${v.contactId}`}
                            className="hover:text-accent"
                          >
                            {core.contactById.get(v.contactId)?.name}
                          </Link>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="px-4 py-2.5">
                        <Badge
                          label={tone.label}
                          cls={tone.cls}
                          dot={tone.dot}
                          size="sm"
                        />
                      </td>
                      <td className="px-4 py-2.5 font-semibold text-accent">
                        {v.valueMin && v.valueMax
                          ? `${eur(v.valueMin)} — ${eur(v.valueMax)}`
                          : "—"}
                      </td>
                      <td className="px-4 py-2.5 text-t3">
                        {userName(core, v.agentId)}
                      </td>
                      <td className="px-4 py-2.5 text-[11.5px] text-t4">
                        {fmtDate(v.requestedAt)}
                        <span className="block text-[10.5px] text-t5">
                          {v.responseHours
                            ? `${v.responseHours}h resposta`
                            : ""}
                        </span>
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex justify-end">
                          <EditButton
                            entity="valuations"
                            row={v as unknown as Record<string, unknown>}
                            fields={valuationFields(opt)}
                            label="Editar"
                            wide
                            title="Avaliação"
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
    </div>
  );
}
