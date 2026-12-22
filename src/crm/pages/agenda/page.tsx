import {
  ACTIVITY_TYPE,
  PRIORITY,
  VISIT_STATUS,
  fmtDateTime,
  toneOf,
} from "@crm/lib/utils";
import { userName } from "@crm/lib/data";
import { buildOptions } from "@crm/lib/options";
import { activityFields, visitFields } from "@crm/lib/fields";
import { Calendar, type CalEvent } from "@crm/components/calendar";
import {
  Badge,
  EmptyState,
  PageHeader,
  SectionCard,
  StatCard,
} from "@crm/components/ui";
import { CreateButton } from "@crm/components/forms";
import { BarsChart } from "@crm/components/charts";
import {
  IconCalendar,
  IconCheck,
  IconClock,
  IconPin,
} from "@crm/components/icons";

const WEEKDAYS = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];

export default function AgendaPage({
  core,
  params = {},
  searchParams = {},
}: {
  core: any;
  params?: any;
  searchParams?: any;
}) {
  const opt = buildOptions(core);
  const now = new Date();
  const todayKey = now.toISOString().slice(0, 10);

  const pad = (x: number) => String(x).padStart(2, "0");
  const iso = (d: Date) =>
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

  const visitEvents: CalEvent[] = core.visits.map((v) => {
    const tone = toneOf(VISIT_STATUS, v.status);
    const p = core.propertyById.get(v.propertyId ?? "");
    const d = new Date(v.scheduledAt);
    return {
      id: `v-${v.id}`,
      iso: iso(d),
      time: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
      title: `Visita ${p?.reference ?? ""}`,
      sub: `${core.contactById.get(v.contactId ?? "")?.name ?? ""} · ${userName(core, v.agentId)}`,
      kind: `Visita (${tone.label})`,
      color: "#7cfa27",
      href: "/crm/visitas",
    };
  });

  const taskEvents: CalEvent[] = core.activities
    .filter((a) => a.dueAt && a.status !== "cancelada")
    .map((a) => {
      const d = new Date(a.dueAt as Date);
      return {
        id: `a-${a.id}`,
        iso: iso(d),
        time: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
        title: a.title,
        sub: userName(core, a.userId),
        kind: ACTIVITY_TYPE[a.type],
        color:
          a.status === "concluida"
            ? "#14b8a6"
            : a.priority === "urgente"
              ? "#ef4444"
              : a.priority === "alta"
                ? "#f59e0b"
                : "#3b82f6",
        href: "/crm/tarefas",
      };
    });

  const dealEvents: CalEvent[] = core.deals
    .filter((d) => d.expectedCloseDate && d.stage !== "perdido")
    .map((d) => ({
      id: `d-${d.id}`,
      iso: d.expectedCloseDate as string,
      title: `Fecho: ${d.title}`,
      sub: userName(core, d.agentId),
      kind: "Negócio",
      color: d.stage === "ganho" ? "#22c55e" : "#a855f7",
      href: "/crm/pipeline",
    }));

  const events = [...visitEvents, ...taskEvents, ...dealEvents].sort((a, b) =>
    a.iso.localeCompare(b.iso),
  );

  const inRange = (d: Date, days: number) =>
    d.getTime() - now.getTime() < days * 86_400_000 &&
    d.getTime() > now.getTime() - 86_400_000;
  const upcoming = [
    ...core.visits
      .filter((v) => inRange(v.scheduledAt, 15))
      .map((v) => ({
        at: v.scheduledAt,
        type: "Visita",
        title: `${core.propertyById.get(v.propertyId ?? "")?.reference ?? ""} · ${core.contactById.get(v.contactId ?? "")?.name ?? ""}`,
        sub: userName(core, v.agentId),
        tone: toneOf(VISIT_STATUS, v.status),
        href: "/crm/visitas",
      })),
    ...core.activities
      .filter(
        (a) => a.dueAt && inRange(a.dueAt, 15) && a.status !== "concluida",
      )
      .map((a) => ({
        at: a.dueAt as Date,
        type: ACTIVITY_TYPE[a.type],
        title: a.title,
        sub: userName(core, a.userId),
        tone: toneOf(PRIORITY, a.priority),
        href: "/crm/tarefas",
      })),
  ].sort((a, b) => a.at.getTime() - b.at.getTime());

  const weekBars = WEEKDAYS.map((label, i) => ({
    label,
    value: events.filter((e) => new Date(`${e.iso}T12:00:00`).getDay() === i)
      .length,
    color: i === 0 || i === 6 ? "#3b5068" : "#7cfa27",
  }));

  const overdue = core.activities.filter(
    (a) =>
      a.dueAt &&
      new Date(a.dueAt).getTime() < now.getTime() &&
      a.status !== "concluida" &&
      a.status !== "cancelada",
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Agenda"
        subtitle="Visitas, tarefas e fechos de negócio num só calendário — sincronizado com leads, imóveis e pipeline."
        icon={<IconCalendar />}
        actions={
          <>
            <CreateButton
              entity="visits"
              label="Agendar visita"
              fields={visitFields(opt)}
              title="Agendar visita"
            />
            <CreateButton
              entity="activities"
              label="Nova tarefa"
              fields={activityFields(opt)}
              title="Nova tarefa"
            />
            <CreateButton
              entity="activities"
              label="Reunião"
              compact
              fields={activityFields(opt)}
              defaults={{ type: "reuniao" }}
              title="Nova reunião"
            />
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Eventos hoje"
          value={String(events.filter((e) => e.iso === todayKey).length)}
          icon={<IconCalendar />}
        />
        <StatCard
          label="Próximos 7 dias"
          value={String(
            events.filter(
              (e) =>
                e.iso >= todayKey &&
                e.iso <= iso(new Date(now.getTime() + 7 * 86_400_000)),
            ).length,
          )}
          icon={<IconClock />}
          color="#3b82f6"
        />
        <StatCard
          label="Visitas confirmadas"
          value={String(
            core.visits.filter(
              (v) =>
                ["agendada", "confirmada"].includes(v.status) &&
                v.scheduledAt.getTime() > now.getTime(),
            ).length,
          )}
          icon={<IconPin />}
          color="#f59e0b"
          href="/crm/visitas"
        />
        <StatCard
          label="Tarefas em atraso"
          value={String(overdue.length)}
          icon={<IconCheck />}
          color="#ef4444"
          href="/crm/tarefas"
        />
      </div>

      <Calendar events={events} />

      <div className="grid gap-4 xl:grid-cols-3">
        <SectionCard
          className="xl:col-span-2"
          title="Próximos 15 dias"
          subtitle={`${upcoming.length} compromissos`}
        >
          {upcoming.length === 0 ? (
            <EmptyState
              title="Agenda livre"
              hint="Agende visitas ou crie tarefas para manter o ritmo comercial."
              icon={<IconCalendar />}
            />
          ) : (
            <ul className="divide-y divide-line/50">
              {upcoming.slice(0, 12).map((e, i) => (
                <li
                  key={i}
                  className="flex flex-wrap items-center gap-3 py-2.5"
                >
                  <span className="w-32 shrink-0 text-[12.5px] font-bold text-accent">
                    {fmtDateTime(e.at)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-medium text-t1">
                      {e.title}
                    </span>
                    <span className="block truncate text-[11.5px] text-t4">
                      {e.type} · {e.sub}
                    </span>
                  </span>
                  <Badge
                    label={e.tone.label}
                    cls={e.tone.cls}
                    dot={e.tone.dot}
                    size="sm"
                  />
                </li>
              ))}
            </ul>
          )}
        </SectionCard>

        <SectionCard title="Carga semanal" subtitle="Eventos por dia da semana">
          <BarsChart data={weekBars} height={140} />
          <div className="mt-4 space-y-2 border-t border-line/60 pt-3 text-[12px]">
            <p className="flex items-center justify-between text-t3">
              <span>Visitas marcadas</span>{" "}
              <b className="text-t1">{visitEvents.length}</b>
            </p>
            <p className="flex items-center justify-between text-t3">
              <span>Tarefas agendadas</span>{" "}
              <b className="text-t1">{taskEvents.length}</b>
            </p>
            <p className="flex items-center justify-between text-t3">
              <span>Fechos previstos</span>{" "}
              <b className="text-t1">{dealEvents.length}</b>
            </p>
          </div>
        </SectionCard>
      </div>
    </div>
  );
}
