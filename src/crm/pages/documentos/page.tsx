import { DocumentLink, UploadDocumentButton } from "@crm/components/documents";
import Link from "@crm/lib/link";
import { DOC_TYPE, fmtDate, relativeTime } from "@crm/lib/utils";
import { userName } from "@crm/lib/data";
import { buildOptions } from "@crm/lib/options";
import { DOC_TYPES, documentFields } from "@crm/lib/fields";
import {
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
import { HBars } from "@crm/components/charts";
import { IconCheck, IconDoc, IconClock } from "@crm/components/icons";

type SP = { q?: string; type?: string; entityType?: string; status?: string };

const STATUS_OPTS = [
  { value: "valido", label: "Válido" },
  { value: "assinatura_pendente", label: "Assinatura pendente" },
  { value: "rascunho", label: "Rascunho" },
  { value: "expirado", label: "Expirado" },
];

const ENTITY_LABEL: Record<string, string> = {
  negocio: "Negócio",
  imovel: "Imóvel",
  contacto: "Contacto",
  avaliacao: "Avaliação",
};

export default function DocumentsPage({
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

  const rows = core.documents.filter((d) => {
    if (sp.type && d.type !== sp.type) return false;
    if (sp.entityType && d.entityType !== sp.entityType) return false;
    if (sp.status && d.status !== sp.status) return false;
    if (!q) return true;
    return d.name.toLowerCase().includes(q);
  });

  const expiring = core.documents.filter(
    (d) =>
      d.expiresAt && new Date(d.expiresAt).getTime() - now < 60 * 86_400_000,
  );
  const pending = core.documents.filter(
    (d) => d.status === "assinatura_pendente",
  );

  const byType = DOC_TYPES.slice(0, 8)
    .map((o, i) => ({
      label: o.label,
      value: core.documents.filter((d) => d.type === o.value).length,
      color: [
        "#7cfa27",
        "#14b8a6",
        "#3b82f6",
        "#a855f7",
        "#f59e0b",
        "#ec4899",
        "#22c55e",
        "#0d9488",
      ][i % 8],
    }))
    .filter((x) => x.value > 0);

  const entityLink = (d: (typeof rows)[number]) => {
    if (!d.entityId) return null;
    if (d.entityType === "imovel") return `/crm/imoveis/${d.entityId}`;
    if (d.entityType === "contacto") return `/crm/leads/${d.entityId}`;
    if (d.entityType === "negocio") return "/crm/pipeline";
    return "/crm/avaliacoes";
  };
  const entityName = (d: (typeof rows)[number]) => {
    if (!d.entityId) return "—";
    if (d.entityType === "imovel")
      return core.propertyById.get(d.entityId)?.reference ?? "—";
    if (d.entityType === "contacto")
      return core.contactById.get(d.entityId)?.name ?? "—";
    if (d.entityType === "negocio")
      return core.dealById.get(d.entityId)?.title ?? "—";
    return "Avaliação";
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Gestão documental"
        subtitle="Contratos de mediação, CPCV, escrituras, cadernetas e certidões — ligados ao imóvel, ao negócio ou ao cliente."
        icon={<IconDoc />}
        actions={
          <>
            <form className="flex flex-wrap items-center gap-2">
              <input
                name="q"
                defaultValue={sp.q}
                placeholder="Nome do documento…"
                className="field !w-44"
              />
              <select
                name="type"
                defaultValue={sp.type ?? ""}
                className="field !w-40"
              >
                <option value="">Tipo</option>
                {DOC_TYPES.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
              <select
                name="entityType"
                defaultValue={sp.entityType ?? ""}
                className="field !w-32"
              >
                <option value="">Associado a</option>
                {Object.entries(ENTITY_LABEL).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
              <select
                name="status"
                defaultValue={sp.status ?? ""}
                className="field !w-40"
              >
                <option value="">Estado</option>
                {STATUS_OPTS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
              <button className="btn-ghost px-3 py-2 text-xs" type="submit">
                Filtrar
              </button>
            </form>
            <UploadDocumentButton />
            <CreateButton
              entity="documents"
              label="Registar ligação"
              fields={documentFields(opt)}
              title="Novo documento"
              wide
            />
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Documentos"
          value={String(core.documents.length)}
          icon={<IconDoc />}
        />
        <StatCard
          label="Válidos"
          value={String(
            core.documents.filter((d) => d.status === "valido").length,
          )}
          icon={<IconCheck />}
          color="#7cfa27"
        />
        <StatCard
          label="Assinatura pendente"
          value={String(pending.length)}
          icon={<IconClock />}
          color="#f59e0b"
        />
        <StatCard
          label="A expirar (60d)"
          value={String(expiring.length)}
          icon={<IconClock />}
          color="#ef4444"
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_320px]">
        <SectionCard title={`${rows.length} documentos`} bodyClass="p-0">
          {rows.length === 0 ? (
            <div className="p-4">
              <EmptyState
                title="Sem documentos"
                hint="Carregue o contrato de mediação para começar o processo."
                icon={<IconDoc />}
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left">
                <thead className="border-b border-line/60 text-[10.5px] uppercase tracking-wider text-t5">
                  <tr>
                    <th className="px-4 py-2.5">Nome</th>
                    <th className="px-4 py-2.5">Tipo</th>
                    <th className="px-4 py-2.5">Associado</th>
                    <th className="px-4 py-2.5">Estado</th>
                    <th className="px-4 py-2.5">Validade</th>
                    <th className="px-4 py-2.5">Carregado</th>
                    <th className="px-4 py-2.5" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/40">
                  {rows.map((d) => {
                    const href = entityLink(d);
                    const statusTone =
                      d.status === "valido"
                        ? "bg-accent/15 text-accent"
                        : d.status === "assinatura_pendente"
                          ? "bg-warn/15 text-[#fcd34d]"
                          : d.status === "expirado"
                            ? "bg-danger/15 text-[#fca5a5]"
                            : "bg-white/5 text-t3";
                    return (
                      <tr key={d.id} className="table-row text-[13px]">
                        <td className="px-4 py-2.5">
                          <span className="flex items-center gap-2 font-medium text-t1">
                            <IconDoc
                              width={14}
                              height={14}
                              className="shrink-0 text-accent"
                            />
                            <DocumentLink
                              url={d.url}
                              className="max-w-[260px] truncate text-left hover:text-accent"
                            >
                              {d.name}
                            </DocumentLink>
                          </span>
                          <span className="text-[11px] text-t5">
                            {d.sizeKb
                              ? `${Math.round(d.sizeKb / 1024)} MB`
                              : ""}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 text-t3">
                          {DOC_TYPE[d.type] ?? d.type}
                        </td>
                        <td className="px-4 py-2.5 text-t3">
                          <span className="text-[10.5px] uppercase text-t5">
                            {ENTITY_LABEL[d.entityType] ?? d.entityType}
                          </span>
                          {href ? (
                            <Link
                              href={href}
                              className="block truncate text-t2 hover:text-accent"
                            >
                              {entityName(d)}
                            </Link>
                          ) : (
                            <span className="block truncate text-t2">
                              {entityName(d)}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-2.5">
                          <InlineSelect
                            entity="documents"
                            id={d.id}
                            field="status"
                            value={d.status}
                            options={STATUS_OPTS}
                            className={`!w-40 ${statusTone}`}
                          />
                        </td>
                        <td className="px-4 py-2.5 text-t3">
                          {d.expiresAt ? fmtDate(d.expiresAt) : "—"}
                        </td>
                        <td className="px-4 py-2.5 text-[11.5px] text-t4">
                          {userName(core, d.uploadedBy)}
                          <span className="block text-[10.5px] text-t5">
                            {relativeTime(d.createdAt)}
                          </span>
                        </td>
                        <td className="px-4 py-2.5">
                          <div className="flex justify-end gap-1.5">
                            <EditButton
                              entity="documents"
                              row={d as unknown as Record<string, unknown>}
                              fields={documentFields(opt)}
                              label="Editar"
                              wide
                              title={d.name}
                            />
                            <DeleteButton
                              entity="documents"
                              id={d.id}
                              confirmText={`Eliminar ${d.name}?`}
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
            title="Checklist documental"
            subtitle="Cobertura por tipo de documento"
          >
            <HBars data={byType} format={(v) => `${v} doc.`} />
          </SectionCard>

          <SectionCard
            title="Alertas de validade"
            subtitle={`${expiring.length} documentos`}
          >
            {expiring.length === 0 ? (
              <p className="text-xs text-t4">
                Nenhum documento a expirar nos próximos 60 dias.
              </p>
            ) : (
              <ul className="space-y-2">
                {expiring.slice(0, 6).map((d) => {
                  const days = Math.ceil(
                    (new Date(d.expiresAt as string).getTime() - now) /
                      86_400_000,
                  );
                  return (
                    <li
                      key={d.id}
                      className="rounded-xl border border-warn/25 bg-warn/[0.06] p-2.5"
                    >
                      <p className="truncate text-[12px] font-medium text-t1">
                        {d.name}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#fcd34d]">
                        {days < 0
                          ? `expirou há ${Math.abs(days)} dias`
                          : `expira em ${days} dias`}
                      </p>
                      <Progress
                        value={Math.max(0, Math.min(100, 100 - days))}
                        color="#f59e0b"
                        height={4}
                      />
                    </li>
                  );
                })}
              </ul>
            )}
          </SectionCard>

          <Card className="p-4">
            <p className="text-[12px] leading-relaxed text-t3">
              <b className="text-accent">Processo completo:</b> contrato de
              mediação → fotografias → caderneta predial → certidão permanente →
              CPCV → escritura. Cada documento fica associado ao registo
              correspondente.
            </p>
          </Card>

          <SectionCard title="Por entidade">
            <ul className="space-y-1.5">
              {Object.entries(ENTITY_LABEL).map(([k, v]) => (
                <li key={k}>
                  <Link
                    href={`/crm/documentos?entityType=${k}`}
                    className="flex items-center justify-between rounded-lg px-2 py-1.5 text-[12px] text-t3 transition hover:bg-white/[0.04] hover:text-t1"
                  >
                    <span>{v}</span>
                    <Badge
                      label={String(
                        core.documents.filter((d) => d.entityType === k).length,
                      )}
                      cls="bg-white/5 text-t2"
                      size="sm"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
