-- Structured qualification is separate from editable consultant preferences.
alter table public.inquiries add column if not exists qualification jsonb not null default '{}'::jsonb;
alter table public.crm_contacts add column if not exists qualification jsonb not null default '{}'::jsonb;
alter table public.crm_contacts add column if not exists primary_property_id uuid references public.crm_properties(id) on delete set null;
create index if not exists crm_contacts_primary_property_idx on public.crm_contacts(primary_property_id);
alter table public.inquiries add constraint inquiries_qualification_object check(jsonb_typeof(qualification)='object');
alter table public.crm_contacts add constraint crm_contacts_qualification_object check(jsonb_typeof(qualification)='object');

create table private.crm_web_lead_alerts (
 id uuid primary key default gen_random_uuid(),
 contact_id uuid not null unique references public.crm_contacts(id) on delete cascade,
 inquiry_id uuid not null references public.inquiries(id) on delete cascade,
 payload jsonb not null,
 recipients text[],
 status text not null default 'pending' check(status in ('pending','processing','failed','sent','needs_review')),
 claim_token uuid,
 claimed_at timestamptz,
 first_attempt_at timestamptz,
 attempts integer not null default 0,
 alert_sent_at timestamptz,
 provider_message_id text,
 last_error text,
 created_at timestamptz not null default now()
);
alter table private.crm_web_lead_alerts enable row level security;
revoke all on private.crm_web_lead_alerts from public,anon,authenticated;
grant all on private.crm_web_lead_alerts to service_role;
insert into public.crm_settings(key,value) values('web_lead_alerts','{"enabled":true,"forms":["pedregais"]}') on conflict(key) do nothing;

create function private.crm_hydrate_web_lead(payload jsonb,notify boolean default true) returns void
language plpgsql security definer set search_path='' as $$
declare q jsonb:=coalesce(payload->'qualification','{}'::jsonb); cid uuid; c public.crm_contacts;
 p public.crm_properties; suggested integer; snapshot jsonb; cfg jsonb; consultant text;
begin
 if nullif(q->>'form_id','') is null then return;end if;
 select contact_id into cid from private.crm_inbound_events where source='inquiries' and source_id=(payload->>'id')::uuid;
 if cid is null then return;end if;
 select * into c from public.crm_contacts where id=cid for update;
 select * into p from public.crm_properties where id=nullif(payload->>'property_id','')::uuid;
 -- A retry or later replay never overwrites a consultant's edits or initial qualification.
 if not (c.qualification ? 'hydrated_at') then
  suggested:=case when payload->>'inquiry_type'='visit' then 40 else 15 end + case q->>'financing_method' when 'Capitais próprios' then 25 when 'Crédito habitação já aprovado' then 25 when 'Crédito habitação por pedir' then 10 else 5 end
   + case q->>'move_timeframe' when 'Nos próximos 3 meses' then 25 when 'Entre 3 e 6 meses' then 15 else 5 end;
  snapshot:=q||jsonb_build_object('submission_id',payload->>'id','hydrated_at',now(),'suggested_score',suggested,
   'property_id',p.id,'property_title',coalesce(q->>'source_property_title',p.title),
   'property_price',p.price,'property_type',p.type,'property_bedrooms',p.bedrooms,
   'property_municipality',coalesce(q->>'source_property_municipality',p.municipality),
   'property_district',coalesce(q->>'source_property_district',p.district),
   'budget_max_is_reference',c.budget_max is null and p.price is not null);
  update public.crm_contacts set
   financing=coalesce(nullif(financing,''),q->>'financing_method'),
   property_type=coalesce(property_type,p.type),bedrooms_needed=coalesce(bedrooms_needed,p.bedrooms),
   preferred_location=coalesce(nullif(preferred_location,''),q->>'source_property_municipality',p.municipality),
   preferred_district=coalesce(nullif(preferred_district,''),q->>'source_property_district',p.district),
   budget_max=coalesce(budget_max,p.price),primary_property_id=coalesce(primary_property_id,p.id),
   score=greatest(score,suggested),qualification=snapshot,gdpr_consent=gdpr_consent or coalesce((q->>'privacy_accepted')::boolean,false)
  where id=cid returning * into c;
 end if;
 select value into cfg from public.crm_settings where key='web_lead_alerts';
 if notify and coalesce((cfg->>'enabled')::boolean,false) and coalesce(cfg->'forms','[]'::jsonb) ? (q->>'form_id') then
  select name into consultant from public.crm_users where id=c.assigned_to;
  insert into private.crm_web_lead_alerts(contact_id,inquiry_id,payload) values(cid,(payload->>'id')::uuid,
   jsonb_build_object('lead_id',cid,'name',c.name,'email',c.email,'phone',c.phone,
    'qualification',c.qualification,'score',c.score,'assigned_consultant',consultant))
  on conflict(contact_id) do nothing;
 end if;
end $$;
revoke all on function private.crm_hydrate_web_lead(jsonb,boolean) from public,anon,authenticated;

create or replace function private.crm_capture_site_lead() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 perform private.crm_ingest_site_lead(to_jsonb(new),tg_table_name);
 if tg_table_name='inquiries' then perform private.crm_hydrate_web_lead(to_jsonb(new),true);end if;
 return null;
end $$;
revoke all on function private.crm_capture_site_lead() from public,anon,authenticated;

-- Service-only outbox RPCs: no recipients or private payload are exposed to clients.
create function public.crm_claim_web_lead_alert(p_inquiry_id uuid,p_recipients text[] default null,p_fallback text default null) returns jsonb
language plpgsql security definer set search_path='' as $$
declare a private.crm_web_lead_alerts; resolved_recipients text[];
begin
 select x.* into a from private.crm_web_lead_alerts x join private.crm_inbound_events e on e.contact_id=x.contact_id
 where e.source='inquiries' and e.source_id=p_inquiry_id for update of x;
 if not found or a.alert_sent_at is not null or a.status='needs_review' then return null;end if;
 if a.status='processing' and a.claimed_at>now()-interval '10 minutes' then return null;end if;
 -- Resend's idempotency window is 24h. An ambiguous old attempt needs review, not a second email.
 if a.first_attempt_at<now()-interval '23 hours' then
  update private.crm_web_lead_alerts set status='needs_review',last_error='Attempt older than safe provider idempotency window' where id=a.id;return null;
 end if;
 resolved_recipients:=a.recipients;
 if resolved_recipients is null then
  if p_recipients is not null and cardinality(p_recipients)>0 then resolved_recipients:=p_recipients;
  else select array_agg(distinct lower(trim(email))) into resolved_recipients from public.crm_users
   where active and role in ('consultor','diretor','admin') and nullif(trim(email),'') is not null;end if;
  if coalesce(cardinality(resolved_recipients),0)=0 and p_fallback is not null then resolved_recipients:=array[p_fallback];end if;
 end if;
 if coalesce(cardinality(resolved_recipients),0)=0 then
  update private.crm_web_lead_alerts set status='failed',last_error='No active sales recipients configured' where id=a.id;return null;
 end if;
 update private.crm_web_lead_alerts set recipients=resolved_recipients,status='processing',claim_token=gen_random_uuid(),claimed_at=now(),
  first_attempt_at=coalesce(first_attempt_at,now()),attempts=attempts+1 where id=a.id returning * into a;
 return jsonb_build_object('id',a.id,'token',a.claim_token,'payload',a.payload,'recipients',a.recipients);
end $$;

create function public.crm_complete_web_lead_alert(p_alert_id uuid,p_token uuid,p_provider_id text default null,p_error text default null) returns boolean
language plpgsql security definer set search_path='' as $$
declare changed integer;
begin
 update private.crm_web_lead_alerts set status=case when p_error is null then 'sent' else 'failed' end,
  alert_sent_at=case when p_error is null then now() else null end,provider_message_id=p_provider_id,last_error=left(p_error,1000),claim_token=null,claimed_at=null
 where id=p_alert_id and claim_token=p_token and status='processing';
 get diagnostics changed=row_count;return changed=1;
end $$;
revoke all on function public.crm_claim_web_lead_alert(uuid,text[],text),public.crm_complete_web_lead_alert(uuid,uuid,text,text) from public,anon,authenticated;
grant execute on function public.crm_claim_web_lead_alert(uuid,text[],text),public.crm_complete_web_lead_alert(uuid,uuid,text,text) to service_role;

-- Backfill only identifiable Pedregais submissions. Do not send retrospective alerts.
update public.inquiries set qualification=jsonb_build_object('form_id','pedregais',
 'financing_method',substring(message from 'Como pretende comprar: ([^\n\r]+)'),
 'move_timeframe',substring(message from 'Quando pretende mudar-se: ([^\n\r]+)'),
 'visit_type',substring(message from 'Visita: ([^\n\r]+)'),
 'privacy_accepted',privacy_consent,'source_url','https://www.trataimobiliaria.pt/pedregais/',
 'property_slug','pedregais','source_property_title','Moradia T4 · Vila Verde',
 'source_property_municipality','Vila Verde','source_property_district','Braga')
where qualification='{}'::jsonb and message like 'Pedido de visita — LP Pedregais%'
 and property_id='4e68a24a-d3e5-4701-8247-20501318857e';
do $$ declare r record;begin
 for r in select to_jsonb(i) payload from public.inquiries i where qualification->>'form_id'='pedregais' loop
  perform private.crm_hydrate_web_lead(r.payload,false);
 end loop;
end $$;
