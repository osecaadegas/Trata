import Link from "@crm/lib/link";
import { CHANNEL, fmtDateTime, fmtTime, relativeTime } from "@crm/lib/utils";
import { userName } from "@crm/lib/data";
import { buildOptions } from "@crm/lib/options";
import { CHANNELS, communicationFields } from "@crm/lib/fields";
import {
  Avatar,
  Badge,
  Card,
  EmptyState,
  PageHeader,
  SectionCard,
  StatCard,
} from "@crm/components/ui";
import { CreateButton } from "@crm/components/forms";
import { BarsChart, Donut } from "@crm/components/charts";
import { IconMail, IconPhone, IconPin } from "@crm/components/icons";

type SP = {
  q?: string;
  channel?: string;
  direction?: string;
  contact?: string;
};
const PALETTE = [
  "#7cfa27",
  "#14b8a6",
  "#3b82f6",
  "#a855f7",
  "#f59e0b",
  "#ec4899",
  "#22c55e",
];

export default function CommunicationsPage({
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

  const rows = core.communications
    .filter((c) => {
      if (sp.channel && c.channel !== sp.channel) return false;
      if (sp.direction && c.direction !== sp.direction) return false;
      if (sp.contact && c.contactId !== sp.contact) return false;
      if (!q) return true;
      return (
        c.subject.toLowerCase().includes(q) ||
        (c.body ?? "").toLowerCase().includes(q) ||
        (core.contactById.get(c.contactId ?? "")?.name ?? "")
          .toLowerCase()
          .includes(q)
      );
    })
    .sort((a, b) => b.at.getTime() - a.at.getTime());

  const grouped = rows.reduce<Record<string, typeof rows>>((acc, c) => {
    const k = new Date(c.at).toDateString();
    acc[k] = [...(acc[k] ?? []), c];
    return acc;
  }, {});

  const last7 = core.communications.filter(
    (c) => now - c.at.getTime() < 7 * 86_400_000,
  );
  const byChannel = Object.entries(
    core.communications.reduce<Record<string, number>>((acc, c) => {
      acc[CHANNEL[c.channel] ?? c.channel] =
        (acc[CHANNEL[c.channel] ?? c.channel] ?? 0) + 1;
      return acc;
    }, {}),
  )
    .map(([label, value], i) => ({
      label,
      value,
      color: PALETTE[i % PALETTE.length],
    }))
    .sort((a, b) => b.value - a.value);

  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now - (6 - i) * 86_400_000);
    const k = d.toDateString();
    return {
      label: d.toLocaleDateString("pt-PT", { weekday: "short" }).slice(0, 3),
      value: core.communications.filter(
        (c) => new Date(c.at).toDateString() === k,
      ).length,
      color: "#14b8a6",
    };
  });

  const inbound = core.communications.filter(
    (c) => c.direction === "entrada",
  ).length;
  const outbound = core.communications.length - inbound;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Comunicações"
        subtitle="Registe o histórico de chamadas, e-mails, WhatsApp, SMS e reuniões. Este registo não envia mensagens aos clientes."
        icon={<IconMail />}
        actions={
          <>
            <form className="flex flex-wrap items-center gap-2">
              <input
                name="q"
                defaultValue={sp.q}
                placeholder="Assunto, cliente…"
                className="field !w-44"
              />
              <select
                name="channel"
                defaultValue={sp.channel ?? ""}
                className="field !w-32"
              >
                <option value="">Canal</option>
                {CHANNELS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
              <select
                name="direction"
                defaultValue={sp.direction ?? ""}
                className="field !w-36"
              >
                <option value="">Direção</option>
                <option value="entrada">Entrada</option>
                <option value="saida">Saída</option>
              </select>
              <select
                name="contact"
                defaultValue={sp.contact ?? ""}
                className="field !w-40"
              >
                <option value="">Contacto</option>
                {opt.contacts.map((o) => (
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
              entity="communications"
              label="Registar comunicação"
              fields={communicationFields(opt)}
              title="Registar comunicação"
              wide
            />
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Total registado"
          value={String(core.communications.length)}
          icon={<IconMail />}
        />
        <StatCard
          label="Últimos 7 dias"
          value={String(last7.length)}
          icon={<IconPhone />}
          color="#14b8a6"
        />
        <StatCard
          label="Recebidas"
          value={String(inbound)}
          hint={`${Math.round((inbound / Math.max(1, core.communications.length)) * 100)}% do total`}
          icon={<IconMail />}
          color="#3b82f6"
        />
        <StatCard
          label="Enviadas"
          value={String(outbound)}
          hint="Proatividade da equipa"
          icon={<IconMail />}
          color="#7cfa27"
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_320px]">
        <SectionCard
          title="Linha temporal"
          subtitle={`${rows.length} interações`}
          bodyClass="p-0"
        >
          {rows.length === 0 ? (
            <div className="p-4">
              <EmptyState
                title="Sem comunicações"
                hint="Registe a primeira interação com um cliente."
                icon={<IconMail />}
              />
            </div>
          ) : (
            <div className="divide-y divide-line/50">
              {Object.entries(grouped)
                .slice(0, 12)
                .map(([day, list]) => (
                  <div key={day} className="px-4 py-3">
                    <p className="mb-2 text-[11px] font-bold tracking-wide text-accent uppercase">
                      {new Date(day).toLocaleDateString("pt-PT", {
                        weekday: "long",
                        day: "numeric",
                        month: "long",
                      })}
                    </p>
                    <ul className="space-y-2">
                      {list.map((c) => {
                        const contact = core.contactById.get(c.contactId ?? "");
                        const inboundRow = c.direction === "entrada";
                        return (
                          <li
                            key={c.id}
                            className="flex items-start gap-3 rounded-xl border border-line/60 bg-white/[0.02] p-3"
                          >
                            <span
                              className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg"
                              style={{
                                background: inboundRow
                                  ? "rgba(59,130,246,.14)"
                                  : "rgba(124,250,39,.12)",
                                color: inboundRow ? "#93c5fd" : "#7cfa27",
                              }}
                            >
                              {c.channel === "telefone" ? (
                                <IconPhone width={15} height={15} />
                              ) : c.channel === "portal" ? (
                                <IconPin width={15} height={15} />
                              ) : (
                                <IconMail width={15} height={15} />
                              )}
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="text-[13px] font-semibold text-t1">
                                  {c.subject}
                                </p>
                                <Badge
                                  label={inboundRow ? "Recebido" : "Enviado"}
                                  cls={
                                    inboundRow
                                      ? "bg-info/15 text-[#93c5fd]"
                                      : "bg-accent/15 text-accent"
                                  }
                                  size="sm"
                                />
                                <Badge
                                  label={CHANNEL[c.channel]}
                                  cls="bg-white/5 text-t3"
                                  size="sm"
                                />
                                <span className="ml-auto text-[11px] text-t5">
                                  {fmtTime(c.at)}
                                </span>
                              </div>
                              {c.body ? (
                                <p className="mt-1 line-clamp-2 text-[11.5px] text-t4">
                                  {c.body}
                                </p>
                              ) : null}
                              <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-t4">
                                {contact ? (
                                  <Link
                                    href={`/crm/leads/${contact.id}`}
                                    className="inline-flex items-center gap-1.5 hover:text-accent"
                                  >
                                    <Avatar name={contact.name} size={18} />{" "}
                                    {contact.name}
                                  </Link>
                                ) : null}
                                <span>· {userName(core, c.userId)}</span>
                                {c.propertyId ? (
                                  <Link
                                    href={`/crm/imoveis/${c.propertyId}`}
                                    className="rounded bg-white/5 px-1.5 py-0.5 font-mono text-[10px] text-accent/80 hover:text-accent"
                                  >
                                    {
                                      core.propertyById.get(c.propertyId)
                                        ?.reference
                                    }
                                  </Link>
                                ) : null}
                              </div>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
            </div>
          )}
        </SectionCard>

        <div className="space-y-4">
          <SectionCard
            title="Por canal"
            subtitle="Onde falamos com os clientes"
          >
            <Donut
              data={byChannel}
              centerLabel="interações"
              centerValue={String(core.communications.length)}
              size={140}
              thickness={18}
            />
          </SectionCard>
          <SectionCard title="Últimos 7 dias" subtitle="Ritmo de contacto">
            <BarsChart data={days} height={140} color="#14b8a6" />
          </SectionCard>
          <Card className="p-4">
            <p className="text-[12px] leading-relaxed text-t3">
              Última interação registada{" "}
              <b className="text-accent">
                {relativeTime(core.communications[0]?.at)}
              </b>{" "}
              por{" "}
              <b className="text-t1">
                {userName(core, core.communications[0]?.userId ?? null)}
              </b>
              . Registar cada contacto mantém o histórico do cliente completo e
              melhora a taxa de resposta.
            </p>
          </Card>
        </div>
      </div>

      <Card className="p-4">
        <p className="text-[11.5px] text-t4">
          {fmtDateTime(core.communications[0]?.at)} — sincronizado com a ficha
          de cada lead em /crm/leads.
        </p>
      </Card>
    </div>
  );
}
