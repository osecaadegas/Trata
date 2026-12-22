import Link from "@crm/lib/link";
import {
  ACTIVITY_TYPE,
  PRIORITY,
  fmtDateTime,
  relativeTime,
  toneOf,
} from "@crm/lib/utils";
import { userName } from "@crm/lib/data";
import { buildOptions } from "@crm/lib/options";
import { activityFields } from "@crm/lib/fields";
import {
  Avatar,
  Badge,
  Card,
  EmptyState,
  PageHeader,
  StatCard,
} from "@crm/components/ui";
import {
  CreateButton,
  EditButton,
  InlineSelect,
  ToggleDone,
} from "@crm/components/forms";
import { BarsChart } from "@crm/components/charts";
import { IconCheck, IconClock, IconUsers } from "@crm/components/icons";

type SP = { q?: string; status?: string; user?: string; period?: string };

const COLUMNS = [
  { key: "urgente", label: "Urgente", color: "#ef4444" },
  { key: "alta", label: "Alta", color: "#f59e0b" },
  { key: "media", label: "Média", color: "#3b82f6" },
  { key: "baixa", label: "Baixa", color: "#64748b" },
];

const STATUS_OPTS = [
  { value: "pendente", label: "Pendente" },
  { value: "em_curso", label: "Em curso" },
  { value: "concluida", label: "Concluída" },
  { value: "cancelada", label: "Cancelada" },
];

export default function TasksPage({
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
  const now = Date.now();

  const rows = core.activities.filter((a) => {
    if (sp.status && a.status !== sp.status) return false;
    if (sp.user && a.userId !== sp.user) return false;
    if (
      sp.period === "hoje" &&
      (!a.dueAt ||
        new Date(a.dueAt).toDateString() !== new Date().toDateString())
    )
      return false;
    if (
      sp.period === "atraso" &&
      (!a.dueAt ||
        new Date(a.dueAt).getTime() > now ||
        a.status === "concluida")
    )
      return false;
    if (
      sp.period === "semana" &&
      (!a.dueAt || new Date(a.dueAt).getTime() > now + 7 * 86_400_000)
    )
      return false;
    if (!q) return true;
    return (
      a.title.toLowerCase().includes(q) ||
      (a.description ?? "").toLowerCase().includes(q)
    );
  });

  const done30 = core.activities.filter(
    (a) =>
      a.status === "concluida" &&
      a.completedAt &&
      now - new Date(a.completedAt).getTime() < 30 * 86_400_000,
  );
  const overdue = core.activities.filter(
    (a) =>
      a.dueAt &&
      new Date(a.dueAt).getTime() < now &&
      a.status !== "concluida" &&
      a.status !== "cancelada",
  );

  const WEEK = ["seg", "ter", "qua", "qui", "sex", "sáb", "dom"];
  const doneBars = WEEK.map((label, i) => ({
    label,
    value: done30.filter(
      (a) => (new Date(a.completedAt as Date).getDay() + 6) % 7 === i,
    ).length,
    color: "#7cfa27",
  }));

  return (
    <div className="space-y-5">
      <PageHeader
        title="Tarefas & Atividades"
        subtitle="Chamadas, e-mails, follow-ups e visitas — tudo com prazo, prioridade e ligação ao contacto, imóvel ou negócio."
        icon={<IconCheck />}
        actions={
          <>
            <form className="flex flex-wrap items-center gap-2">
              <input
                name="q"
                defaultValue={sp.q}
                placeholder="Procurar tarefa…"
                className="field !w-44"
              />
              <select
                name="status"
                defaultValue={sp.status ?? ""}
                className="field !w-32"
              >
                <option value="">Estado</option>
                {STATUS_OPTS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
              <select
                name="user"
                defaultValue={sp.user ?? ""}
                className="field !w-36"
              >
                <option value="">Responsável</option>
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
                <option value="semana">Próx. 7 dias</option>
                <option value="atraso">Em atraso</option>
              </select>
              <button className="btn-ghost px-3 py-2 text-xs" type="submit">
                Filtrar
              </button>
            </form>
            <CreateButton
              entity="activities"
              label="Nova tarefa"
              fields={activityFields(opt)}
              title="Nova tarefa"
            />
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <StatCard
          label="Abertas"
          value={String(
            rows.filter(
              (a) => a.status === "pendente" || a.status === "em_curso",
            ).length,
          )}
          icon={<IconClock />}
        />
        <StatCard
          label="Para hoje"
          value={String(
            rows.filter(
              (a) =>
                a.dueAt &&
                new Date(a.dueAt).toDateString() === new Date().toDateString(),
            ).length,
          )}
          icon={<IconCheck />}
          color="#3b82f6"
        />
        <StatCard
          label="Em atraso"
          value={String(overdue.length)}
          icon={<IconClock />}
          color="#ef4444"
        />
        <StatCard
          label="Concluídas (30d)"
          value={String(done30.length)}
          icon={<IconCheck />}
          color="#7cfa27"
        />
        <StatCard
          label="Taxa de execução"
          value={`${Math.round((done30.length / Math.max(1, done30.length + overdue.length)) * 100)}%`}
          icon={<IconUsers />}
          color="#a855f7"
        />
      </div>

      <div className="-mx-1 flex snap-x gap-3 overflow-x-auto px-1 pb-3">
        {COLUMNS.map((col) => {
          const list = rows
            .filter((a) => a.priority === col.key && a.status !== "cancelada")
            .sort(
              (a, b) => (a.dueAt?.getTime() ?? 0) - (b.dueAt?.getTime() ?? 0),
            );
          return (
            <section
              key={col.key}
              className="flex w-[300px] shrink-0 snap-start flex-col rounded-2xl border border-line/70 bg-base/40"
            >
              <header className="flex items-center gap-2 border-b border-line/60 px-3 py-2.5">
                <span
                  className="size-2.5 rounded-full"
                  style={{ background: col.color }}
                />
                <h3 className="text-[13px] font-bold text-t1">
                  Prioridade {col.label}
                </h3>
                <span className="ml-auto rounded-md bg-white/5 px-1.5 py-0.5 text-[11px] font-bold text-t3">
                  {list.length}
                </span>
              </header>
              <div className="flex flex-1 flex-col gap-2 p-2.5">
                {list.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-line/70 px-3 py-6 text-center text-[11.5px] text-t5">
                    Sem tarefas
                  </p>
                ) : null}
                {list.map((a) => {
                  const late =
                    a.dueAt &&
                    a.dueAt.getTime() < now &&
                    a.status !== "concluida";
                  const done = a.status === "concluida";
                  return (
                    <Card
                      key={a.id}
                      className={`p-3 ${late ? "border-danger/40" : ""} ${done ? "opacity-60" : ""}`}
                    >
                      <div className="flex items-start gap-2">
                        <ToggleDone entity="activities" id={a.id} done={done} />
                        <div className="min-w-0 flex-1">
                          <p
                            className={`text-[12.5px] leading-snug font-semibold ${done ? "text-t4 line-through" : "text-t1"}`}
                          >
                            {a.title}
                          </p>
                          <p className="mt-1 flex flex-wrap items-center gap-1.5 text-[10.5px] text-t4">
                            <span className="rounded bg-white/5 px-1.5 py-0.5">
                              {ACTIVITY_TYPE[a.type]}
                            </span>
                            <span
                              className={
                                late ? "font-semibold text-danger" : ""
                              }
                            >
                              {fmtDateTime(a.dueAt)}
                            </span>
                          </p>
                          <div className="mt-2 flex items-center gap-2">
                            <Avatar
                              name={userName(core, a.userId)}
                              size={20}
                              color={
                                core.userById.get(a.userId ?? "")
                                  ?.avatarColor ?? "#7cfa27"
                              }
                            />
                            <span className="truncate text-[10.5px] text-t4">
                              {userName(core, a.userId)}
                            </span>
                            <span className="ml-auto">
                              <InlineSelect
                                entity="activities"
                                id={a.id}
                                field="status"
                                value={a.status}
                                options={STATUS_OPTS}
                                className="!w-28 !text-[10.5px]"
                              />
                            </span>
                          </div>
                          <div className="mt-2 flex items-center justify-between gap-2 border-t border-line/60 pt-2">
                            <div className="flex min-w-0 flex-wrap gap-1">
                              {a.contactId ? (
                                <Link
                                  href={`/crm/leads/${a.contactId}`}
                                  className="truncate rounded bg-accent/10 px-1.5 py-0.5 text-[10px] text-accent hover:bg-accent/20"
                                >
                                  {
                                    core.contactById
                                      .get(a.contactId)
                                      ?.name.split(" ")[0]
                                  }
                                </Link>
                              ) : null}
                              {a.propertyId ? (
                                <Link
                                  href={`/crm/imoveis/${a.propertyId}`}
                                  className="rounded bg-white/5 px-1.5 py-0.5 text-[10px] text-t3 hover:text-accent"
                                >
                                  {
                                    core.propertyById.get(a.propertyId)
                                      ?.reference
                                  }
                                </Link>
                              ) : null}
                            </div>
                            <EditButton
                              entity="activities"
                              row={a as unknown as Record<string, unknown>}
                              fields={activityFields(opt)}
                              label=""
                              title={a.title}
                            />
                          </div>
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="p-4 xl:col-span-2">
          <h3 className="mb-3 text-sm font-semibold text-t1">
            Tarefas concluídas por dia da semana (30 dias)
          </h3>
          <BarsChart data={doneBars} height={150} />
        </Card>
        <Card className="p-4">
          <h3 className="mb-3 text-sm font-semibold text-t1">
            Em atraso ({overdue.length})
          </h3>
          {overdue.length === 0 ? (
            <EmptyState
              title="Nada em atraso"
              hint="Excelente gestão de prazos."
              icon={<IconCheck />}
            />
          ) : (
            <ul className="space-y-2">
              {overdue.slice(0, 6).map((a) => (
                <li
                  key={a.id}
                  className="rounded-xl border border-danger/25 bg-danger/[0.06] p-2.5"
                >
                  <p className="truncate text-[12.5px] font-medium text-t1">
                    {a.title}
                  </p>
                  <p className="mt-0.5 flex items-center gap-2 text-[11px] text-t4">
                    <Badge
                      label={toneOf(PRIORITY, a.priority).label}
                      cls={toneOf(PRIORITY, a.priority).cls}
                      dot={toneOf(PRIORITY, a.priority).dot}
                      size="sm"
                    />
                    atrasada {relativeTime(a.dueAt)}
                  </p>
                </li>
              ))}
            </ul>
          )}
          <Link
            href="/crm/tarefas?period=atraso"
            className="mt-3 inline-block text-[11px] font-semibold text-accent hover:underline"
          >
            Ver todas em atraso →
          </Link>
        </Card>
      </div>

      <Card className="p-4">
        <p className="text-[12px] text-t3">
          <b className="text-accent">Automatização:</b> ao agendar uma visita, o
          CRM cria automaticamente a tarefa «Visita» na agenda do consultor; ao
          concluir uma visita, cria o follow-up de 48h e avança o negócio para
          Proposta.
        </p>
      </Card>
    </div>
  );
}
