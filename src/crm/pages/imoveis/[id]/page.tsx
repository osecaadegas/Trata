import Link from "@crm/lib/link";
import { notFound } from "@crm/lib/navigation";
import {
  BUSINESS_TYPE,
  DEAL_STAGE,
  PROPERTY_STATUS,
  PROPERTY_TYPE,
  VISIT_STATUS,
  eur,
  fmtDate,
  fmtDateTime,
  num,
  relativeTime,
  toneOf,
} from "@crm/lib/utils";
import {
  amountOf,
  commissionOf,
  matchesForProperty,
  priceOf,
  userName,
} from "@crm/lib/data";
import { buildOptions } from "@crm/lib/options";
import {
  dealFields,
  propertyFields,
  valuationFields,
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
import { Gallery } from "@crm/components/gallery";
import { CreateButton, EditButton, InlineSelect } from "@crm/components/forms";
import { PROPERTY_STATUSES } from "@crm/lib/fields";
import {
  IconArea,
  IconBath,
  IconBed,
  IconDoc,
  IconEuro,
  IconPin,
  IconUsers,
} from "@crm/components/icons";

export default function PropertyDetailPage({
  core,
  params = {},
  searchParams = {},
}: {
  core: any;
  params?: any;
  searchParams?: any;
}) {
  const { id } = params;
  const property = core.propertyById.get(id);
  if (!property) notFound();
  const opt = buildOptions(core);

  const agent = core.userById.get(property.agentId ?? "");
  const owner = core.contactById.get(property.ownerContactId ?? "");
  const deals = core.deals.filter((d) => d.propertyId === id);
  const visits = core.visits
    .filter((v) => v.propertyId === id)
    .sort((a, b) => b.scheduledAt.getTime() - a.scheduledAt.getTime());
  const docs = core.documents.filter(
    (d) => d.entityType === "imovel" && d.entityId === id,
  );
  const valuations = core.valuations.filter((v) => v.propertyId === id);
  const matches = matchesForProperty(core, property);
  const st = toneOf(PROPERTY_STATUS, property.status);
  const price = priceOf(property);

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2 text-[11.5px] text-t4">
        <Link href="/crm/imoveis" className="hover:text-accent">
          ← Carteira de imóveis
        </Link>
        <span>/</span>
        <span className="text-t2">{property.reference}</span>
        {!["angariacao", "suspenso"].includes(property.status) && (
          <a
            href={`/imovel/${property.id}`}
            target="_blank"
            rel="noreferrer"
            className="ml-auto text-accent"
          >
            Ver no website ↗
          </a>
        )}
      </div>

      <PageHeader
        title={property.title}
        subtitle={`${PROPERTY_TYPE[property.type]} · ${BUSINESS_TYPE[property.business]} · ${property.parish}, ${property.municipality} (${property.district})`}
        icon={<IconPin />}
        actions={
          <>
            <CreateButton
              entity="visits"
              label="Agendar visita"
              compact
              fields={visitFields(opt)}
              defaults={{ propertyId: id }}
              title="Agendar visita"
            />
            <CreateButton
              entity="deals"
              label="Criar negócio"
              compact
              fields={dealFields(opt)}
              defaults={{
                propertyId: id,
                amount: price,
                title: ` → ${property.reference}`,
              }}
              title="Novo negócio"
            />
            <CreateButton
              entity="valuations"
              label="Avaliação"
              compact
              fields={valuationFields(opt)}
              defaults={{
                propertyId: id,
                requestAddress: property.address ?? "",
              }}
              title="Registar avaliação"
            />
            <EditButton
              entity="properties"
              row={property as unknown as Record<string, unknown>}
              fields={propertyFields(opt)}
              label="Editar imóvel"
              wide
              title={property.title}
            />
          </>
        }
      />

      <div className="grid gap-4 xl:grid-cols-[1fr_340px]">
        <div className="space-y-4">
          <Gallery photos={property.photos} title={property.title} />

          <Card className="p-4 sm:p-5">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-[11px] font-bold tracking-widest text-accent uppercase">
                  {property.reference}
                </p>
                <p className="mt-1 text-3xl font-extrabold text-t1">
                  {eur(price)}
                </p>
                <p className="mt-1 text-[12.5px] text-t4">
                  {property.area
                    ? `${Math.round(price / property.area).toLocaleString("pt-PT")} €/m²`
                    : "—"}{" "}
                  · {property.negotiable ? "preço negociável" : "preço fixo"} ·
                  comissão {property.commissionPercent}%
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge label={st.label} cls={st.cls} dot={st.dot} />
                <Badge
                  label={BUSINESS_TYPE[property.business]}
                  cls="bg-accent/15 text-accent"
                />
                {property.exclusivity ? (
                  <Badge
                    label="Exclusividade"
                    cls="bg-violet/15 text-[#d8b4fe]"
                  />
                ) : null}
                <InlineSelect
                  entity="properties"
                  id={property.id}
                  field="status"
                  value={property.status}
                  options={PROPERTY_STATUSES}
                  className="!w-40"
                />
              </div>
            </div>

            <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-line/60 pt-4 sm:grid-cols-4">
              <KeyValue label="Quartos">
                <span className="inline-flex items-center gap-1.5">
                  <IconBed width={14} height={14} className="text-t4" />{" "}
                  {property.bedrooms ?? 0}
                </span>
              </KeyValue>
              <KeyValue label="Casas de banho">
                <span className="inline-flex items-center gap-1.5">
                  <IconBath width={14} height={14} className="text-t4" />{" "}
                  {property.bathrooms ?? 0}
                </span>
              </KeyValue>
              <KeyValue label="Área útil">
                <span className="inline-flex items-center gap-1.5">
                  <IconArea width={14} height={14} className="text-t4" />{" "}
                  {num(property.area)} m²
                </span>
              </KeyValue>
              <KeyValue label="Área terreno">
                {property.plotArea ? `${num(property.plotArea)} m²` : "—"}
              </KeyValue>
              <KeyValue label="Ano">{property.yearBuilt ?? "—"}</KeyValue>
              <KeyValue label="Energia">
                {property.energyRating ?? "—"}
              </KeyValue>
              <KeyValue label="Publicado">
                {fmtDate(property.listedAt)}
              </KeyValue>
              <KeyValue label="Visualizações">{num(property.views)}</KeyValue>
            </dl>

            {property.features.length ? (
              <div className="mt-4 flex flex-wrap gap-1.5 border-t border-line/60 pt-4">
                {property.features.map((f) => (
                  <span
                    key={f}
                    className="rounded-lg border border-line/70 bg-white/[0.03] px-2.5 py-1 text-[11.5px] text-t2"
                  >
                    {f}
                  </span>
                ))}
              </div>
            ) : null}

            {property.description ? (
              <p className="mt-4 border-t border-line/60 pt-4 text-[13px] leading-relaxed text-t3">
                {property.description}
              </p>
            ) : null}

            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line/60 pt-4 text-[12px] text-t3">
              <IconPin width={14} height={14} className="text-accent" />
              {property.address ?? "Morada por preencher"}, {property.parish},{" "}
              {property.municipality} — {property.district}
            </div>
          </Card>

          <SectionCard
            title={`Leads compatíveis (${matches.length})`}
            subtitle="Sugestões automáticas com base em orçamento, zona, tipologia e quartos"
          >
            {matches.length === 0 ? (
              <EmptyState
                title="Sem leads compatíveis"
                hint="Ajuste o preço ou promova o imóvel numa campanha de marketing."
                icon={<IconUsers />}
              />
            ) : (
              <ul className="space-y-2">
                {matches.map((m) => {
                  const c = m.contact;
                  return (
                    <li
                      key={c.id}
                      className="flex flex-wrap items-center gap-3 rounded-xl border border-line/60 bg-white/[0.02] p-3"
                    >
                      <ScoreRing value={m.fit} size={38} />
                      <div className="min-w-0 flex-1">
                        <Link
                          href={`/crm/leads/${c.id}`}
                          className="block truncate text-[13px] font-semibold text-t1 hover:text-accent"
                        >
                          {c.name}
                        </Link>
                        <p className="truncate text-[11.5px] text-t4">
                          {c.preferredLocation ??
                            c.preferredDistrict ??
                            "zona indiferente"}{" "}
                          · orçamento {c.budgetMax ? eur(c.budgetMax) : "—"} ·{" "}
                          {c.phone ?? c.email}
                        </p>
                      </div>
                      <Avatar
                        name={userName(core, c.assignedTo)}
                        size={26}
                        color={
                          core.userById.get(c.assignedTo ?? "")?.avatarColor ??
                          "#7cfa27"
                        }
                      />
                      <CreateButton
                        entity="deals"
                        label="Criar negócio"
                        compact
                        fields={dealFields(opt)}
                        defaults={{
                          contactId: c.id,
                          propertyId: id,
                          amount: price,
                          title: `${c.name} → ${property.reference}`,
                        }}
                        title="Novo negócio"
                      />
                      <CreateButton
                        entity="visits"
                        label="Visita"
                        compact
                        fields={visitFields(opt)}
                        defaults={{
                          contactId: c.id,
                          propertyId: id,
                          meetingPoint: property.address ?? "",
                        }}
                        title="Agendar visita"
                      />
                    </li>
                  );
                })}
              </ul>
            )}
          </SectionCard>

          <SectionCard
            title={`Negócios associados (${deals.length})`}
            bodyClass="p-0"
          >
            {deals.length === 0 ? (
              <div className="p-4">
                <EmptyState
                  title="Sem negócios para este imóvel"
                  icon={<IconEuro />}
                />
              </div>
            ) : (
              <ul className="divide-y divide-line/50">
                {deals.map((d) => {
                  const tone = toneOf(DEAL_STAGE, d.stage);
                  return (
                    <li
                      key={d.id}
                      className="flex flex-wrap items-center gap-3 px-4 py-3"
                    >
                      <Badge label={tone.label} cls={tone.cls} dot={tone.dot} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-semibold text-t1">
                          {d.title}
                        </p>
                        <p className="text-[11.5px] text-t4">
                          {userName(core, d.agentId)} · fecho{" "}
                          {fmtDate(d.expectedCloseDate)}
                        </p>
                      </div>
                      <div className="w-28">
                        <Progress value={d.probability} color={tone.hex} />
                        <p className="mt-1 text-right text-[10.5px] text-t4">
                          {d.probability}%
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-[13.5px] font-bold text-t1">
                          {eur(amountOf(d))}
                        </p>
                        <p className="text-[11px] text-accent">
                          {eur(commissionOf(d))} comissão
                        </p>
                      </div>
                      <InlineSelect
                        entity="deals"
                        id={d.id}
                        field="stage"
                        value={d.stage}
                        options={Object.entries(DEAL_STAGE).map(
                          ([value, v]) => ({ value, label: v.label }),
                        )}
                        className="!w-36"
                      />
                    </li>
                  );
                })}
              </ul>
            )}
          </SectionCard>

          <SectionCard title={`Visitas (${visits.length})`} bodyClass="p-0">
            {visits.length === 0 ? (
              <div className="p-4">
                <EmptyState
                  title="Sem visitas registadas"
                  hint="Agende a primeira visita a este imóvel."
                  icon={<IconPin />}
                />
              </div>
            ) : (
              <ul className="divide-y divide-line/50">
                {visits.map((v) => {
                  const tone = toneOf(VISIT_STATUS, v.status);
                  return (
                    <li
                      key={v.id}
                      className="flex flex-wrap items-center gap-3 px-4 py-2.5"
                    >
                      <span className="w-32 shrink-0 text-[12.5px] font-semibold text-accent">
                        {fmtDateTime(v.scheduledAt)}
                      </span>
                      <Link
                        href={`/crm/leads/${v.contactId}`}
                        className="min-w-0 flex-1 truncate text-[12.5px] text-t1 hover:text-accent"
                      >
                        {core.contactById.get(v.contactId ?? "")?.name ?? "—"}
                      </Link>
                      <span className="text-[11.5px] text-t4">
                        {userName(core, v.agentId)}
                      </span>
                      <Badge
                        label={tone.label}
                        cls={tone.cls}
                        dot={tone.dot}
                        size="sm"
                      />
                      {v.rating ? (
                        <span className="text-[11px] text-warn">
                          {"★".repeat(v.rating)}
                        </span>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            )}
          </SectionCard>
        </div>

        <div className="space-y-4">
          <SectionCard title="Consultor angariador">
            <div className="flex items-center gap-3">
              <Avatar
                name={agent?.name ?? "—"}
                size={44}
                color={agent?.avatarColor ?? "#7cfa27"}
              />
              <div className="min-w-0">
                <p className="truncate text-[13.5px] font-semibold text-t1">
                  {agent?.name ?? "Não atribuído"}
                </p>
                <p className="truncate text-[11.5px] text-t4">
                  {agent?.phone ?? ""}
                </p>
                <p className="truncate text-[11.5px] text-t4">
                  {agent?.languages ?? ""}
                </p>
              </div>
            </div>
            <Link
              href="/crm/equipa"
              className="mt-3 inline-block text-[11px] font-semibold text-accent hover:underline"
            >
              Ver desempenho da equipa →
            </Link>
          </SectionCard>

          <SectionCard title="Proprietário">
            {owner ? (
              <div>
                <Link
                  href={`/crm/leads/${owner.id}`}
                  className="flex items-center gap-2 text-[13px] font-semibold text-t1 hover:text-accent"
                >
                  <Avatar name={owner.name} size={30} /> {owner.name}
                </Link>
                <p className="mt-1 text-[11.5px] text-t4">
                  {owner.phone ?? owner.email}
                </p>
                <p className="text-[11.5px] text-t4">
                  Último contacto: {relativeTime(owner.lastContactAt)}
                </p>
              </div>
            ) : (
              <p className="text-xs text-t4">
                Sem proprietário associado. Edite o imóvel para ligar o
                contacto.
              </p>
            )}
          </SectionCard>

          <SectionCard title="Indicadores">
            <ul className="space-y-2 text-[12.5px]">
              <li className="flex items-center justify-between">
                <span className="text-t4">Visualizações no site</span>
                <b className="text-t1">{num(property.views)}</b>
              </li>
              <li className="flex items-center justify-between">
                <span className="text-t4">Leads compatíveis</span>
                <b className="text-accent">{matches.length}</b>
              </li>
              <li className="flex items-center justify-between">
                <span className="text-t4">Visitas realizadas</span>
                <b className="text-t1">
                  {visits.filter((v) => v.status === "realizada").length}
                </b>
              </li>
              <li className="flex items-center justify-between">
                <span className="text-t4">Negócios ativos</span>
                <b className="text-t1">
                  {
                    deals.filter(
                      (d) => d.stage !== "ganho" && d.stage !== "perdido",
                    ).length
                  }
                </b>
              </li>
              <li className="flex items-center justify-between">
                <span className="text-t4">Comissão potencial</span>
                <b className="text-accent">
                  {eur((price * Number(property.commissionPercent)) / 100)}
                </b>
              </li>
              <li className="flex items-center justify-between">
                <span className="text-t4">Dias em comercialização</span>
                <b className="text-t1">
                  {Math.round(
                    (Date.now() - new Date(property.listedAt).getTime()) /
                      86_400_000,
                  )}
                </b>
              </li>
            </ul>
          </SectionCard>

          <SectionCard
            title={`Documentos (${docs.length})`}
            action={
              <Link
                href="/crm/documentos"
                className="text-[11px] font-semibold text-accent hover:underline"
              >
                Gestão →
              </Link>
            }
          >
            {docs.length === 0 ? (
              <p className="text-xs text-t4">
                Sem documentos. Carregue caderneta predial, certidão permanente
                e contrato de mediação.
              </p>
            ) : (
              <ul className="space-y-1.5">
                {docs.map((d) => (
                  <li
                    key={d.id}
                    className="flex items-center gap-2 rounded-lg border border-line/60 bg-white/[0.02] px-2.5 py-2"
                  >
                    <IconDoc
                      width={14}
                      height={14}
                      className="shrink-0 text-accent"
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
          </SectionCard>

          {valuations.length ? (
            <SectionCard title={`Avaliações (${valuations.length})`}>
              <ul className="space-y-2">
                {valuations.map((v) => (
                  <li
                    key={v.id}
                    className="rounded-lg border border-line/60 bg-white/[0.02] p-2.5"
                  >
                    <p className="text-[12px] font-medium text-t1">
                      {fmtDate(v.requestedAt)}
                    </p>
                    <p className="text-[11.5px] text-t4">
                      {v.valueMin && v.valueMax
                        ? `${eur(v.valueMin)} — ${eur(v.valueMax)}`
                        : "valor por definir"}
                    </p>
                  </li>
                ))}
              </ul>
            </SectionCard>
          ) : null}
        </div>
      </div>
    </div>
  );
}
