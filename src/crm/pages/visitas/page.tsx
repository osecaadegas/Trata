import Link from "@crm/lib/link";
import { VISIT_STATUS, fmtDateTime, fmtTime, toneOf } from "@crm/lib/utils";
import { userName } from "@crm/lib/data";
import { buildOptions } from "@crm/lib/options";
import { VISIT_STATUSES, visitFields } from "@crm/lib/fields";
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
import { HBars } from "@crm/components/charts";
import {
  IconCalendar,
  IconPin,
  IconStar,
  IconUsers,
} from "@crm/components/icons";

type SP = { status?: string; agent?: string; period?: string; q?: string };

export default function VisitsPage({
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
  const now = Date.now();
  const q = (sp.q ?? "").toLowerCase();

  const rows = core.visits
    .filter((v) => {
      if (sp.status && v.status !== sp.status) return false;
      if (sp.agent && v.agentId !== sp.agent) return false;
      if (sp.period === "futuras" && v.scheduledAt.getTime() < now)
        return false;
      if (sp.period === "passadas" && v.scheduledAt.getTime() > now)
        return false;
      if (
        sp.period === "hoje" &&
        new Date(v.scheduledAt).toDateString() !== new Date().toDateString()
      )
        return false;
      if (!q) return true;
      const c = core.contactById.get(v.contactId ?? "");
      const p = core.propertyById.get(v.propertyId ?? "");
      return (
        (c?.name ?? "").toLowerCase().includes(q) ||
        (p?.reference ?? "").toLowerCase().includes(q) ||
        (p?.title ?? "").toLowerCase().includes(q)
      );
    })
    .sort(
      (a, b) =>
        Math.abs(a.scheduledAt.getTime() - now) -
        Math.abs(b.scheduledAt.getTime() - now),
    );

  const total = core.visits.length;
  const realizadas = core.visits.filter((v) => v.status === "realizada");
  const noShow = core.visits.filter((v) => v.status === "no_show");
  const futuras = core.visits.filter(
    (v) =>
      v.scheduledAt.getTime() > now &&
      ["agendada", "confirmada", "reagendada"].includes(v.status),
  );
  const comparecimento = Math.round(
    (realizadas.length / Math.max(1, realizadas.length + noShow.length)) * 100,
  );
  const ratingAvg = realizadas.filter((v) => v.rating).length
    ? (
        realizadas.reduce((s, v) => s + (v.rating ?? 0), 0) /
        realizadas.filter((v) => v.rating).length
      ).toFixed(1)
    : "—";

  const byAgent = core.users
    .filter((u) => u.role !== "marketing")
    .map((u, i) => ({
      label: u.name,
      value: core.visits.filter((v) => v.agentId === u.id).length,
      color: ["#7cfa27", "#14b8a6", "#3b82f6", "#a855f7", "#f59e0b", "#ec4899"][
        i % 6
      ],
    }))
    .sort((a, b) => b.value - a.value);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Gestão de visitas"
        subtitle="Marque, confirme e registe o feedback de cada visita. Ao concluir, o negócio avança e o follow-up é criado automaticamente."
        icon={<IconPin />}
        actions={
          <>
            <form className="flex flex-wrap items-center gap-2">
              <input
                name="q"
                defaultValue={sp.q}
                placeholder="Cliente ou imóvel…"
                className="field !w-40"
              />
              <select
                name="status"
                defaultValue={sp.status ?? ""}
                className="field !w-32"
              >
                <option value="">Estado</option>
                {VISIT_STATUSES.map((o) => (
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
                name="period"
                defaultValue={sp.period ?? ""}
                className="field !w-32"
              >
                <option value="">Período</option>
                <option value="hoje">Hoje</option>
                <option value="futuras">Futuras</option>
                <option value="passadas">Passadas</option>
              </select>
              <button className="btn-ghost px-3 py-2 text-xs" type="submit">
                Filtrar
              </button>
            </form>
            <CreateButton
              entity="visits"
              label="Agendar visita"
              fields={visitFields(opt)}
              title="Agendar visita"
            />
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <StatCard
          label="Visitas futuras"
          value={String(futuras.length)}
          icon={<IconCalendar />}
          href="/crm/visitas?period=futuras"
        />
        <StatCard
          label="Realizadas"
          value={String(realizadas.length)}
          icon={<IconPin />}
          color="#14b8a6"
        />
        <StatCard
          label="Taxa de comparência"
          value={`${comparecimento}%`}
          hint={`${noShow.length} não compareceram`}
          icon={<IconUsers />}
          color="#3b82f6"
        />
        <StatCard
          label="Avaliação média"
          value={String(ratingAvg)}
          hint="Feedback 1-5"
          icon={<IconStar />}
          color="#f59e0b"
        />
        <StatCard
          label="Total histórico"
          value={String(total)}
          icon={<IconCalendar />}
          color="#a855f7"
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_320px]">
        <SectionCard
          title={`${rows.length} visitas`}
          subtitle="Ordenadas por proximidade"
          bodyClass="p-0"
        >
          {rows.length === 0 ? (
            <div className="p-4">
              <EmptyState
                title="Sem visitas com estes filtros"
                hint="Agende uma visita a partir do imóvel ou do lead."
                icon={<IconPin />}
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px] text-left">
                <thead className="border-b border-line/60 text-[10.5px] uppercase tracking-wider text-t5">
                  <tr>
                    <th className="px-4 py-2.5">Quando</th>
                    <th className="px-4 py-2.5">Cliente</th>
                    <th className="px-4 py-2.5">Imóvel</th>
                    <th className="px-4 py-2.5">Consultor</th>
                    <th className="px-4 py-2.5">Estado</th>
                    <th className="px-4 py-2.5">Feedback</th>
                    <th className="px-4 py-2.5" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/40">
                  {rows.map((v) => {
                    const p = core.propertyById.get(v.propertyId ?? "");
                    const c = core.contactById.get(v.contactId ?? "");
                    const tone = toneOf(VISIT_STATUS, v.status);
                    const past = v.scheduledAt.getTime() < now;
                    return (
                      <tr key={v.id} className="table-row text-[13px]">
                        <td className="px-4 py-2.5">
                          <span
                            className={`font-semibold ${past ? "text-t3" : "text-accent"}`}
                          >
                            {fmtDateTime(v.scheduledAt)}
                          </span>
                          <span className="block text-[11px] text-t5">
                            {v.durationMinutes} min
                          </span>
                        </td>
                        <td className="px-4 py-2.5">
                          <Link
                            href={`/crm/leads/${v.contactId}`}
                            className="flex items-center gap-2 font-medium text-t1 hover:text-accent"
                          >
                            <Avatar name={c?.name ?? "?"} size={24} />
                            <span className="truncate">{c?.name ?? "—"}</span>
                          </Link>
                        </td>
                        <td className="px-4 py-2.5">
                          {p ? (
                            <Link
                              href={`/crm/imoveis/${p.id}`}
                              className="text-t3 hover:text-accent"
                            >
                              <span className="font-mono text-[11px] text-accent/80">
                                {p.reference}
                              </span>{" "}
                              · {p.municipality}
                            </Link>
                          ) : (
                            "—"
                          )}
                          <span className="block truncate text-[11px] text-t5">
                            {v.meetingPoint ?? ""}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 text-t3">
                          {userName(core, v.agentId)}
                        </td>
                        <td className="px-4 py-2.5">
                          <InlineSelect
                            entity="visits"
                            id={v.id}
                            field="status"
                            value={v.status}
                            options={VISIT_STATUSES}
                            className="!w-36"
                          />
                        </td>
                        <td className="max-w-[240px] px-4 py-2.5">
                          <span className="line-clamp-2 text-[11.5px] text-t4">
                            {v.feedback ?? "—"}
                          </span>
                          {v.rating ? (
                            <span className="text-[11px] text-warn">
                              {"★".repeat(v.rating)}
                            </span>
                          ) : null}
                        </td>
                        <td className="px-4 py-2.5">
                          <div className="flex justify-end gap-1.5">
                            <EditButton
                              entity="visits"
                              row={v as unknown as Record<string, unknown>}
                              fields={visitFields(opt)}
                              label="Editar"
                              title="Editar visita"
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
          <SectionCard
            title="Visitas por consultor"
            subtitle="Carga de trabalho"
          >
            <HBars data={byAgent} format={(v) => `${v} visitas`} />
          </SectionCard>

          <SectionCard
            title="Feedback recente"
            subtitle="O que dizem os clientes"
          >
            {realizadas.filter((v) => v.feedback).length === 0 ? (
              <p className="text-xs text-t4">Ainda sem feedback registado.</p>
            ) : (
              <ul className="space-y-2">
                {realizadas
                  .filter((v) => v.feedback)
                  .slice(0, 5)
                  .map((v) => (
                    <li
                      key={v.id}
                      className="rounded-xl border border-line/60 bg-white/[0.02] p-2.5"
                    >
                      <p className="text-[12px] text-t2 italic">
                        “{v.feedback}”
                      </p>
                      <p className="mt-1 text-[10.5px] text-t4">
                        {core.contactById.get(v.contactId ?? "")?.name} ·{" "}
                        {fmtTime(v.scheduledAt)} ·{" "}
                        {v.rating ? "★".repeat(v.rating) : ""}
                      </p>
                    </li>
                  ))}
              </ul>
            )}
          </SectionCard>

          <SectionCard title="Estados da visita">
            <ul className="space-y-1.5">
              {VISIT_STATUSES.map((o) => {
                const tone = toneOf(VISIT_STATUS, o.value);
                return (
                  <li key={o.value}>
                    <Link
                      href={`/crm/visitas?status=${o.value}`}
                      className="flex items-center gap-2 rounded-lg px-2 py-1.5 transition hover:bg-white/[0.04]"
                    >
                      <Badge
                        label={tone.label}
                        cls={tone.cls}
                        dot={tone.dot}
                        size="sm"
                      />
                      <span className="ml-auto text-[12px] font-semibold text-t1">
                        {core.visits.filter((v) => v.status === o.value).length}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </SectionCard>

          <Card className="p-4">
            <p className="text-[12px] leading-relaxed text-t3">
              <b className="text-accent">Fluxo automático:</b> visita realizada
              → negócio passa a «Proposta» → tarefa de follow-up em 48h → lead
              atualizado.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
