import { ExportLink } from "@crm/components/export-link";
import Link from "@crm/lib/link";
import { DEAL_STAGE, PIPELINE_ORDER, USER_ROLE, num } from "@crm/lib/utils";
import { SettingsForm } from "@crm/components/settings-form";
import { Badge, Card, PageHeader, SectionCard } from "@crm/components/ui";
import {
  IconDoc,
  IconGear,
  IconGlobe,
  IconLogo,
  IconMegaphone,
  IconUsers,
} from "@crm/components/icons";

const SWATCHES = [
  { name: "Accent (verde TRATA)", hex: "#7cfa27" },
  { name: "Accent hover", hex: "#6de01f" },
  { name: "Accent profundo", hex: "#57b318" },
  { name: "Secundário (teal)", hex: "#14b8a6" },
  { name: "Fundo principal", hex: "#0f172a" },
  { name: "Cartões", hex: "#1a2332" },
  { name: "Linhas", hex: "#2a3a4e" },
  { name: "Texto", hex: "#f1f5f9" },
];

const INTEGRATIONS = [
  {
    name: "trataimobiliaria.pt",
    desc: "Formulários de contacto e avaliação gratuita",
    status: "ligado",
    icon: <IconGlobe width={16} height={16} />,
  },
  {
    name: "Idealista",
    desc: "Publicação de imóveis e receção de leads",
    status: "por_configurar",
    icon: <IconMegaphone width={16} height={16} />,
  },
  {
    name: "Imovirtual",
    desc: "Sincronização de carteira",
    status: "por_configurar",
    icon: <IconMegaphone width={16} height={16} />,
  },
  {
    name: "Supercasa",
    desc: "Sincronização de carteira",
    status: "por_configurar",
    icon: <IconMegaphone width={16} height={16} />,
  },
  {
    name: "Casa Sapo",
    desc: "Sincronização de carteira",
    status: "por_configurar",
    icon: <IconMegaphone width={16} height={16} />,
  },
  {
    name: "Meta Ads / Instagram",
    desc: "Campanhas e leads sociais",
    status: "por_configurar",
    icon: <IconMegaphone width={16} height={16} />,
  },
  {
    name: "Google Ads",
    desc: "Pesquisa «quanto vale a minha casa»",
    status: "por_configurar",
    icon: <IconMegaphone width={16} height={16} />,
  },
  {
    name: "Intermediação de crédito",
    desc: "Parceiros bancários",
    status: "manual",
    icon: <IconUsers width={16} height={16} />,
  },
];

export default function SettingsPage({
  core,
  params = {},
  searchParams = {},
}: {
  core: any;
  params?: any;
  searchParams?: any;
}) {
  const rows = core.settings;
  const agency = rows.find((r) => r.key === "agency") ?? null;
  const prefs = rows.find((r) => r.key === "preferences") ?? null;
  const pipelineCfg = rows.find((r) => r.key === "pipeline") ?? null;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Definições"
        subtitle="Definições internas do CRM. Portais e anúncios exigem credenciais próprias para ativar a sincronização."
        icon={<IconGear />}
      />

      <div className="grid gap-4 xl:grid-cols-2">
        <SectionCard title="Agência" subtitle="Informação interna do CRM">
          {agency ? (
            <SettingsForm
              id={agency.id}
              value={(agency.value ?? {}) as Record<string, unknown>}
              fields={[
                { key: "name", label: "Nome" },
                { key: "ami", label: "Licença AMI" },
                { key: "email", label: "E-mail geral" },
                { key: "phone", label: "Telefone" },
                { key: "website", label: "Website" },
                { key: "address", label: "Morada", type: "textarea" },
              ]}
            />
          ) : (
            <p className="text-xs text-t4">Sem registo de agência.</p>
          )}
        </SectionCard>

        <SectionCard
          title="Preferências comerciais"
          subtitle="SLA e automatismos"
        >
          {prefs ? (
            <SettingsForm
              id={prefs.id}
              value={(prefs.value ?? {}) as Record<string, unknown>}
              fields={[
                {
                  key: "responseSlaHours",
                  label: "SLA de resposta (horas)",
                  type: "number",
                },
                {
                  key: "autoAssignLeads",
                  label: "Atribuir leads automaticamente",
                  type: "toggle",
                },
              ]}
            />
          ) : (
            <p className="text-xs text-t4">Sem preferências definidas.</p>
          )}
        </SectionCard>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <SectionCard
          className="xl:col-span-2"
          title="Etapas do pipeline"
          subtitle={
            pipelineCfg ? "Configuração guardada" : "Predefinição TRATA"
          }
        >
          <ol className="flex flex-wrap gap-2">
            {PIPELINE_ORDER.map((st, i) => (
              <li key={st} className="flex items-center gap-2">
                <span
                  className="inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-[12.5px] font-semibold"
                  style={{
                    borderColor: `${DEAL_STAGE[st].hex}55`,
                    background: `${DEAL_STAGE[st].hex}14`,
                    color: DEAL_STAGE[st].hex,
                  }}
                >
                  <span className="text-[10.5px] opacity-70">{i + 1}</span>
                  {DEAL_STAGE[st].label}
                </span>
                {i < PIPELINE_ORDER.length - 1 ? (
                  <span className="text-t5">→</span>
                ) : null}
              </li>
            ))}
          </ol>
          <p className="mt-4 text-[12px] leading-relaxed text-t3">
            Ao mover um negócio, o CRM atualiza automaticamente a probabilidade,
            o estado do lead, o estado do imóvel (quando ganho) e envia
            notificação ao consultor.
          </p>
          <Link
            href="/crm/pipeline"
            className="mt-2 inline-block text-[11.5px] font-semibold text-accent hover:underline"
          >
            Abrir pipeline →
          </Link>
        </SectionCard>

        <SectionCard
          title="Marca & tema"
          subtitle="Cores herdadas de trataimobiliaria.pt"
        >
          <div className="mb-3 flex items-center gap-2.5 rounded-xl border border-accent/25 bg-accent/[0.07] p-3">
            <span className="grid size-9 place-items-center rounded-lg bg-gradient-to-br from-[#6de01f] to-[#448a14] text-[#06210a]">
              <IconLogo width={20} height={20} />
            </span>
            <div>
              <p className="text-[13px] font-extrabold text-t1">
                TRATA Imobiliária
              </p>
              <p className="text-[11px] text-t4">
                Inter · dark navy + verde-lima
              </p>
            </div>
          </div>
          <ul className="grid grid-cols-2 gap-2">
            {SWATCHES.map((s) => (
              <li
                key={s.hex}
                className="flex items-center gap-2 rounded-lg border border-line/60 bg-white/[0.02] p-2"
              >
                <span
                  className="size-6 shrink-0 rounded-md border border-white/10"
                  style={{ background: s.hex }}
                />
                <span className="min-w-0">
                  <span className="block truncate text-[10.5px] text-t3">
                    {s.name}
                  </span>
                  <span className="block font-mono text-[10px] text-t5">
                    {s.hex}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </SectionCard>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <SectionCard
          className="xl:col-span-2"
          title="Integrações & portais"
          subtitle="Fontes de leads e de publicação"
        >
          <ul className="grid gap-2 sm:grid-cols-2">
            {INTEGRATIONS.map((i) => (
              <li
                key={i.name}
                className="flex items-start gap-2.5 rounded-xl border border-line/60 bg-white/[0.02] p-3"
              >
                <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-accent/10 text-accent">
                  {i.icon}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12.5px] font-semibold text-t1">
                    {i.name}
                  </p>
                  <p className="line-clamp-2 text-[11px] text-t4">{i.desc}</p>
                </div>
                <Badge
                  label={
                    i.status === "ligado"
                      ? "Ligado"
                      : i.status === "manual"
                        ? "Manual"
                        : "Por configurar"
                  }
                  cls={
                    i.status === "ligado"
                      ? "bg-accent/15 text-accent"
                      : "bg-white/5 text-t3"
                  }
                  size="sm"
                />
              </li>
            ))}
          </ul>
        </SectionCard>

        <SectionCard
          title="Funções comerciais"
          subtitle="O acesso é gerido em Gerir Utilizadores"
        >
          <ul className="space-y-2">
            {Object.entries(USER_ROLE).map(([k, label]) => (
              <li
                key={k}
                className="flex items-center justify-between rounded-lg border border-line/60 bg-white/[0.02] px-3 py-2"
              >
                <span className="text-[12.5px] text-t2">{label}</span>
                <span className="text-[11px] text-t4">
                  {core.users.filter((u) => u.role === k).length} utilizadores
                </span>
              </li>
            ))}
          </ul>
        </SectionCard>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <SectionCard
          className="xl:col-span-2"
          title="Dados do CRM"
          subtitle="Volumetria e manutenção"
        >
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ["Leads", core.contacts.length],
              ["Imóveis", core.properties.length],
              ["Negócios", core.deals.length],
              ["Visitas", core.visits.length],
              ["Tarefas", core.activities.length],
              ["Comunicações", core.communications.length],
              ["Documentos", core.documents.length],
              ["Campanhas", core.campaigns.length],
            ].map(([label, value]) => (
              <Card key={String(label)} className="p-3 text-center">
                <p className="text-xl font-bold text-accent">
                  {num(value as number)}
                </p>
                <p className="text-[11px] text-t4">{label}</p>
              </Card>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line/60 pt-4">
            <ExportLink
              className="btn-ghost inline-flex items-center gap-1.5 px-3 py-2 text-[13px]"
              entity="leads"
            >
              <IconDoc width={15} height={15} /> Exportar leads
            </ExportLink>
            <ExportLink
              className="btn-ghost inline-flex items-center gap-1.5 px-3 py-2 text-[13px]"
              entity="properties"
            >
              <IconDoc width={15} height={15} /> Exportar imóveis
            </ExportLink>
            <ExportLink
              className="btn-ghost inline-flex items-center gap-1.5 px-3 py-2 text-[13px]"
              entity="deals"
            >
              <IconDoc width={15} height={15} /> Exportar negócios
            </ExportLink>
            <ExportLink
              className="btn-ghost inline-flex items-center gap-1.5 px-3 py-2 text-[13px]"
              entity="visits"
            >
              <IconDoc width={15} height={15} /> Exportar visitas
            </ExportLink>
            <ExportLink
              className="btn-ghost inline-flex items-center gap-1.5 px-3 py-2 text-[13px]"
              entity="campaigns"
            >
              <IconDoc width={15} height={15} /> Exportar campanhas
            </ExportLink>
          </div>
        </SectionCard>

        <SectionCard
          title="Notificações automáticas"
          subtitle="O que dispara alertas"
        >
          <ul className="space-y-2 text-[12.5px] text-t3">
            {[
              ["Novo lead", "Formulário do website ou criação manual"],
              ["Pedido de avaliação", "Botão «Avaliação Gratuita» do site"],
              ["Visita agendada", "Cria também tarefa na agenda"],
              ["Negócio ganho/perdido", "Atualiza lead, imóvel e equipa"],
            ].map(([t, d]) => (
              <li
                key={t}
                className="rounded-lg border border-line/60 bg-white/[0.02] p-2.5"
              >
                <p className="font-semibold text-t1">{t}</p>
                <p className="text-[11px] text-t4">{d}</p>
              </li>
            ))}
          </ul>
          <Link
            href="/crm"
            className="mt-3 inline-block text-[11.5px] font-semibold text-accent hover:underline"
          >
            Ver notificações no dashboard →
          </Link>
        </SectionCard>
      </div>
    </div>
  );
}
