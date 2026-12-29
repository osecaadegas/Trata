import Link from "@crm/lib/link";
import { notFound } from "@crm/lib/navigation";
import {
  ACTIVITY_STATUS,
  ACTIVITY_TYPE,
  CHANNEL,
  CONTACT_TYPE,
  DEAL_STAGE,
  LEAD_SOURCE,
  LEAD_STATUS,
  PRIORITY,
  VISIT_STATUS,
  eur,
  fmtDate,
  fmtDateTime,
  relativeTime,
  toneOf,
} from "@crm/lib/utils";
import {
  amountOf,
  commissionOf,
  matchesForContact,
  userName,
} from "@crm/lib/data";
import { buildOptions } from "@crm/lib/options";
import {
  activityFields,
  communicationFields,
  contactFields,
  dealFields,
  visitFields,
} from "@crm/lib/fields";
import {
  Avatar,
  Badge,
  Card,
  EmptyState,
  KeyValue,
  PageHeader,
  Progress,
  ScoreRing,
  SectionCard,
} from "@crm/components/ui";
import { PropertyCard } from "@crm/components/cards";
import { LeadQualification } from "@crm/components/lead-qualification";
import { CreateButton, EditButton, ToggleDone } from "@crm/components/forms";
import {
  IconCalendar,
  IconCheck,
  IconDoc,
  IconEuro,
  IconMail,
  IconPhone,
  IconPin,
  IconUsers,
} from "@crm/components/icons";

export default function LeadDetailPage({
  core,
  params = {},
  searchParams = {},
}: {
  core: any;
  params?: any;
  searchParams?: any;
}) {
  const { id } = params;
  const contact = core.contactById.get(id);
  if (!contact) notFound();
  const opt = buildOptions(core);

  const deals = core.deals.filter((d) => d.contactId === id);
  const visits = core.visits
    .filter((v) => v.contactId === id)
    .sort((a, b) => b.scheduledAt.getTime() - a.scheduledAt.getTime());
  const acts = core.activities
    .filter((a) => a.contactId === id)
    .sort((a, b) => (b.dueAt?.getTime() ?? 0) - (a.dueAt?.getTime() ?? 0));
  const comms = core.communications
    .filter((c) => c.contactId === id)
    .sort((a, b) => b.at.getTime() - a.at.getTime());
  const docs = core.documents.filter(
    (d) => d.entityType === "contacto" && d.entityId === id,
  );
  const primaryProperty = core.propertyById.get(contact.primaryPropertyId ?? contact.qualification?.property_id ?? '');
  const matches = matchesForContact(core, contact).filter((p) => p.property.id !== primaryProperty?.id);
  const budgetReference = contact.qualification?.budget_max_is_reference && Number(contact.budgetMax) === Number(contact.qualification?.property_price);
  const agent = core.userById.get(contact.assignedTo ?? "");

  type Ev = {
    at: Date;
    kind: string;
    title: string;
    sub: string;
    color: string;
  };
  const timeline: Ev[] = [
    ...acts.map<Ev>((a) => ({
      at: a.dueAt ?? a.createdAt,
      kind: ACTIVITY_TYPE[a.type],
      title: a.title,
      sub: `${toneOf(ACTIVITY_STATUS, a.status).label} · ${toneOf(PRIORITY, a.priority).label}`,
      color: toneOf(ACTIVITY_STATUS, a.status).hex,
    })),
    ...comms.map<Ev>((c) => ({
      at: c.at,
      kind: CHANNEL[c.channel] ?? c.channel,
      title: c.subject,
      sub:
        c.direction === "entrada"
          ? "Recebido do cliente"
          : "Enviado pela TRATA",
      color: c.direction === "entrada" ? "#3b82f6" : "#14b8a6",
    })),
    ...visits.map<Ev>((v) => ({
      at: v.scheduledAt,
      kind: "Visita",
      title: `${core.propertyById.get(v.propertyId ?? "")?.reference ?? "Imóvel"} · ${core.propertyById.get(v.propertyId ?? "")?.municipality ?? ""}`,
      sub: toneOf(VISIT_STATUS, v.status).label,
      color: "#f59e0b",
    })),
    ...deals.map<Ev>((d) => ({
      at: d.updatedAt,
      kind: "Negócio",
      title: d.title,
      sub: `${DEAL_STAGE[d.stage].label} · ${eur(amountOf(d))}`,
      color: DEAL_STAGE[d.stage].hex,
    })),
  ].sort((a, b) => b.at.getTime() - a.at.getTime());

  const openTasks = acts.filter(
    (a) => a.status === "pendente" || a.status === "em_curso",
  );

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2 text-[11.5px] text-t4">
        <Link href="/crm/leads" className="hover:text-accent">
          ← Leads & Clientes
        </Link>
        <span>/</span>
        <span className="text-t2">{contact.name}</span>
      </div>

      <PageHeader
        title={contact.name}
        subtitle={`${CONTACT_TYPE[contact.type]} · origem ${LEAD_SOURCE[contact.source]} · na carteira ${relativeTime(contact.createdAt)}`}
        icon={<IconUsers />}
        actions={
          <>
            {contact.email ? (
              <a
                href={`mailto:${contact.email}`}
                className="btn-ghost inline-flex items-center gap-1.5 px-3 py-2 text-[13px]"
              >
                <IconMail width={15} height={15} /> E-mail
              </a>
            ) : null}
            {contact.phone ? (
              <a
                href={`tel:${contact.phone}`}
                className="btn-ghost inline-flex items-center gap-1.5 px-3 py-2 text-[13px]"
              >
                <IconPhone width={15} height={15} /> Ligar
              </a>
            ) : null}
            <CreateButton
              entity="activities"
              label="Tarefa"
              compact
              fields={activityFields(opt)}
              defaults={{ contactId: id }}
              title="Nova tarefa"
            />
            <CreateButton
              entity="communications"
              label="Comunicação"
              compact
              fields={communicationFields(opt)}
              defaults={{ contactId: id }}
              title="Registar comunicação"
            />
            <CreateButton
              entity="visits"
              label="Agendar visita"
              compact
              fields={visitFields(opt)}
              defaults={{ contactId: id }}
              title="Agendar visita"
            />
            <CreateButton
              entity="deals"
              label="Criar negócio"
              compact
              fields={dealFields(opt)}
              defaults={{ contactId: id, title: `${contact.name} → ` }}
              title="Novo negócio"
            />
            <EditButton
              entity="contacts"
              row={contact as unknown as Record<string, unknown>}
              fields={contactFields(opt)}
              label="Editar ficha"
              wide
              title={contact.name}
            />
          </>
        }
      />

      <div className="grid gap-4 xl:grid-cols-[1fr_340px]">
        <div className="space-y-4">
          <Card className="p-4 sm:p-5">
            <div className="flex flex-wrap items-start gap-5">
              <div className="flex items-center gap-3">
                <Avatar
                  name={contact.name}
                  size={56}
                  color={agent?.avatarColor ?? "#7cfa27"}
                />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      label={toneOf(LEAD_STATUS, contact.status).label}
                      cls={toneOf(LEAD_STATUS, contact.status).cls}
                      dot={toneOf(LEAD_STATUS, contact.status).dot}
                    />
                    <Badge
                      label={CONTACT_TYPE[contact.type]}
                      cls="bg-white/5 text-t3"
                    />
                    {contact.gdprConsent ? (
                      <Badge label="RGPD ✓" cls="bg-teal/15 text-[#5eead4]" />
                    ) : null}
                  </div>
                  <p className="mt-1.5 text-[12.5px] text-t3">
                    {contact.email ?? "sem e-mail"} ·{" "}
                    {contact.phone ?? "sem telefone"}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 rounded-xl border border-line/70 bg-white/[0.02] px-4 py-2.5">
                <ScoreRing value={contact.score} size={48} />
                <div>
                  <p className="text-[11px] uppercase tracking-wide text-t4">
                    Pontuação do lead
                  </p>
                  <p className="text-[12.5px] font-semibold text-t1">
                    {contact.score >= 75
                      ? "Lead quente 🔥"
                      : contact.score >= 50
                        ? "Lead morno"
                        : "Lead frio"}
                  </p>
                </div>
              </div>
              <div className="min-w-[180px] flex-1">
                <p className="text-[11px] uppercase tracking-wide text-t4">
                  Consultor responsável
                </p>
                <p className="mt-1 flex items-center gap-2 text-[13px] font-semibold text-t1">
                  <Avatar
                    name={agent?.name ?? "Sem consultor"}
                    size={24}
                    color={agent?.avatarColor ?? "#7cfa27"}
                  />
                  {userName(core, contact.assignedTo)}
                </p>
                <p className="mt-1 text-[11px] text-t4">
                  Último contacto: {relativeTime(contact.lastContactAt)}
                </p>
              </div>
            </div>

            <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-line/60 pt-4 sm:grid-cols-4">
              <KeyValue label="Orçamento mín.">
                {contact.budgetMin ? eur(contact.budgetMin) : "—"}
              </KeyValue>
              <KeyValue label="Orçamento máx.">
                {contact.budgetMax ? eur(contact.budgetMax) : "—"}
                {budgetReference ? <span className="block text-[10px] text-t4">Referência do imóvel · por confirmar</span> : null}
              </KeyValue>
              <KeyValue label="Tipologia">
                {contact.bedroomsNeeded ? `T${contact.bedroomsNeeded} · ` : ''}{contact.propertyType ?? "—"}
              </KeyValue>
              <KeyValue label="Quartos">
                {contact.bedroomsNeeded ?? "—"}
              </KeyValue>
              <KeyValue label="Zona preferida">
                {contact.preferredLocation ?? "—"}
              </KeyValue>
              <KeyValue label="Distrito">
                {contact.preferredDistrict ?? "—"}
              </KeyValue>
              <KeyValue label="Nacionalidade">
                {contact.nationality ?? "—"}
              </KeyValue>
              <KeyValue label="Financiamento">
                {contact.financing ?? "—"}
              </KeyValue>
            </dl>

            {contact.tags.length ? (
              <div className="mt-4 flex flex-wrap gap-1.5 border-t border-line/60 pt-4">
                {contact.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-accent/25 bg-accent/10 px-2.5 py-1 text-[11px] font-medium text-accent"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            ) : null}

            {contact.notes ? (
              <p className="mt-4 rounded-xl border border-line/70 bg-white/[0.02] p-3 text-[12.5px] leading-relaxed text-t3">
                {contact.notes}
              </p>
            ) : null}
          </Card>

          <LeadQualification qualification={contact.qualification} />
          {primaryProperty ? (
            <SectionCard title="Imóvel de origem / interesse principal" subtitle={contact.qualification?.property_title || primaryProperty.title}>
              <PropertyCard property={primaryProperty} href={`/crm/imoveis/${primaryProperty.id}`} />
            </SectionCard>
          ) : null}

          <SectionCard
            title={`Imóveis compatíveis (${matches.length})`}
            subtitle="Matching automático por orçamento, zona, tipologia e quartos"
            action={
              <Link
                href="/crm/imoveis"
                className="text-[11px] font-semibold text-accent hover:underline"
              >
                Ver carteira →
              </Link>
            }
          >
            {matches.length === 0 ? (
              <EmptyState
                title="Sem imóveis compatíveis de momento"
                hint="Atualize o orçamento ou a zona pretendida, ou angarie um novo imóvel."
                icon={<IconPin />}
              />
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {matches.map((m) => (
                  <PropertyCard
                    key={m.property.id}
                    property={m.property}
                    href={`/crm/imoveis/${m.property.id}`}
                    fit={m.fit}
                  />
                ))}
              </div>
            )}
          </SectionCard>

          <SectionCard
            title={`Negócios (${deals.length})`}
            subtitle="Oportunidades associadas a este cliente"
            bodyClass="p-0"
          >
            {deals.length === 0 ? (
              <div className="p-4">
                <EmptyState
                  title="Sem negócios criados"
                  hint="Crie um negócio para começar a acompanhar este cliente no pipeline."
                  icon={<IconEuro />}
                />
              </div>
            ) : (
              <ul className="divide-y divide-line/50">
                {deals.map((d) => {
                  const st = toneOf(DEAL_STAGE, d.stage);
                  return (
                    <li key={d.id} className="p-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-[13.5px] font-semibold text-t1">
                            {d.title}
                          </p>
                          <p className="text-[11.5px] text-t4">
                            {userName(core, d.agentId)} · fecho previsto{" "}
                            {fmtDate(d.expectedCloseDate)}
                            {d.lostReason ? ` · perdido: ${d.lostReason}` : ""}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <Badge label={st.label} cls={st.cls} dot={st.dot} />
                          <div className="text-right">
                            <p className="text-[14px] font-bold text-t1">
                              {eur(amountOf(d))}
                            </p>
                            <p className="text-[11px] text-accent">
                              comissão {eur(commissionOf(d))}
                            </p>
                          </div>
                        </div>
                      </div>
                      <div className="mt-2.5 flex items-center gap-2">
                        <Progress value={d.probability} color={st.hex} />
                        <span className="shrink-0 text-[11px] font-semibold text-t3">
                          {d.probability}%
                        </span>
                        <EditButton
                          entity="deals"
                          row={d as unknown as Record<string, unknown>}
                          fields={dealFields(opt)}
                          label="Editar"
                          title={d.title}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </SectionCard>

          <SectionCard
            title="Histórico completo"
            subtitle={`${timeline.length} eventos entre tarefas, comunicações, visitas e negócios`}
          >
            {timeline.length === 0 ? (
              <EmptyState
                title="Sem histórico"
                hint="Registe a primeira comunicação ou tarefa."
                icon={<IconCheck />}
              />
            ) : (
              <ol className="relative space-y-3 border-l border-line/70 pl-5">
                {timeline.slice(0, 22).map((e, i) => (
                  <li key={i} className="relative">
                    <span
                      className="absolute top-1.5 -left-[26px] size-3 rounded-full border-2 border-base"
                      style={{ background: e.color }}
                    />
                    <div className="rounded-xl border border-line/60 bg-white/[0.02] p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-[13px] font-medium text-t1">
                          {e.title}
                        </p>
                        <span className="text-[11px] text-t4">
                          {fmtDateTime(e.at)}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11.5px] text-t4">
                        <b style={{ color: e.color }}>{e.kind}</b> · {e.sub}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </SectionCard>
        </div>

        <div className="space-y-4">
          <SectionCard
            title="Tarefas abertas"
            subtitle={`${openTasks.length} pendentes`}
            action={
              <CreateButton
                entity="activities"
                label="+"
                compact
                fields={activityFields(opt)}
                defaults={{ contactId: id }}
                title="Nova tarefa"
              />
            }
          >
            {openTasks.length === 0 ? (
              <p className="text-xs text-t4">Sem tarefas pendentes.</p>
            ) : (
              <ul className="space-y-2">
                {openTasks.slice(0, 8).map((a) => (
                  <li
                    key={a.id}
                    className="flex items-start gap-2 rounded-xl border border-line/60 bg-white/[0.02] p-2.5"
                  >
                    <ToggleDone
                      entity="activities"
                      id={a.id}
                      done={a.status === "concluida"}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12.5px] font-medium text-t1">
                        {a.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-t4">
                        {fmtDateTime(a.dueAt)} ·{" "}
                        {toneOf(PRIORITY, a.priority).label}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>

          <SectionCard
            title="Visitas"
            subtitle={`${visits.length} registadas`}
            action={
              <CreateButton
                entity="visits"
                label="+"
                compact
                fields={visitFields(opt)}
                defaults={{ contactId: id }}
                title="Agendar visita"
              />
            }
          >
            {visits.length === 0 ? (
              <p className="text-xs text-t4">Sem visitas agendadas.</p>
            ) : (
              <ul className="space-y-2">
                {visits.slice(0, 6).map((v) => {
                  const st = toneOf(VISIT_STATUS, v.status);
                  const p = core.propertyById.get(v.propertyId ?? "");
                  return (
                    <li
                      key={v.id}
                      className="rounded-xl border border-line/60 bg-white/[0.02] p-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <Link
                          href={`/crm/imoveis/${v.propertyId}`}
                          className="truncate text-[12.5px] font-medium text-t1 hover:text-accent"
                        >
                          {p?.reference ?? "Imóvel"} · {p?.municipality}
                        </Link>
                        <Badge
                          label={st.label}
                          cls={st.cls}
                          dot={st.dot}
                          size="sm"
                        />
                      </div>
                      <p className="mt-0.5 flex items-center gap-1 text-[11px] text-t4">
                        <IconCalendar width={11} height={11} />{" "}
                        {fmtDateTime(v.scheduledAt)} ·{" "}
                        {userName(core, v.agentId)}
                      </p>
                      {v.feedback ? (
                        <p className="mt-1 text-[11px] text-t3 italic">
                          “{v.feedback}”
                        </p>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            )}
          </SectionCard>

          <SectionCard
            title="Documentos"
            subtitle={`${docs.length} associados`}
          >
            {docs.length === 0 ? (
              <p className="text-xs text-t4">
                Sem documentos carregados para este contacto.
              </p>
            ) : (
              <ul className="space-y-2">
                {docs.map((d) => (
                  <li
                    key={d.id}
                    className="flex items-center gap-2 rounded-xl border border-line/60 bg-white/[0.02] p-2.5"
                  >
                    <IconDoc
                      className="shrink-0 text-accent"
                      width={15}
                      height={15}
                    />
                    <span className="min-w-0 flex-1 truncate text-[12px] text-t2">
                      {d.name}
                    </span>
                    <span className="shrink-0 text-[10.5px] text-t5">
                      {fmtDate(d.createdAt)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <Link
              href="/crm/documentos"
              className="mt-3 inline-block text-[11px] font-semibold text-accent hover:underline"
            >
              Gestão documental →
            </Link>
          </SectionCard>

          <SectionCard title="Comunicações recentes">
            {comms.length === 0 ? (
              <p className="text-xs text-t4">Sem comunicações registadas.</p>
            ) : (
              <ul className="space-y-2">
                {comms.slice(0, 6).map((c) => (
                  <li
                    key={c.id}
                    className="rounded-xl border border-line/60 bg-white/[0.02] p-2.5"
                  >
                    <p className="truncate text-[12.5px] font-medium text-t1">
                      {c.subject}
                    </p>
                    <p className="mt-0.5 text-[11px] text-t4">
                      {CHANNEL[c.channel]} ·{" "}
                      {c.direction === "entrada" ? "entrada" : "saída"} ·{" "}
                      {relativeTime(c.at)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
