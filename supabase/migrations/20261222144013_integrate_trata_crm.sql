-- CRM Trata: adapted from the supplied model; no demo data and no destructive resets.
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated, service_role;

create table public.crm_users (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  email text not null unique,
  phone text,
  role text default 'consultor' not null check (role in ('admin','diretor','consultor','marketing','assistente')),
  languages text,
  avatar_color text default '#7cfa27' not null,
  commission_rate numeric default '50' not null,
  monthly_target numeric default '0' not null,
  ami_license text,
  active boolean default true not null,
  created_at timestamptz default now() not null
);

create table public.crm_contacts (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  email text,
  phone text,
  nationality text,
  type text default 'comprador' not null check (type in ('comprador','vendedor','arrendatario','senhorio','investidor','parceiro')),
  status text default 'novo' not null check (status in ('novo','contactado','qualificado','em_negociacao','cliente','perdido','inativo')),
  source text default 'website' not null check (source in ('website','idealista','imovirtual','supercasa','facebook','instagram','google','telefone','referencia','porta_fria','evento','outro')),
  score integer default 0 not null,
  budget_min numeric,
  budget_max numeric,
  property_type text check (property_type in ('moradia','apartamento','terreno','quinta','loja','escritorio','armazem','predio','garagem','imovel_negocio')),
  preferred_location text,
  preferred_district text,
  bedrooms_needed integer,
  financing text,
  notes text,
  tags jsonb default '[]'::jsonb not null,
  assigned_to uuid,
  campaign_id uuid,
  gdpr_consent boolean default false not null,
  last_contact_at timestamptz,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

create table public.crm_properties (
  id uuid default gen_random_uuid() primary key,
  reference text not null unique,
  title text not null,
  type text default 'moradia' not null check (type in ('moradia','apartamento','terreno','quinta','loja','escritorio','armazem','predio','garagem','imovel_negocio')),
  business text default 'venda' not null check (business in ('venda','arrendamento','trespasse','cedencia')),
  status text default 'ativo' not null check (status in ('angariacao','ativo','reservado','vendido','arrendado','suspenso','exclusivo')),
  price numeric default '0' not null,
  negotiable boolean default true not null,
  area integer,
  plot_area integer,
  bedrooms integer,
  bathrooms integer,
  year_built integer,
  energy_rating text,
  address text,
  parish text,
  municipality text,
  district text,
  description text,
  features jsonb default '[]'::jsonb not null,
  photos jsonb default '[]'::jsonb not null,
  owner_contact_id uuid,
  agent_id uuid,
  exclusivity boolean default false not null,
  commission_percent numeric default '5' not null,
  views integer default 0 not null,
  listed_at timestamptz default now() not null,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

create table public.crm_deals (
  id uuid default gen_random_uuid() primary key,
  title text not null,
  contact_id uuid,
  property_id uuid,
  agent_id uuid,
  stage text default 'novo' not null check (stage in ('novo','qualificado','visita','proposta','cpcv','escritura','ganho','perdido')),
  amount numeric default '0' not null,
  commission_percent numeric default '5' not null,
  probability integer default 20 not null,
  expected_close_date date,
  closed_at timestamptz,
  lost_reason text,
  notes text,
  position integer default 0 not null,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

create table public.crm_activities (
  id uuid default gen_random_uuid() primary key,
  type text default 'tarefa' not null check (type in ('tarefa','chamada','email','reuniao','visita','whatsapp','follow_up')),
  title text not null,
  description text,
  status text default 'pendente' not null check (status in ('pendente','em_curso','concluida','cancelada')),
  priority text default 'media' not null check (priority in ('baixa','media','alta','urgente')),
  due_at timestamptz,
  completed_at timestamptz,
  contact_id uuid,
  property_id uuid,
  deal_id uuid,
  user_id uuid,
  created_at timestamptz default now() not null
);

create table public.crm_visits (
  id uuid default gen_random_uuid() primary key,
  property_id uuid,
  contact_id uuid,
  deal_id uuid,
  agent_id uuid,
  scheduled_at timestamptz not null,
  duration_minutes integer default 45 not null,
  status text default 'agendada' not null check (status in ('agendada','confirmada','realizada','no_show','cancelada','reagendada')),
  meeting_point text,
  feedback text,
  rating integer,
  result text,
  created_at timestamptz default now() not null
);

create table public.crm_communications (
  id uuid default gen_random_uuid() primary key,
  contact_id uuid,
  deal_id uuid,
  property_id uuid,
  user_id uuid,
  channel text default 'email' not null check (channel in ('email','telefone','whatsapp','sms','reuniao','presencial','portal')),
  direction text default 'saida' not null check (direction in ('entrada','saida')),
  subject text not null,
  body text,
  at timestamptz default now() not null,
  campaign_id uuid
);

create table public.crm_documents (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  type text default 'outro' not null check (type in ('contrato_mediacao','cpcv','escritura','caderneta_predial','certidao_permanente','avaliacao','fotografias','planta','identificacao','comprovativo','outro')),
  entity_type text default 'negocio' not null,
  entity_id uuid,
  url text,
  size_kb integer,
  status text default 'valido' not null,
  expires_at date,
  uploaded_by uuid,
  created_at timestamptz default now() not null
);

create table public.crm_campaigns (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  channel text default 'email' not null check (channel in ('email','telefone','whatsapp','sms','reuniao','presencial','portal')),
  platform text,
  status text default 'rascunho' not null check (status in ('rascunho','ativa','pausada','concluida','cancelada')),
  description text,
  budget numeric default '0' not null,
  spent numeric default '0' not null,
  leads_generated integer default 0 not null,
  deals_generated integer default 0 not null,
  revenue numeric default '0' not null,
  start_date date,
  end_date date,
  audience integer default 0 not null,
  created_by uuid,
  created_at timestamptz default now() not null
);

create table public.crm_valuations (
  id uuid default gen_random_uuid() primary key,
  contact_id uuid,
  property_id uuid,
  agent_id uuid,
  request_address text not null,
  request_type text default 'moradia' not null check (request_type in ('moradia','apartamento','terreno','quinta','loja','escritorio','armazem','predio','garagem','imovel_negocio')),
  request_area integer,
  request_bedrooms integer,
  request_message text,
  status text default 'recebido' not null check (status in ('recebido','em_analise','visita_marcada','concluida','enviada','recusada')),
  value_min numeric,
  value_max numeric,
  report_notes text,
  response_hours integer,
  requested_at timestamptz default now() not null,
  completed_at timestamptz
);

create table public.crm_notifications (
  id uuid default gen_random_uuid() primary key,
  user_id uuid,
  type text default 'sistema' not null check (type in ('lead','visita','negocio','tarefa','documento','sistema','avaliacao')),
  title text not null,
  message text,
  link text,
  read boolean default false not null,
  created_at timestamptz default now() not null
);

create table public.crm_settings (
  id uuid default gen_random_uuid() primary key,
  key text not null unique,
  value jsonb,
  updated_at timestamptz default now() not null
);
alter table public.crm_contacts add constraint crm_contacts_assigned_to_fkey foreign key (assigned_to) references public.crm_users(id) on delete set null;
create index crm_contacts_assigned_to_idx on public.crm_contacts(assigned_to);
alter table public.crm_properties add constraint crm_properties_owner_contact_id_fkey foreign key (owner_contact_id) references public.crm_contacts(id) on delete set null;
create index crm_properties_owner_contact_id_idx on public.crm_properties(owner_contact_id);
alter table public.crm_properties add constraint crm_properties_agent_id_fkey foreign key (agent_id) references public.crm_users(id) on delete set null;
create index crm_properties_agent_id_idx on public.crm_properties(agent_id);
alter table public.crm_deals add constraint crm_deals_contact_id_fkey foreign key (contact_id) references public.crm_contacts(id) on delete cascade;
create index crm_deals_contact_id_idx on public.crm_deals(contact_id);
alter table public.crm_deals add constraint crm_deals_property_id_fkey foreign key (property_id) references public.crm_properties(id) on delete set null;
create index crm_deals_property_id_idx on public.crm_deals(property_id);
alter table public.crm_deals add constraint crm_deals_agent_id_fkey foreign key (agent_id) references public.crm_users(id) on delete set null;
create index crm_deals_agent_id_idx on public.crm_deals(agent_id);
alter table public.crm_activities add constraint crm_activities_contact_id_fkey foreign key (contact_id) references public.crm_contacts(id) on delete cascade;
create index crm_activities_contact_id_idx on public.crm_activities(contact_id);
alter table public.crm_activities add constraint crm_activities_property_id_fkey foreign key (property_id) references public.crm_properties(id) on delete set null;
create index crm_activities_property_id_idx on public.crm_activities(property_id);
alter table public.crm_activities add constraint crm_activities_deal_id_fkey foreign key (deal_id) references public.crm_deals(id) on delete cascade;
create index crm_activities_deal_id_idx on public.crm_activities(deal_id);
alter table public.crm_activities add constraint crm_activities_user_id_fkey foreign key (user_id) references public.crm_users(id) on delete set null;
create index crm_activities_user_id_idx on public.crm_activities(user_id);
alter table public.crm_visits add constraint crm_visits_property_id_fkey foreign key (property_id) references public.crm_properties(id) on delete cascade;
create index crm_visits_property_id_idx on public.crm_visits(property_id);
alter table public.crm_visits add constraint crm_visits_contact_id_fkey foreign key (contact_id) references public.crm_contacts(id) on delete cascade;
create index crm_visits_contact_id_idx on public.crm_visits(contact_id);
alter table public.crm_visits add constraint crm_visits_deal_id_fkey foreign key (deal_id) references public.crm_deals(id) on delete set null;
create index crm_visits_deal_id_idx on public.crm_visits(deal_id);
alter table public.crm_visits add constraint crm_visits_agent_id_fkey foreign key (agent_id) references public.crm_users(id) on delete set null;
create index crm_visits_agent_id_idx on public.crm_visits(agent_id);
alter table public.crm_communications add constraint crm_communications_contact_id_fkey foreign key (contact_id) references public.crm_contacts(id) on delete cascade;
create index crm_communications_contact_id_idx on public.crm_communications(contact_id);
alter table public.crm_communications add constraint crm_communications_deal_id_fkey foreign key (deal_id) references public.crm_deals(id) on delete set null;
create index crm_communications_deal_id_idx on public.crm_communications(deal_id);
alter table public.crm_communications add constraint crm_communications_property_id_fkey foreign key (property_id) references public.crm_properties(id) on delete set null;
create index crm_communications_property_id_idx on public.crm_communications(property_id);
alter table public.crm_communications add constraint crm_communications_user_id_fkey foreign key (user_id) references public.crm_users(id) on delete set null;
create index crm_communications_user_id_idx on public.crm_communications(user_id);
alter table public.crm_documents add constraint crm_documents_uploaded_by_fkey foreign key (uploaded_by) references public.crm_users(id) on delete set null;
create index crm_documents_uploaded_by_idx on public.crm_documents(uploaded_by);
alter table public.crm_campaigns add constraint crm_campaigns_created_by_fkey foreign key (created_by) references public.crm_users(id) on delete set null;
create index crm_campaigns_created_by_idx on public.crm_campaigns(created_by);
alter table public.crm_valuations add constraint crm_valuations_contact_id_fkey foreign key (contact_id) references public.crm_contacts(id) on delete set null;
create index crm_valuations_contact_id_idx on public.crm_valuations(contact_id);
alter table public.crm_valuations add constraint crm_valuations_property_id_fkey foreign key (property_id) references public.crm_properties(id) on delete set null;
create index crm_valuations_property_id_idx on public.crm_valuations(property_id);
alter table public.crm_valuations add constraint crm_valuations_agent_id_fkey foreign key (agent_id) references public.crm_users(id) on delete set null;
create index crm_valuations_agent_id_idx on public.crm_valuations(agent_id);
alter table public.crm_notifications add constraint crm_notifications_user_id_fkey foreign key (user_id) references public.crm_users(id) on delete cascade;
create index crm_notifications_user_id_idx on public.crm_notifications(user_id);
create index crm_contacts_status_idx on public.crm_contacts(status);
create index crm_deals_stage_idx on public.crm_deals(stage);
create index crm_activities_due_at_idx on public.crm_activities(due_at);
create index crm_visits_scheduled_at_idx on public.crm_visits(scheduled_at);
create index crm_properties_status_idx on public.crm_properties(status);
create index crm_notifications_read_idx on public.crm_notifications(read);
create index crm_documents_entity_id_idx on public.crm_documents(entity_id);
create unique index crm_contacts_email_unique on public.crm_contacts(lower(email)) where email is not null and email <> '';
create index crm_properties_district_idx on public.crm_properties(district);

-- Authorization is derived from the protected website role, never user metadata or CRM profile fields.
create function private.crm_is_admin() returns boolean language sql stable security definer set search_path='' as $$
 select (select auth.uid()) is not null and exists(select 1 from public.users where id=(select auth.uid()) and role in ('admin','configurador','configurator'));
$$;
create function private.crm_has_access() returns boolean language sql stable security definer set search_path='' as $$
 select (select auth.uid()) is not null and exists(select 1 from public.users where id=(select auth.uid()) and role in ('admin','configurador','configurator','seller','vendedor'));
$$;
revoke all on function private.crm_is_admin(),private.crm_has_access() from public,anon;
grant execute on function private.crm_is_admin(),private.crm_has_access() to authenticated,service_role;
create function public.crm_access() returns jsonb language sql stable security invoker set search_path='' as $$
 select jsonb_build_object('allowed',private.crm_has_access(),'admin',private.crm_is_admin());
$$;
revoke all on function public.crm_access() from public,anon;
grant execute on function public.crm_access() to authenticated,service_role;
-- Existing self-service profile updates must not let a customer grant themselves staff access.
create function private.crm_guard_website_role() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if (select auth.role()) = 'authenticated' and not private.crm_is_admin() then
  if tg_op='INSERT' and new.role <> 'user' then raise exception 'Apenas administradores podem atribuir funções.' using errcode='42501'; end if;
  if tg_op='UPDATE' and new.role is distinct from old.role then raise exception 'Apenas administradores podem alterar funções.' using errcode='42501'; end if;
 end if;
 return new;
end; $$;
revoke all on function private.crm_guard_website_role() from public,anon,authenticated;
create trigger crm_guard_website_role before insert or update on public.users for each row execute function private.crm_guard_website_role();
alter table public.crm_users enable row level security;
revoke all on public.crm_users from anon, authenticated;
grant select,insert,update,delete on public.crm_users to authenticated;
grant all on public.crm_users to service_role;
create policy crm_staff_select on public.crm_users for select to authenticated using ((select private.crm_has_access()));
create policy crm_staff_insert on public.crm_users for insert to authenticated with check ((select private.crm_is_admin()));
create policy crm_staff_update on public.crm_users for update to authenticated using ((select private.crm_is_admin())) with check ((select private.crm_is_admin()));
create policy crm_staff_delete on public.crm_users for delete to authenticated using ((select private.crm_is_admin()));
alter table public.crm_contacts enable row level security;
revoke all on public.crm_contacts from anon, authenticated;
grant select,insert,update,delete on public.crm_contacts to authenticated;
grant all on public.crm_contacts to service_role;
create policy crm_staff_select on public.crm_contacts for select to authenticated using ((select private.crm_has_access()));
create policy crm_staff_insert on public.crm_contacts for insert to authenticated with check ((select private.crm_has_access()));
create policy crm_staff_update on public.crm_contacts for update to authenticated using ((select private.crm_has_access())) with check ((select private.crm_has_access()));
create policy crm_staff_delete on public.crm_contacts for delete to authenticated using ((select private.crm_has_access()));
alter table public.crm_properties enable row level security;
revoke all on public.crm_properties from anon, authenticated;
grant select,insert,update,delete on public.crm_properties to authenticated;
grant all on public.crm_properties to service_role;
create policy crm_staff_select on public.crm_properties for select to authenticated using ((select private.crm_has_access()));
create policy crm_staff_insert on public.crm_properties for insert to authenticated with check ((select private.crm_has_access()));
create policy crm_staff_update on public.crm_properties for update to authenticated using ((select private.crm_has_access())) with check ((select private.crm_has_access()));
create policy crm_staff_delete on public.crm_properties for delete to authenticated using ((select private.crm_has_access()));
alter table public.crm_deals enable row level security;
revoke all on public.crm_deals from anon, authenticated;
grant select,insert,update,delete on public.crm_deals to authenticated;
grant all on public.crm_deals to service_role;
create policy crm_staff_select on public.crm_deals for select to authenticated using ((select private.crm_has_access()));
create policy crm_staff_insert on public.crm_deals for insert to authenticated with check ((select private.crm_has_access()));
create policy crm_staff_update on public.crm_deals for update to authenticated using ((select private.crm_has_access())) with check ((select private.crm_has_access()));
create policy crm_staff_delete on public.crm_deals for delete to authenticated using ((select private.crm_has_access()));
alter table public.crm_activities enable row level security;
revoke all on public.crm_activities from anon, authenticated;
grant select,insert,update,delete on public.crm_activities to authenticated;
grant all on public.crm_activities to service_role;
create policy crm_staff_select on public.crm_activities for select to authenticated using ((select private.crm_has_access()));
create policy crm_staff_insert on public.crm_activities for insert to authenticated with check ((select private.crm_has_access()));
create policy crm_staff_update on public.crm_activities for update to authenticated using ((select private.crm_has_access())) with check ((select private.crm_has_access()));
create policy crm_staff_delete on public.crm_activities for delete to authenticated using ((select private.crm_has_access()));
alter table public.crm_visits enable row level security;
revoke all on public.crm_visits from anon, authenticated;
grant select,insert,update,delete on public.crm_visits to authenticated;
grant all on public.crm_visits to service_role;
create policy crm_staff_select on public.crm_visits for select to authenticated using ((select private.crm_has_access()));
create policy crm_staff_insert on public.crm_visits for insert to authenticated with check ((select private.crm_has_access()));
create policy crm_staff_update on public.crm_visits for update to authenticated using ((select private.crm_has_access())) with check ((select private.crm_has_access()));
create policy crm_staff_delete on public.crm_visits for delete to authenticated using ((select private.crm_has_access()));
alter table public.crm_communications enable row level security;
revoke all on public.crm_communications from anon, authenticated;
grant select,insert,update,delete on public.crm_communications to authenticated;
grant all on public.crm_communications to service_role;
create policy crm_staff_select on public.crm_communications for select to authenticated using ((select private.crm_has_access()));
create policy crm_staff_insert on public.crm_communications for insert to authenticated with check ((select private.crm_has_access()));
create policy crm_staff_update on public.crm_communications for update to authenticated using ((select private.crm_has_access())) with check ((select private.crm_has_access()));
create policy crm_staff_delete on public.crm_communications for delete to authenticated using ((select private.crm_has_access()));
alter table public.crm_documents enable row level security;
revoke all on public.crm_documents from anon, authenticated;
grant select,insert,update,delete on public.crm_documents to authenticated;
grant all on public.crm_documents to service_role;
create policy crm_staff_select on public.crm_documents for select to authenticated using ((select private.crm_has_access()));
create policy crm_staff_insert on public.crm_documents for insert to authenticated with check ((select private.crm_has_access()));
create policy crm_staff_update on public.crm_documents for update to authenticated using ((select private.crm_has_access())) with check ((select private.crm_has_access()));
create policy crm_staff_delete on public.crm_documents for delete to authenticated using ((select private.crm_has_access()));
alter table public.crm_campaigns enable row level security;
revoke all on public.crm_campaigns from anon, authenticated;
grant select,insert,update,delete on public.crm_campaigns to authenticated;
grant all on public.crm_campaigns to service_role;
create policy crm_staff_select on public.crm_campaigns for select to authenticated using ((select private.crm_has_access()));
create policy crm_staff_insert on public.crm_campaigns for insert to authenticated with check ((select private.crm_has_access()));
create policy crm_staff_update on public.crm_campaigns for update to authenticated using ((select private.crm_has_access())) with check ((select private.crm_has_access()));
create policy crm_staff_delete on public.crm_campaigns for delete to authenticated using ((select private.crm_has_access()));
alter table public.crm_valuations enable row level security;
revoke all on public.crm_valuations from anon, authenticated;
grant select,insert,update,delete on public.crm_valuations to authenticated;
grant all on public.crm_valuations to service_role;
create policy crm_staff_select on public.crm_valuations for select to authenticated using ((select private.crm_has_access()));
create policy crm_staff_insert on public.crm_valuations for insert to authenticated with check ((select private.crm_has_access()));
create policy crm_staff_update on public.crm_valuations for update to authenticated using ((select private.crm_has_access())) with check ((select private.crm_has_access()));
create policy crm_staff_delete on public.crm_valuations for delete to authenticated using ((select private.crm_has_access()));
alter table public.crm_notifications enable row level security;
revoke all on public.crm_notifications from anon, authenticated;
grant select,insert,update,delete on public.crm_notifications to authenticated;
grant all on public.crm_notifications to service_role;
create policy crm_staff_select on public.crm_notifications for select to authenticated using ((select private.crm_has_access()));
create policy crm_staff_insert on public.crm_notifications for insert to authenticated with check ((select private.crm_has_access()));
create policy crm_staff_update on public.crm_notifications for update to authenticated using ((select private.crm_has_access())) with check ((select private.crm_has_access()));
create policy crm_staff_delete on public.crm_notifications for delete to authenticated using ((select private.crm_has_access()));
alter table public.crm_settings enable row level security;
revoke all on public.crm_settings from anon, authenticated;
grant select,insert,update,delete on public.crm_settings to authenticated;
grant all on public.crm_settings to service_role;
create policy crm_staff_select on public.crm_settings for select to authenticated using ((select private.crm_has_access()));
create policy crm_staff_insert on public.crm_settings for insert to authenticated with check ((select private.crm_is_admin()));
create policy crm_staff_update on public.crm_settings for update to authenticated using ((select private.crm_is_admin())) with check ((select private.crm_is_admin()));
create policy crm_staff_delete on public.crm_settings for delete to authenticated using ((select private.crm_is_admin()));

-- Validate associations and ranges at the database boundary.
alter table public.crm_contacts add constraint crm_contacts_score_range check(score between 0 and 100), add constraint crm_contacts_budget_range check((budget_min is null or budget_min>=0) and (budget_max is null or budget_max>=0) and (budget_min is null or budget_max is null or budget_min<=budget_max));
alter table public.crm_deals add constraint crm_deals_probability_range check(probability between 0 and 100),add constraint crm_deals_amount_positive check(amount>=0 and commission_percent between 0 and 100);
alter table public.crm_properties add constraint crm_properties_price_positive check(price>=0 and commission_percent between 0 and 100);
alter table public.crm_visits add constraint crm_visits_duration_positive check(duration_minutes>0 and (rating is null or rating between 1 and 5));
alter table public.crm_valuations add constraint crm_valuations_value_range check(value_min is null or value_max is null or value_min<=value_max);
alter table public.crm_users add constraint crm_users_commission_range check(commission_rate between 0 and 100 and monthly_target>=0);
alter table public.crm_documents add constraint crm_documents_safe_url check(url is null or url ~ '^https://');
alter table public.crm_campaigns add constraint crm_campaigns_budget_positive check(budget>=0 and spent>=0 and revenue>=0);
alter table public.crm_contacts add constraint crm_contacts_campaign_id_fkey foreign key(campaign_id) references public.crm_campaigns(id) on delete set null;
alter table public.crm_communications add constraint crm_communications_campaign_id_fkey foreign key(campaign_id) references public.crm_campaigns(id) on delete set null;
create index crm_contacts_campaign_id_idx on public.crm_contacts(campaign_id);
create index crm_communications_campaign_id_idx on public.crm_communications(campaign_id);
-- Link staff profiles to existing website accounts. CRM profiles do not create login accounts.
insert into public.crm_users(id,name,email,phone,role,active)
select id,coalesce(nullif(name,''),email),email,phone,case when role in ('admin','configurador','configurator') then 'admin' else 'consultor' end,true
from public.users where role in ('admin','configurador','configurator','seller','vendedor');
create function private.crm_sync_staff() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.role in ('admin','configurador','configurator','seller','vendedor') then
  insert into public.crm_users(id,name,email,phone,role,active) values(new.id,coalesce(nullif(new.name,''),new.email),new.email,new.phone,case when new.role in ('admin','configurador','configurator') then 'admin' else 'consultor' end,true)
  on conflict(id) do update set name=excluded.name,email=excluded.email,phone=excluded.phone,active=true;
 else update public.crm_users set active=false where id=new.id;
 end if;return new;
end; $$;
revoke all on function private.crm_sync_staff() from public,anon,authenticated;
create trigger crm_sync_staff after insert or update of role,name,email,phone on public.users for each row execute function private.crm_sync_staff();
-- Settings describe real automations only; outbound delivery remains with the existing providers.
insert into public.crm_settings(key,value) values
('agency','{"name":"TRATA Imobiliária","ami":"20736","email":"geral.trata@gmail.com","phone":"+351 962 418 003","address":"Rua 1.º de Janeiro, n.º 2, Ferreiros, 4700-112 Braga","website":"www.trataimobiliaria.pt"}'),
('preferences','{"responseSlaHours":24,"autoAssignLeads":true,"currency":"EUR"}'),
('pipeline','{"stages":["novo","qualificado","visita","proposta","cpcv","escritura","ganho","perdido"]}');
-- A dedicated flag keeps unpublished CRM stock out of the public website.
alter table public.properties add column crm_visible boolean not null default true;
drop policy "Anyone can view properties" on public.properties;
create policy "Published properties or staff" on public.properties for select to anon,authenticated using (crm_visible or (select auth.uid()) in (select id from public.users where role in ('admin','configurador','configurator','seller','vendedor')));
create function private.crm_sync_site_property() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if current_setting('trata.crm_property_sync',true)='1' then return null;end if;
 perform set_config('trata.crm_property_sync','1',true);
 if tg_op='DELETE' then delete from public.crm_properties where id=old.id;
 else
  insert into public.crm_properties(id,reference,title,type,business,status,price,area,plot_area,bedrooms,bathrooms,year_built,energy_rating,address,municipality,parish,description,features,photos,agent_id,created_at,updated_at,listed_at)
  values(new.id,'TR-'||upper(left(replace(new.id::text,'-',''),12)),new.title,case new.property_type when 'apartment' then 'apartamento' when 'land' then 'terreno' when 'farm' then 'quinta' when 'commercial' then 'loja' else 'moradia' end,case when new.price_type='rent' then 'arrendamento' else 'venda' end,case when not new.crm_visible then 'suspenso' when new.status='sold' then 'vendido' when new.status='rented' then 'arrendado' when new.status='pending' then 'reservado' else 'ativo' end,coalesce(new.price,0),new.area_sqm,new.lot_area_sqm,new.bedrooms,new.bathrooms,new.year_built,new.energy_rating,new.location,new.location,new.neighborhood,new.description,to_jsonb(coalesce(new.features,array[]::text[])),to_jsonb(coalesce(new.images,array[]::text[])),(select id from public.crm_users where id=coalesce(new.seller_id,new.created_by)),new.created_at,new.updated_at,new.created_at)
  on conflict(id) do update set title=excluded.title,type=excluded.type,business=excluded.business,status=excluded.status,price=excluded.price,area=excluded.area,plot_area=excluded.plot_area,bedrooms=excluded.bedrooms,bathrooms=excluded.bathrooms,year_built=excluded.year_built,energy_rating=excluded.energy_rating,address=excluded.address,municipality=excluded.municipality,parish=excluded.parish,description=excluded.description,features=excluded.features,photos=excluded.photos,agent_id=excluded.agent_id,updated_at=now();
 end if;
 perform set_config('trata.crm_property_sync','0',true);return null;
end; $$;
create function private.crm_publish_property() returns trigger language plpgsql security definer set search_path='' as $$
declare staff_id uuid;
begin
 if current_setting('trata.crm_property_sync',true)='1' then return null;end if;
 perform set_config('trata.crm_property_sync','1',true);
 if tg_op='DELETE' then delete from public.properties where id=old.id;
 else
  select id into staff_id from public.users where id=new.agent_id and role in ('seller','vendedor','admin','configurador','configurator');
  if new.status in ('angariacao','suspenso') then update public.properties set crm_visible=false where id=new.id;
  else
   insert into public.properties(id,title,description,location,neighborhood,price,price_type,property_type,bedrooms,bathrooms,area_sqm,lot_area_sqm,year_built,energy_rating,features,images,status,seller_id,created_by,crm_visible)
   values(new.id,new.title,new.description,coalesce(nullif(new.municipality,''),new.address,'Por definir'),new.parish,new.price,case when new.business='arrendamento' then 'rent' else 'sale' end,case new.type when 'apartamento' then 'apartment' when 'terreno' then 'land' when 'quinta' then 'farm' when 'moradia' then 'house' else 'commercial' end,new.bedrooms,new.bathrooms,new.area,new.plot_area,new.year_built,case when new.energy_rating in ('A+','A','B','B-','C','D','E','F','G','isento') then new.energy_rating else null end,array(select jsonb_array_elements_text(new.features)),array(select jsonb_array_elements_text(new.photos)),case new.status when 'vendido' then 'sold' when 'arrendado' then 'rented' when 'reservado' then 'pending' else 'available' end,staff_id,coalesce(staff_id,(select id from public.users where id=(select auth.uid()))),true)
   on conflict(id) do update set title=excluded.title,description=excluded.description,location=excluded.location,neighborhood=excluded.neighborhood,price=excluded.price,price_type=excluded.price_type,property_type=excluded.property_type,bedrooms=excluded.bedrooms,bathrooms=excluded.bathrooms,area_sqm=excluded.area_sqm,lot_area_sqm=excluded.lot_area_sqm,year_built=excluded.year_built,energy_rating=excluded.energy_rating,features=excluded.features,images=excluded.images,status=excluded.status,seller_id=excluded.seller_id,crm_visible=true,updated_at=now();
  end if;
 end if;
 perform set_config('trata.crm_property_sync','0',true);return null;
end; $$;
revoke all on function private.crm_sync_site_property(),private.crm_publish_property() from public,anon,authenticated;
-- Import existing properties without writing back to the website or changing their timestamps.
insert into public.crm_properties(id,reference,title,type,business,status,price,area,plot_area,bedrooms,bathrooms,year_built,energy_rating,address,municipality,parish,description,features,photos,agent_id,created_at,updated_at,listed_at)
select p.id,'TR-'||upper(left(replace(p.id::text,'-',''),12)),p.title,case p.property_type when 'apartment' then 'apartamento' when 'land' then 'terreno' when 'farm' then 'quinta' when 'commercial' then 'loja' else 'moradia' end,case when p.price_type='rent' then 'arrendamento' else 'venda' end,case p.status when 'sold' then 'vendido' when 'rented' then 'arrendado' when 'pending' then 'reservado' else 'ativo' end,coalesce(p.price,0),p.area_sqm,p.lot_area_sqm,p.bedrooms,p.bathrooms,p.year_built,p.energy_rating,p.location,p.location,p.neighborhood,p.description,to_jsonb(coalesce(p.features,array[]::text[])),to_jsonb(coalesce(p.images,array[]::text[])),(select id from public.crm_users where id=coalesce(p.seller_id,p.created_by)),p.created_at,p.updated_at,p.created_at from public.properties p;
create trigger crm_sync_site_property after insert or update or delete on public.properties for each row execute function private.crm_sync_site_property();
create trigger crm_publish_property after insert or update or delete on public.crm_properties for each row execute function private.crm_publish_property();

-- Automated workflows run in the same transaction as the CRM change.
create function private.crm_prepare_record() returns trigger language plpgsql security definer set search_path='' as $$
declare cfg jsonb; sla integer;
begin
 if to_jsonb(new) ? 'updated_at' then new := jsonb_populate_record(new,jsonb_build_object('updated_at',now()));end if;
 if tg_table_name='crm_contacts' and tg_op='INSERT' then
 if new.assigned_to is null then
  select value into cfg from public.crm_settings where key='preferences';
  if coalesce((cfg->>'autoAssignLeads')::boolean,true) then
   select u.id into new.assigned_to from public.crm_users u join public.users w on w.id=u.id
   where u.active and w.role in ('seller','vendedor','admin','configurador','configurator')
   order by (select count(*) from public.crm_contacts c where c.assigned_to=u.id and c.status not in ('cliente','perdido','inativo')),u.created_at,u.id limit 1;
  end if;
 end if;
 end if;
 if tg_table_name='crm_deals' then
  if tg_op='INSERT' or new.stage is distinct from old.stage then
   new.probability := case new.stage when 'novo' then 20 when 'qualificado' then 25 when 'visita' then 40 when 'proposta' then 60 when 'cpcv' then 75 when 'escritura' then 90 when 'ganho' then 100 else 0 end;
   new.closed_at := case when new.stage in ('ganho','perdido') then now() else null end;
  end if;
 end if;
 if tg_table_name='crm_activities' then
  if new.status='concluida' then new.completed_at:=coalesce(new.completed_at,now());else new.completed_at:=null;end if;
 end if;
 if tg_table_name='crm_valuations' then
  if new.status in ('concluida','enviada') then new.completed_at:=coalesce(new.completed_at,now());else new.completed_at:=null;end if;
 end if;
 return new;
end; $$;
revoke all on function private.crm_prepare_record() from public,anon,authenticated;
alter table public.crm_activities add column visit_id uuid references public.crm_visits(id) on delete cascade;
create unique index crm_activities_visit_type_unique on public.crm_activities(visit_id,type) where visit_id is not null;
create function private.crm_workflow() returns trigger language plpgsql security definer set search_path='' as $$
declare cfg jsonb; hours integer; prop public.crm_properties; changed boolean;
begin
 if tg_table_name='crm_contacts' and tg_op='INSERT' then
  select value into cfg from public.crm_settings where key='preferences';
  hours:=greatest(1,least(720,coalesce((cfg->>'responseSlaHours')::integer,24)));
  insert into public.crm_activities(type,title,description,priority,due_at,contact_id,user_id)
  values('chamada','Primeiro contacto com '||new.name,'Qualificar necessidade, orçamento e prazo.','alta',now()+make_interval(hours=>hours),new.id,new.assigned_to);
  insert into public.crm_notifications(user_id,type,title,message,link) values(new.assigned_to,'lead','Novo lead',new.name||' entrou na carteira.','/crm/leads/'||new.id);
 elsif tg_table_name='crm_deals' then
  if tg_op='INSERT' or new.stage is distinct from old.stage then
   update public.crm_contacts set status=case new.stage when 'ganho' then 'cliente' when 'perdido' then 'perdido' when 'novo' then 'novo' when 'qualificado' then 'qualificado' when 'visita' then 'qualificado' else 'em_negociacao' end,last_contact_at=now() where id=new.contact_id;
   if new.stage='ganho' then update public.crm_properties set status=case when business='arrendamento' then 'arrendado' else 'vendido' end where id=new.property_id;
   elsif new.stage in ('cpcv','escritura') then update public.crm_properties set status='reservado' where id=new.property_id and status in ('ativo','exclusivo');end if;
   insert into public.crm_notifications(user_id,type,title,message,link) values(new.agent_id,'negocio','Negócio: '||new.stage,new.title,'/crm/pipeline');
  end if;
 elsif tg_table_name='crm_visits' then
  select * into prop from public.crm_properties where id=new.property_id;
  insert into public.crm_activities(visit_id,type,title,description,status,priority,due_at,contact_id,property_id,deal_id,user_id)
  values(new.id,'visita','Visita: '||coalesce(prop.reference,'imóvel'),coalesce(new.meeting_point,prop.address,'Ponto de encontro a definir'),case when new.status='realizada' then 'concluida' when new.status in ('cancelada','no_show') then 'cancelada' else 'pendente' end,'alta',new.scheduled_at,new.contact_id,new.property_id,new.deal_id,new.agent_id)
  on conflict(visit_id,type) where visit_id is not null do update set due_at=excluded.due_at,status=excluded.status,user_id=excluded.user_id,contact_id=excluded.contact_id,property_id=excluded.property_id,description=excluded.description,deal_id=excluded.deal_id;
  if tg_op='INSERT' or new.scheduled_at is distinct from old.scheduled_at then
   insert into public.crm_notifications(user_id,type,title,message,link) values(new.agent_id,'visita','Visita agendada',coalesce(prop.reference,'Imóvel')||' · '||new.scheduled_at::text,'/crm/visitas');
  end if;
  if new.status='realizada' and (tg_op='INSERT' or old.status is distinct from new.status) then
   insert into public.crm_activities(visit_id,type,title,description,priority,due_at,contact_id,property_id,deal_id,user_id)
   values(new.id,'follow_up','Follow-up pós-visita','Recolher feedback e enviar alternativas.','media',now()+interval '48 hours',new.contact_id,new.property_id,new.deal_id,new.agent_id)
   on conflict(visit_id,type) where visit_id is not null do nothing;
   update public.crm_deals set stage='proposta' where id=new.deal_id and stage in ('novo','qualificado','visita');
   update public.crm_contacts set last_contact_at=now() where id=new.contact_id;
  end if;
 elsif tg_table_name='crm_communications' and tg_op='INSERT' then
  update public.crm_contacts set last_contact_at=greatest(last_contact_at,new.at) where id=new.contact_id;
 elsif tg_table_name='crm_valuations' then
  if tg_op='INSERT' then insert into public.crm_notifications(user_id,type,title,message,link) values(new.agent_id,'avaliacao','Pedido de avaliação',new.request_address,'/crm/avaliacoes');end if;
  if new.status in ('enviada','concluida') and (tg_op='INSERT' or old.status is distinct from new.status) then
   update public.crm_contacts set status=case when status='cliente' then status else 'qualificado' end,score=greatest(score,70) where id=new.contact_id;
  end if;
 end if;
 return null;
end; $$;
revoke all on function private.crm_workflow() from public,anon,authenticated;
do $$ declare tbl text; begin
 foreach tbl in array array['crm_contacts','crm_properties','crm_deals','crm_activities','crm_valuations','crm_settings'] loop
  execute format('create trigger crm_prepare before insert or update on public.%I for each row execute function private.crm_prepare_record()',tbl);
 end loop;
 foreach tbl in array array['crm_contacts','crm_deals','crm_visits','crm_communications','crm_valuations'] loop
  execute format('create trigger crm_workflow after insert or update on public.%I for each row execute function private.crm_workflow()',tbl);
 end loop;
end $$;
-- Idempotent capture of existing and future public enquiries; inbound messages are never labelled as sent mail.
alter table public.messages add column valuation_details jsonb,add column privacy_consent boolean not null default false;
create table private.crm_inbound_events(source text not null,source_id uuid not null,contact_id uuid references public.crm_contacts(id) on delete set null,created_at timestamptz not null default now(),primary key(source,source_id));
revoke all on private.crm_inbound_events from public,anon,authenticated;
create function private.crm_ingest_site_lead(payload jsonb,kind text) returns void language plpgsql security definer set search_path='' as $$
declare cid uuid; pid uuid; aid uuid; did uuid; valuation jsonb; address text; email_value text; source_value text; subject_value text; contact_type text; message_value text; c_at timestamptz;
begin
 if exists(select 1 from private.crm_inbound_events where source=kind and source_id=(payload->>'id')::uuid) then return;end if;
 email_value:=lower(nullif(trim(payload->>'email'),''));
 subject_value:=coalesce(payload->>'subject',payload->>'inquiry_type','Pedido de contacto');
 message_value:=coalesce(payload->>'message','');
 contact_type:=case when subject_value='avaliacao' then 'vendedor' else 'comprador' end;
 source_value:=case when payload->>'source' in ('website','idealista','imovirtual','supercasa','facebook','instagram','google','telefone','referencia','porta_fria','evento','outro') then payload->>'source' else 'website' end;
 insert into public.crm_contacts(name,email,phone,type,source,gdpr_consent)
 values(coalesce(nullif(trim(payload->>'name'),''),'Contacto website'),email_value,nullif(payload->>'phone',''),contact_type,source_value,coalesce((payload->>'privacy_consent')::boolean,false))
 on conflict(lower(email)) where email is not null and email<>'' do update set updated_at=public.crm_contacts.updated_at
 returning id,assigned_to into cid,aid;
 insert into private.crm_inbound_events(source,source_id,contact_id) values(kind,(payload->>'id')::uuid,cid) on conflict do nothing;
 if not found then return;end if;
 select id into pid from public.crm_properties where id=nullif(payload->>'property_id','')::uuid;
 c_at:=coalesce((payload->>'created_at')::timestamptz,now());
 if pid is not null then
  select id into did from public.crm_deals where contact_id=cid and property_id=pid and stage not in ('ganho','perdido') order by created_at desc limit 1;
  if did is null then
   insert into public.crm_deals(title,contact_id,property_id,agent_id,amount) select 'Pedido: '||reference,cid,id,aid,price from public.crm_properties where id=pid returning id into did;
  end if;
 end if;
 insert into public.crm_communications(contact_id,property_id,deal_id,user_id,channel,direction,subject,body,at)
 values(cid,pid,did,aid,case when payload->>'preferred_contact' in ('telefone','whatsapp','sms') then payload->>'preferred_contact' else 'email' end,'entrada',subject_value,message_value,c_at);
 if subject_value='avaliacao' then
  valuation:=coalesce(payload->'valuation_details','{}'::jsonb);
  address:=coalesce(nullif(trim(concat_ws(', ',nullif(valuation->>'rua',''),nullif(valuation->>'localidade',''))),''),nullif(substring(message_value from 'Rua: ([^\n\r]+)'),''),'Morada a confirmar');
  insert into public.crm_valuations(contact_id,agent_id,request_address,request_type,request_area,request_message,requested_at)
  values(cid,coalesce((select id from public.crm_users where id=nullif(valuation->>'sellerId','')::uuid and active),aid),address,
   case lower(coalesce(valuation->>'propertyType','')) when 'apartamento' then 'apartamento' when 'apartment' then 'apartamento' when 'terreno' then 'terreno' when 'land' then 'terreno' when 'quinta' then 'quinta' when 'farm' then 'quinta' when 'loja' then 'loja' else 'moradia' end,
   case when valuation->>'area' ~ '^\d+$' then (valuation->>'area')::integer else null end,message_value,c_at);
 end if;
end; $$;
revoke all on function private.crm_ingest_site_lead(jsonb,text) from public,anon,authenticated;
create function private.crm_capture_site_lead() returns trigger language plpgsql security definer set search_path='' as $$
begin perform private.crm_ingest_site_lead(to_jsonb(new),tg_table_name);return null;end; $$;
revoke all on function private.crm_capture_site_lead() from public,anon,authenticated;
create trigger crm_capture_message after insert on public.messages for each row execute function private.crm_capture_site_lead();
create trigger crm_capture_inquiry after insert on public.inquiries for each row execute function private.crm_capture_site_lead();
do $$ declare r record; begin
 for r in select to_jsonb(m) payload from public.messages m loop perform private.crm_ingest_site_lead(r.payload,'messages');end loop;
 for r in select to_jsonb(i) payload from public.inquiries i loop perform private.crm_ingest_site_lead(r.payload,'inquiries');end loop;
end $$;
-- Private documents: only staff can upload, list and request temporary download URLs.
alter table public.crm_documents drop constraint crm_documents_safe_url;
alter table public.crm_documents add constraint crm_documents_safe_url check(url is null or url ~ '^https://' or url ~ '^storage://crm-documents/');
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('crm-documents','crm-documents',false,20971520,array['application/pdf','image/jpeg','image/png','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.ms-excel','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','text/plain']);
create policy crm_documents_read on storage.objects for select to authenticated using (bucket_id='crm-documents' and (select private.crm_has_access()));
create policy crm_documents_upload on storage.objects for insert to authenticated with check (bucket_id='crm-documents' and (select private.crm_has_access()));
create policy crm_documents_update on storage.objects for update to authenticated using (bucket_id='crm-documents' and (select private.crm_has_access())) with check (bucket_id='crm-documents' and (select private.crm_has_access()));
create policy crm_documents_delete on storage.objects for delete to authenticated using (bucket_id='crm-documents' and (select private.crm_has_access()));
notify pgrst,'reload schema';
