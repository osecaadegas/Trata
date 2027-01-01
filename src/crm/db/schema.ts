// Data models adapted from the supplied CRM for Supabase.
import type { WebLeadQualification } from '../lib/web-lead-types';
export type User = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: "admin" | "diretor" | "consultor" | "marketing" | "assistente";
  languages: string | null;
  avatarColor: string;
  commissionRate: string;
  monthlyTarget: string;
  amiLicense: string | null;
  active: boolean;
  createdAt: Date;
};
export type Contact = {
  qualification?: WebLeadQualification;
  primaryPropertyId?: string | null;
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  nationality: string | null;
  type:
    | "comprador"
    | "vendedor"
    | "arrendatario"
    | "senhorio"
    | "investidor"
    | "parceiro";
  status:
    | "novo"
    | "contactado"
    | "qualificado"
    | "em_negociacao"
    | "cliente"
    | "perdido"
    | "inativo";
  source:
    | "website"
    | "idealista"
    | "imovirtual"
    | "supercasa"
    | "facebook"
    | "instagram"
    | "google"
    | "telefone"
    | "referencia"
    | "porta_fria"
    | "evento"
    | "outro";
  score: number;
  budgetMin: string | null;
  budgetMax: string | null;
  propertyType:
    | "moradia"
    | "apartamento"
    | "terreno"
    | "quinta"
    | "loja"
    | "escritorio"
    | "armazem"
    | "predio"
    | "garagem"
    | "imovel_negocio"
    | null;
  preferredLocation: string | null;
  preferredDistrict: string | null;
  bedroomsNeeded: number | null;
  financing: string | null;
  notes: string | null;
  tags: string[];
  assignedTo: string | null;
  campaignId: string | null;
  gdprConsent: boolean;
  lastContactAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
};
export type Property = {
  id: string;
  reference: string;
  title: string;
  type:
    | "moradia"
    | "apartamento"
    | "terreno"
    | "quinta"
    | "loja"
    | "escritorio"
    | "armazem"
    | "predio"
    | "garagem"
    | "imovel_negocio";
  business: "venda" | "arrendamento" | "trespasse" | "cedencia";
  status:
    | "angariacao"
    | "ativo"
    | "reservado"
    | "vendido"
    | "arrendado"
    | "suspenso"
    | "exclusivo";
  price: string;
  negotiable: boolean;
  area: number | null;
  plotArea: number | null;
  bedrooms: number | null;
  bathrooms: number | null;
  yearBuilt: number | null;
  energyRating: string | null;
  address: string | null;
  parish: string | null;
  municipality: string | null;
  district: string | null;
  description: string | null;
  features: string[];
  photos: string[];
  ownerContactId: string | null;
  agentId: string | null;
  exclusivity: boolean;
  commissionPercent: string;
  views: number;
  listedAt: Date;
  createdAt: Date;
  updatedAt: Date;
};
export type Deal = {
  id: string;
  title: string;
  contactId: string | null;
  propertyId: string | null;
  agentId: string | null;
  stage:
    | "novo"
    | "qualificado"
    | "visita"
    | "proposta"
    | "cpcv"
    | "escritura"
    | "ganho"
    | "perdido";
  amount: string;
  commissionPercent: string;
  probability: number;
  expectedCloseDate: string | null;
  closedAt: Date | null;
  lostReason: string | null;
  notes: string | null;
  position: number;
  createdAt: Date;
  updatedAt: Date;
};
export type Activity = {
  id: string;
  type:
    | "tarefa"
    | "chamada"
    | "email"
    | "reuniao"
    | "visita"
    | "whatsapp"
    | "follow_up";
  title: string;
  description: string | null;
  status: "pendente" | "em_curso" | "concluida" | "cancelada";
  priority: "baixa" | "media" | "alta" | "urgente";
  dueAt: Date | null;
  completedAt: Date | null;
  contactId: string | null;
  propertyId: string | null;
  dealId: string | null;
  userId: string | null;
  createdAt: Date;
};
export type Visit = {
  id: string;
  propertyId: string | null;
  contactId: string | null;
  dealId: string | null;
  agentId: string | null;
  scheduledAt: Date;
  durationMinutes: number;
  status:
    | "agendada"
    | "confirmada"
    | "realizada"
    | "no_show"
    | "cancelada"
    | "reagendada";
  meetingPoint: string | null;
  feedback: string | null;
  rating: number | null;
  result: string | null;
  createdAt: Date;
};
export type Communication = {
  id: string;
  contactId: string | null;
  dealId: string | null;
  propertyId: string | null;
  userId: string | null;
  channel:
    | "email"
    | "telefone"
    | "whatsapp"
    | "sms"
    | "reuniao"
    | "presencial"
    | "portal";
  direction: "entrada" | "saida";
  subject: string;
  body: string | null;
  at: Date;
  campaignId: string | null;
};
export type DocumentRow = {
  id: string;
  name: string;
  type:
    | "contrato_mediacao"
    | "cpcv"
    | "escritura"
    | "caderneta_predial"
    | "certidao_permanente"
    | "avaliacao"
    | "fotografias"
    | "planta"
    | "identificacao"
    | "comprovativo"
    | "outro";
  entityType: string;
  entityId: string | null;
  url: string | null;
  sizeKb: number | null;
  status: string;
  expiresAt: string | null;
  uploadedBy: string | null;
  createdAt: Date;
};
export type Campaign = {
  id: string;
  name: string;
  channel:
    | "email"
    | "telefone"
    | "whatsapp"
    | "sms"
    | "reuniao"
    | "presencial"
    | "portal";
  platform: string | null;
  status: "rascunho" | "ativa" | "pausada" | "concluida" | "cancelada";
  description: string | null;
  budget: string;
  spent: string;
  leadsGenerated: number;
  dealsGenerated: number;
  revenue: string;
  startDate: string | null;
  endDate: string | null;
  audience: number;
  createdBy: string | null;
  createdAt: Date;
};
export type Valuation = {
  id: string;
  contactId: string | null;
  propertyId: string | null;
  agentId: string | null;
  requestAddress: string;
  requestType:
    | "moradia"
    | "apartamento"
    | "terreno"
    | "quinta"
    | "loja"
    | "escritorio"
    | "armazem"
    | "predio"
    | "garagem"
    | "imovel_negocio";
  requestArea: number | null;
  requestBedrooms: number | null;
  requestMessage: string | null;
  status:
    | "recebido"
    | "em_analise"
    | "visita_marcada"
    | "concluida"
    | "enviada"
    | "recusada";
  valueMin: string | null;
  valueMax: string | null;
  reportNotes: string | null;
  responseHours: number | null;
  requestedAt: Date;
  completedAt: Date | null;
};
export type Notification = {
  id: string;
  userId: string | null;
  type:
    | "lead"
    | "visita"
    | "negocio"
    | "tarefa"
    | "documento"
    | "sistema"
    | "avaliacao";
  title: string;
  message: string | null;
  link: string | null;
  read: boolean;
  createdAt: Date;
};
export type Project = {
  id: string;
  name: string;
  status: "planeado" | "em_curso" | "pausado" | "concluido";
  propertyId: string | null;
  clientName: string | null;
  address: string | null;
  latitude: string | null;
  longitude: string | null;
  radiusM: number;
  startDate: string | null;
  endDate: string | null;
  budget: string | null;
  description: string | null;
  createdAt: Date;
  updatedAt: Date;
};
export type Setting = {
  id: string;
  key: string;
  value: Record<string, unknown> | null;
  updatedAt: Date;
};
export type UserRole =
  | "admin"
  | "diretor"
  | "consultor"
  | "marketing"
  | "assistente";
export type ContactType =
  | "comprador"
  | "vendedor"
  | "arrendatario"
  | "senhorio"
  | "investidor"
  | "parceiro";
export type LeadStatus =
  | "novo"
  | "contactado"
  | "qualificado"
  | "em_negociacao"
  | "cliente"
  | "perdido"
  | "inativo";
export type LeadSource =
  | "website"
  | "idealista"
  | "imovirtual"
  | "supercasa"
  | "facebook"
  | "instagram"
  | "google"
  | "telefone"
  | "referencia"
  | "porta_fria"
  | "evento"
  | "outro";
export type PropertyType =
  | "moradia"
  | "apartamento"
  | "terreno"
  | "quinta"
  | "loja"
  | "escritorio"
  | "armazem"
  | "predio"
  | "garagem"
  | "imovel_negocio";
export type BusinessType = "venda" | "arrendamento" | "trespasse" | "cedencia";
export type PropertyStatus =
  | "angariacao"
  | "ativo"
  | "reservado"
  | "vendido"
  | "arrendado"
  | "suspenso"
  | "exclusivo";
export type DealStage =
  | "novo"
  | "qualificado"
  | "visita"
  | "proposta"
  | "cpcv"
  | "escritura"
  | "ganho"
  | "perdido";
export type ActivityType =
  | "tarefa"
  | "chamada"
  | "email"
  | "reuniao"
  | "visita"
  | "whatsapp"
  | "follow_up";
export type ActivityStatus =
  | "pendente"
  | "em_curso"
  | "concluida"
  | "cancelada";
export type Priority = "baixa" | "media" | "alta" | "urgente";
export type VisitStatus =
  | "agendada"
  | "confirmada"
  | "realizada"
  | "no_show"
  | "cancelada"
  | "reagendada";
export type Channel =
  | "email"
  | "telefone"
  | "whatsapp"
  | "sms"
  | "reuniao"
  | "presencial"
  | "portal";
export type Direction = "entrada" | "saida";
export type DocumentType =
  | "contrato_mediacao"
  | "cpcv"
  | "escritura"
  | "caderneta_predial"
  | "certidao_permanente"
  | "avaliacao"
  | "fotografias"
  | "planta"
  | "identificacao"
  | "comprovativo"
  | "outro";
export type CampaignStatus =
  | "rascunho"
  | "ativa"
  | "pausada"
  | "concluida"
  | "cancelada";
export type ValuationStatus =
  | "recebido"
  | "em_analise"
  | "visita_marcada"
  | "concluida"
  | "enviada"
  | "recusada";
export type NotificationType =
  | "lead"
  | "visita"
  | "negocio"
  | "tarefa"
  | "documento"
  | "sistema"
  | "avaliacao";
