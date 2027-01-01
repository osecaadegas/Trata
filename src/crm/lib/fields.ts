export type FieldOption = { value: string; label: string };

export type EntityKey =
  | "contacts"
  | "properties"
  | "deals"
  | "activities"
  | "visits"
  | "communications"
  | "documents"
  | "campaigns"
  | "valuations"
  | "notifications"
  | "users"
  | "settings"
  | "projects";

export type Field = {
  name: string;
  label: string;
  type?:
    | "text"
    | "email"
    | "tel"
    | "number"
    | "date"
    | "datetime-local"
    | "select"
    | "textarea"
    | "checkbox"
    | "tags";
  options?: FieldOption[];
  required?: boolean;
  placeholder?: string;
  hint?: string;
  span?: 1 | 2 | 3;
  step?: string;
  min?: number;
  max?: number;
};

export type Opt = {
  users: FieldOption[];
  contacts: FieldOption[];
  properties: FieldOption[];
  deals: FieldOption[];
  campaigns: FieldOption[];
};

export const CONTACT_TYPES: FieldOption[] = [
  { value: "comprador", label: "Comprador" },
  { value: "vendedor", label: "Vendedor" },
  { value: "arrendatario", label: "Arrendatário" },
  { value: "senhorio", label: "Senhorio" },
  { value: "investidor", label: "Investidor" },
  { value: "parceiro", label: "Parceiro" },
];

export const LEAD_STATUSES: FieldOption[] = [
  { value: "novo", label: "Novo" },
  { value: "contactado", label: "Contactado" },
  { value: "qualificado", label: "Qualificado" },
  { value: "em_negociacao", label: "Em negociação" },
  { value: "cliente", label: "Cliente" },
  { value: "perdido", label: "Perdido" },
  { value: "inativo", label: "Inativo" },
];

export const SOURCES: FieldOption[] = [
  { value: "website", label: "Website" },
  { value: "idealista", label: "Idealista" },
  { value: "imovirtual", label: "Imovirtual" },
  { value: "supercasa", label: "Supercasa" },
  { value: "facebook", label: "Facebook" },
  { value: "instagram", label: "Instagram" },
  { value: "google", label: "Google" },
  { value: "telefone", label: "Telefone" },
  { value: "referencia", label: "Referência" },
  { value: "porta_fria", label: "Porta fria" },
  { value: "evento", label: "Evento" },
  { value: "outro", label: "Outro" },
];

export const PROPERTY_TYPES: FieldOption[] = [
  { value: "moradia", label: "Moradia" },
  { value: "apartamento", label: "Apartamento" },
  { value: "terreno", label: "Terreno" },
  { value: "quinta", label: "Quinta / Herdade" },
  { value: "loja", label: "Loja" },
  { value: "escritorio", label: "Escritório" },
  { value: "armazem", label: "Armazém" },
  { value: "predio", label: "Prédio" },
  { value: "garagem", label: "Garagem" },
  { value: "imovel_negocio", label: "Imóvel com Negócio" },
];

export const PROPERTY_STATUSES: FieldOption[] = [
  { value: "angariacao", label: "Angariação" },
  { value: "ativo", label: "Ativo" },
  { value: "exclusivo", label: "Exclusivo" },
  { value: "reservado", label: "Reservado" },
  { value: "vendido", label: "Vendido" },
  { value: "arrendado", label: "Arrendado" },
  { value: "suspenso", label: "Suspenso" },
];

export const BUSINESS_TYPES: FieldOption[] = [
  { value: "venda", label: "Venda" },
  { value: "arrendamento", label: "Arrendamento" },
  { value: "trespasse", label: "Trespasse" },
  { value: "cedencia", label: "Cedência" },
];

export const DEAL_STAGES: FieldOption[] = [
  { value: "novo", label: "Novo" },
  { value: "qualificado", label: "Qualificado" },
  { value: "visita", label: "Visita" },
  { value: "proposta", label: "Proposta" },
  { value: "cpcv", label: "CPCV" },
  { value: "escritura", label: "Escritura" },
  { value: "ganho", label: "Ganho" },
  { value: "perdido", label: "Perdido" },
];

export const ACTIVITY_TYPES: FieldOption[] = [
  { value: "tarefa", label: "Tarefa" },
  { value: "chamada", label: "Chamada" },
  { value: "email", label: "E-mail" },
  { value: "reuniao", label: "Reunião" },
  { value: "visita", label: "Visita" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "follow_up", label: "Follow-up" },
];

export const PRIORITIES: FieldOption[] = [
  { value: "baixa", label: "Baixa" },
  { value: "media", label: "Média" },
  { value: "alta", label: "Alta" },
  { value: "urgente", label: "Urgente" },
];

export const VISIT_STATUSES: FieldOption[] = [
  { value: "agendada", label: "Agendada" },
  { value: "confirmada", label: "Confirmada" },
  { value: "realizada", label: "Realizada" },
  { value: "no_show", label: "Não compareceu" },
  { value: "cancelada", label: "Cancelada" },
  { value: "reagendada", label: "Reagendada" },
];

export const CHANNELS: FieldOption[] = [
  { value: "email", label: "E-mail" },
  { value: "telefone", label: "Telefone" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "sms", label: "SMS" },
  { value: "reuniao", label: "Reunião" },
  { value: "presencial", label: "Presencial" },
  { value: "portal", label: "Portal" },
];

export const DOC_TYPES: FieldOption[] = [
  { value: "contrato_mediacao", label: "Contrato de Mediação" },
  { value: "cpcv", label: "CPCV" },
  { value: "escritura", label: "Escritura" },
  { value: "caderneta_predial", label: "Caderneta Predial" },
  { value: "certidao_permanente", label: "Certidão Permanente" },
  { value: "avaliacao", label: "Relatório de Avaliação" },
  { value: "fotografias", label: "Fotografias" },
  { value: "planta", label: "Planta" },
  { value: "identificacao", label: "Identificação" },
  { value: "comprovativo", label: "Comprovativo" },
  { value: "outro", label: "Outro" },
];

export const VALUATION_STATUSES: FieldOption[] = [
  { value: "recebido", label: "Recebido" },
  { value: "em_analise", label: "Em análise" },
  { value: "visita_marcada", label: "Visita marcada" },
  { value: "concluida", label: "Concluída" },
  { value: "enviada", label: "Enviada" },
  { value: "recusada", label: "Recusada" },
];

export const CAMPAIGN_STATUSES: FieldOption[] = [
  { value: "rascunho", label: "Rascunho" },
  { value: "ativa", label: "Ativa" },
  { value: "pausada", label: "Pausada" },
  { value: "concluida", label: "Concluída" },
  { value: "cancelada", label: "Cancelada" },
];

export const USER_ROLES: FieldOption[] = [
  { value: "admin", label: "Administrador" },
  { value: "diretor", label: "Diretor Comercial" },
  { value: "consultor", label: "Consultor" },
  { value: "marketing", label: "Marketing" },
  { value: "assistente", label: "Assistente" },
];

export const DISTRICTS: FieldOption[] = [
  "Braga",
  "Viana do Castelo",
  "Porto",
  "Coimbra",
  "Vila Real",
  "Aveiro",
  "Lisboa",
].map((d) => ({ value: d, label: d }));

/* --------------------------------------------------- definições de campos */

export const contactFields = (o: Opt): Field[] => [
  {
    name: "campaignId",
    label: "Campanha",
    type: "select",
    options: o.campaigns,
  },
  {
    name: "name",
    label: "Nome completo",
    required: true,
    placeholder: "Ex.: Miguel Antunes",
  },
  {
    name: "email",
    label: "E-mail",
    type: "email",
    placeholder: "nome@email.pt",
  },
  {
    name: "phone",
    label: "Telefone",
    type: "tel",
    placeholder: "+351 900 000 000",
  },
  {
    name: "type",
    label: "Tipo de cliente",
    type: "select",
    options: CONTACT_TYPES,
    required: true,
  },
  {
    name: "status",
    label: "Estado do lead",
    type: "select",
    options: LEAD_STATUSES,
  },
  { name: "source", label: "Origem", type: "select", options: SOURCES },
  {
    name: "score",
    label: "Pontuação (0-100)",
    type: "number",
    min: 0,
    max: 100,
    hint: "Qualificação automática do lead",
  },
  {
    name: "budgetMin",
    label: "Orçamento mín. (€)",
    type: "number",
    step: "1000",
  },
  {
    name: "budgetMax",
    label: "Orçamento máx. (€)",
    type: "number",
    step: "1000",
  },
  {
    name: "propertyType",
    label: "Tipologia pretendida",
    type: "select",
    options: PROPERTY_TYPES,
  },
  {
    name: "bedroomsNeeded",
    label: "Quartos (T)",
    type: "number",
    min: 0,
    max: 20,
  },
  {
    name: "preferredLocation",
    label: "Zona pretendida",
    placeholder: "Celorico de Basto",
  },
  {
    name: "preferredDistrict",
    label: "Distrito",
    type: "select",
    options: DISTRICTS,
  },
  {
    name: "financing",
    label: "Financiamento",
    type: "select",
    options: [
      { value: "Capitais próprios", label: "Capitais próprios" },
      { value: "Crédito habitação", label: "Crédito habitação" },
      {
        value: "Intermediação de crédito",
        label: "Intermediação de crédito (parceiro)",
      },
      { value: "A definir", label: "A definir" },
    ],
  },
  { name: "nationality", label: "Nacionalidade" },
  {
    name: "assignedTo",
    label: "Consultor responsável",
    type: "select",
    options: o.users,
  },
  {
    name: "tags",
    label: "Etiquetas",
    type: "tags",
    placeholder: "expat, investidor",
    hint: "Separadas por vírgula",
    span: 2,
  },
  { name: "notes", label: "Notas", type: "textarea", span: 3 },
];

export const propertyFields = (o: Opt): Field[] => [
  {
    name: "reference",
    label: "Referência",
    required: true,
    placeholder: "TRATA-031",
  },
  {
    name: "title",
    label: "Título do anúncio",
    required: true,
    span: 2,
    placeholder: "Moradia T4 com piscina…",
  },
  {
    name: "type",
    label: "Tipologia",
    type: "select",
    options: PROPERTY_TYPES,
    required: true,
  },
  {
    name: "business",
    label: "Negócio",
    type: "select",
    options: BUSINESS_TYPES,
  },
  {
    name: "status",
    label: "Estado",
    type: "select",
    options: PROPERTY_STATUSES,
  },
  {
    name: "price",
    label: "Preço (€)",
    type: "number",
    step: "500",
    required: true,
  },
  { name: "area", label: "Área útil (m²)", type: "number" },
  { name: "plotArea", label: "Área de terreno (m²)", type: "number" },
  { name: "bedrooms", label: "Quartos", type: "number", min: 0 },
  { name: "bathrooms", label: "Casas de banho", type: "number", min: 0 },
  { name: "yearBuilt", label: "Ano de construção", type: "number" },
  {
    name: "energyRating",
    label: "Certificado energético",
    type: "select",
    options: ["A+", "A", "B", "B-", "C", "D", "E", "F", "G", "isento"].map(
      (v) => ({ value: v, label: v }),
    ),
  },
  { name: "address", label: "Morada", span: 2 },
  { name: "parish", label: "Freguesia" },
  { name: "municipality", label: "Concelho" },
  { name: "district", label: "Distrito", type: "select", options: DISTRICTS },
  {
    name: "ownerContactId",
    label: "Proprietário (contacto)",
    type: "select",
    options: o.contacts,
  },
  {
    name: "agentId",
    label: "Consultor angariador",
    type: "select",
    options: o.users,
  },
  {
    name: "commissionPercent",
    label: "Comissão (%)",
    type: "number",
    step: "0.5",
  },
  {
    name: "features",
    label: "Características",
    type: "tags",
    span: 2,
    placeholder: "Piscina, Garagem, Jardim",
  },
  {
    name: "photos",
    label: "URLs de fotografias",
    type: "tags",
    span: 3,
    placeholder: "https://…",
  },
  { name: "exclusivity", label: "Contrato em exclusivo", type: "checkbox" },
  { name: "negotiable", label: "Preço negociável", type: "checkbox" },
  { name: "description", label: "Descrição", type: "textarea", span: 3 },
];

export const dealFields = (o: Opt): Field[] => [
  {
    name: "title",
    label: "Título do negócio",
    required: true,
    span: 2,
    placeholder: "Cliente → Imóvel",
  },
  {
    name: "stage",
    label: "Etapa",
    type: "select",
    options: DEAL_STAGES,
    required: true,
  },
  {
    name: "contactId",
    label: "Cliente / Lead",
    type: "select",
    options: o.contacts,
    required: true,
  },
  {
    name: "propertyId",
    label: "Imóvel",
    type: "select",
    options: o.properties,
  },
  { name: "agentId", label: "Consultor", type: "select", options: o.users },
  {
    name: "amount",
    label: "Valor (€)",
    type: "number",
    step: "500",
    required: true,
  },
  {
    name: "commissionPercent",
    label: "Comissão (%)",
    type: "number",
    step: "0.5",
  },
  {
    name: "probability",
    label: "Probabilidade (%)",
    type: "number",
    min: 0,
    max: 100,
  },
  { name: "expectedCloseDate", label: "Fecho previsto", type: "date" },
  {
    name: "lostReason",
    label: "Motivo de perda",
    type: "select",
    options: [
      "Preço acima do orçamento",
      "Comprou outro imóvel",
      "Crédito recusado",
      "Sem resposta do cliente",
      "Desistiu de comprar",
    ].map((v) => ({ value: v, label: v })),
  },
  { name: "notes", label: "Notas", type: "textarea", span: 3 },
];

export const activityFields = (o: Opt): Field[] => [
  { name: "title", label: "Título", required: true, span: 2 },
  {
    name: "type",
    label: "Tipo",
    type: "select",
    options: ACTIVITY_TYPES,
    required: true,
  },
  {
    name: "priority",
    label: "Prioridade",
    type: "select",
    options: PRIORITIES,
  },
  {
    name: "status",
    label: "Estado",
    type: "select",
    options: [
      { value: "pendente", label: "Pendente" },
      { value: "em_curso", label: "Em curso" },
      { value: "concluida", label: "Concluída" },
      { value: "cancelada", label: "Cancelada" },
    ],
  },
  { name: "dueAt", label: "Prazo", type: "datetime-local", required: true },
  { name: "userId", label: "Responsável", type: "select", options: o.users },
  {
    name: "contactId",
    label: "Contacto relacionado",
    type: "select",
    options: o.contacts,
  },
  {
    name: "propertyId",
    label: "Imóvel relacionado",
    type: "select",
    options: o.properties,
  },
  {
    name: "dealId",
    label: "Negócio relacionado",
    type: "select",
    options: o.deals,
  },
  { name: "description", label: "Descrição", type: "textarea", span: 3 },
];

export const visitFields = (o: Opt): Field[] => [
  {
    name: "contactId",
    label: "Cliente",
    type: "select",
    options: o.contacts,
    required: true,
  },
  {
    name: "propertyId",
    label: "Imóvel",
    type: "select",
    options: o.properties,
    required: true,
  },
  { name: "agentId", label: "Consultor", type: "select", options: o.users },
  {
    name: "scheduledAt",
    label: "Data e hora",
    type: "datetime-local",
    required: true,
  },
  {
    name: "durationMinutes",
    label: "Duração (min)",
    type: "number",
    step: "15",
  },
  { name: "status", label: "Estado", type: "select", options: VISIT_STATUSES },
  {
    name: "dealId",
    label: "Negócio associado",
    type: "select",
    options: o.deals,
  },
  { name: "meetingPoint", label: "Ponto de encontro", span: 2 },
  {
    name: "rating",
    label: "Avaliação do cliente (1-5)",
    type: "number",
    min: 1,
    max: 5,
  },
  { name: "result", label: "Resultado" },
  { name: "feedback", label: "Feedback da visita", type: "textarea", span: 3 },
];

export const communicationFields = (o: Opt): Field[] => [
  {
    name: "contactId",
    label: "Contacto",
    type: "select",
    options: o.contacts,
    required: true,
  },
  {
    name: "channel",
    label: "Canal",
    type: "select",
    options: CHANNELS,
    required: true,
  },
  {
    name: "direction",
    label: "Direção",
    type: "select",
    options: [
      { value: "saida", label: "Saída (nós → cliente)" },
      { value: "entrada", label: "Entrada (cliente → nós)" },
    ],
  },
  { name: "subject", label: "Assunto", required: true, span: 2 },
  {
    name: "propertyId",
    label: "Imóvel",
    type: "select",
    options: o.properties,
  },
  { name: "dealId", label: "Negócio", type: "select", options: o.deals },
  { name: "userId", label: "Registado por", type: "select", options: o.users },
  { name: "at", label: "Data/hora", type: "datetime-local" },
  { name: "body", label: "Mensagem", type: "textarea", span: 3 },
];

export const documentFields = (o: Opt): Field[] => [
  { name: "name", label: "Nome do documento", required: true, span: 2 },
  {
    name: "type",
    label: "Tipo",
    type: "select",
    options: DOC_TYPES,
    required: true,
  },
  {
    name: "entityType",
    label: "Associado a",
    type: "select",
    options: [
      { value: "negocio", label: "Negócio" },
      { value: "imovel", label: "Imóvel" },
      { value: "contacto", label: "Contacto" },
      { value: "avaliacao", label: "Avaliação" },
    ],
  },
  {
    name: "entityId",
    label: "Registo (negócio/imóvel/contacto)",
    type: "select",
    options: [...o.deals, ...o.properties, ...o.contacts],
    span: 2,
  },
  {
    name: "status",
    label: "Estado",
    type: "select",
    options: [
      { value: "valido", label: "Válido" },
      { value: "assinatura_pendente", label: "Assinatura pendente" },
      { value: "expirado", label: "Expirado" },
      { value: "rascunho", label: "Rascunho" },
    ],
  },
  { name: "expiresAt", label: "Expira em", type: "date" },
  { name: "url", label: "Link do ficheiro" },
  { name: "sizeKb", label: "Tamanho (KB)", type: "number" },
  {
    name: "uploadedBy",
    label: "Carregado por",
    type: "select",
    options: o.users,
  },
];

export const campaignFields = (o: Opt): Field[] => [
  { name: "name", label: "Nome da campanha", required: true, span: 2 },
  { name: "channel", label: "Canal", type: "select", options: CHANNELS },
  {
    name: "platform",
    label: "Plataforma",
    placeholder: "Idealista, Meta Ads, Google…",
  },
  {
    name: "status",
    label: "Estado",
    type: "select",
    options: CAMPAIGN_STATUSES,
  },
  { name: "budget", label: "Orçamento (€)", type: "number", step: "50" },
  { name: "spent", label: "Gasto (€)", type: "number", step: "50" },
  { name: "leadsGenerated", label: "Leads gerados", type: "number" },
  { name: "dealsGenerated", label: "Negócios gerados", type: "number" },
  {
    name: "revenue",
    label: "Receita atribuída (€)",
    type: "number",
    step: "100",
  },
  { name: "audience", label: "Alcance / audiência", type: "number" },
  { name: "startDate", label: "Início", type: "date" },
  { name: "endDate", label: "Fim", type: "date" },
  { name: "createdBy", label: "Responsável", type: "select", options: o.users },
  { name: "description", label: "Descrição", type: "textarea", span: 3 },
];

export const valuationFields = (o: Opt): Field[] => [
  { name: "contactId", label: "Cliente", type: "select", options: o.contacts },
  {
    name: "propertyId",
    label: "Imóvel (se já angariado)",
    type: "select",
    options: o.properties,
  },
  { name: "agentId", label: "Consultor", type: "select", options: o.users },
  {
    name: "requestAddress",
    label: "Morada do imóvel a avaliar",
    required: true,
    span: 2,
  },
  {
    name: "requestType",
    label: "Tipologia",
    type: "select",
    options: PROPERTY_TYPES,
  },
  { name: "requestArea", label: "Área (m²)", type: "number" },
  { name: "requestBedrooms", label: "Quartos", type: "number" },
  {
    name: "status",
    label: "Estado",
    type: "select",
    options: VALUATION_STATUSES,
  },
  {
    name: "valueMin",
    label: "Valor estimado mín. (€)",
    type: "number",
    step: "1000",
  },
  {
    name: "valueMax",
    label: "Valor estimado máx. (€)",
    type: "number",
    step: "1000",
  },
  { name: "responseHours", label: "Horas de resposta", type: "number" },
  {
    name: "requestMessage",
    label: "Mensagem do pedido",
    type: "textarea",
    span: 2,
  },
  {
    name: "reportNotes",
    label: "Notas do relatório",
    type: "textarea",
    span: 3,
  },
];

export const userFields = (): Field[] => [
  { name: "name", label: "Nome", required: true },
  { name: "email", label: "E-mail", type: "email", required: true },
  { name: "phone", label: "Telefone", type: "tel" },
  {
    name: "role",
    label: "Função comercial",
    hint: "O acesso ao website é gerido em Gerir Utilizadores.",
    type: "select",
    options: USER_ROLES,
  },
  { name: "languages", label: "Idiomas", placeholder: "Português, English" },
  {
    name: "commissionRate",
    label: "Split de comissão (%)",
    type: "number",
    step: "1",
  },
  {
    name: "monthlyTarget",
    label: "Objetivo mensal (€)",
    type: "number",
    step: "10000",
  },
  { name: "avatarColor", label: "Cor do avatar", placeholder: "#7cfa27" },
  { name: "active", label: "Colaborador ativo", type: "checkbox" },
];

export const noteFields = (o: Opt): Field[] => [
  {
    name: "contactId",
    label: "Contacto",
    type: "select",
    options: o.contacts,
    required: true,
  },
  { name: "subject", label: "Título da nota", required: true, span: 2 },
  { name: "channel", label: "Canal", type: "select", options: CHANNELS },
  { name: "body", label: "Nota", type: "textarea", span: 3 },
];

export const PROJECT_STATUSES: FieldOption[] = [
  { value: "planeado", label: "Planeado" },
  { value: "em_curso", label: "Em curso" },
  { value: "pausado", label: "Pausado" },
  { value: "concluido", label: "Concluído" },
];
