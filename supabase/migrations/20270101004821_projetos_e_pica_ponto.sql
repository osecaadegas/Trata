-- Projetos (obras) e Pica Ponto.
-- Picagens: só entram pela função ponto_punch, nunca são editadas nem apagadas.
-- Correções de horas: registos à parte, com motivo e autor, visíveis ao trabalhador.
-- Localização: um único ponto no momento em que o trabalhador carrega no botão. Não há seguimento.

-- 1. Funções de acesso novas: 'administrativo' (escritório) e 'trabalhador' (obra).
alter table public.users drop constraint if exists users_role_check;
alter table public.users add constraint users_role_check check (role in ('user','seller','vendedor','admin','configurator','configurador','administrativo','trabalhador'));

create or replace function private.crm_has_access() returns boolean language sql stable security definer set search_path='' as $$
 select (select auth.uid()) is not null and exists(select 1 from public.users where id=(select auth.uid()) and role in ('admin','configurador','configurator','seller','vendedor','administrativo'));
$$;
create function private.obras_can_manage() returns boolean language sql stable security definer set search_path='' as $$
 select (select auth.uid()) is not null and exists(select 1 from public.users where id=(select auth.uid()) and role in ('admin','configurador','configurator','administrativo'));
$$;
revoke all on function private.obras_can_manage() from public,anon;
grant execute on function private.obras_can_manage() to authenticated,service_role;
create or replace function public.crm_access() returns jsonb language sql stable security invoker set search_path='' as $$
 select jsonb_build_object('allowed',private.crm_has_access(),'admin',private.crm_is_admin(),'obras',private.obras_can_manage());
$$;
revoke all on function public.crm_access() from public,anon;
grant execute on function public.crm_access() to authenticated,service_role;

-- O escritório pode aprovar trabalhadores (user <-> trabalhador) e mais nenhuma mudança de função.
create or replace function private.crm_guard_website_role() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if (select auth.role()) = 'authenticated' and not private.crm_is_admin() then
  if tg_op='INSERT' and new.role <> 'user' then raise exception 'Apenas administradores podem atribuir funções.' using errcode='42501'; end if;
  if tg_op='UPDATE' and new.role is distinct from old.role
   and not (private.obras_can_manage() and old.role in ('user','trabalhador') and new.role in ('user','trabalhador') and new.id<>(select auth.uid())) then
   raise exception 'Apenas administradores podem alterar funções.' using errcode='42501';
  end if;
 end if;
 return new;
end; $$;
create or replace function private.crm_sync_staff() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.role in ('admin','configurador','configurator','seller','vendedor','administrativo') then
  insert into public.crm_users(id,name,email,phone,role,active) values(new.id,coalesce(nullif(new.name,''),new.email),new.email,new.phone,case when new.role in ('admin','configurador','configurator') then 'admin' when new.role='administrativo' then 'assistente' else 'consultor' end,true)
  on conflict(id) do update set name=excluded.name,email=excluded.email,phone=excluded.phone,active=true;
 else update public.crm_users set active=false where id=new.id;
 end if;return new;
end; $$;

-- 2. Projetos.
create table public.crm_projects (
 id uuid default gen_random_uuid() primary key,
 name text not null check (btrim(name)<>''),
 status text default 'em_curso' not null check (status in ('planeado','em_curso','pausado','concluido')),
 property_id uuid references public.crm_properties(id) on delete set null,
 client_name text,
 address text,
 latitude numeric check (latitude between -90 and 90),
 longitude numeric check (longitude between -180 and 180),
 radius_m integer default 200 not null check (radius_m between 50 and 5000),
 start_date date,
 end_date date,
 budget numeric check (budget>=0),
 description text,
 created_at timestamptz default now() not null,
 updated_at timestamptz default now() not null,
 constraint crm_projects_coords_pair check ((latitude is null)=(longitude is null)),
 constraint crm_projects_dates check (end_date is null or start_date is null or end_date>=start_date)
);
create index crm_projects_property_idx on public.crm_projects(property_id);
create trigger crm_prepare before insert or update on public.crm_projects for each row execute function private.crm_prepare_record();

-- 3. Trabalhadores, atribuições, picagens e acertos.
create table public.ponto_workers (
 user_id uuid primary key references public.users(id) on delete restrict,
 name text not null,
 company text,
 status text default 'pendente' not null check (status in ('pendente','ativo','inativo')),
 informed_at timestamptz,
 created_at timestamptz default now() not null
);
create table public.ponto_assignments (
 project_id uuid not null references public.crm_projects(id) on delete cascade,
 worker_id uuid not null references public.ponto_workers(user_id) on delete cascade,
 created_at timestamptz default now() not null,
 primary key(project_id,worker_id)
);
create index ponto_assignments_worker_idx on public.ponto_assignments(worker_id);
create table public.ponto_punches (
 id uuid default gen_random_uuid() primary key,
 seq bigint generated always as identity,
 client_id uuid not null unique,
 worker_id uuid not null references public.ponto_workers(user_id) on delete restrict,
 project_id uuid not null references public.crm_projects(id) on delete restrict,
 kind text not null check (kind in ('entrada','pausa','retoma','saida')),
 at timestamptz not null,
 received_at timestamptz default now() not null,
 offline boolean default false not null,
 lat numeric,
 lng numeric,
 accuracy_m integer,
 distance_m integer,
 location_status text not null check (location_status in ('na_obra','fora','impreciso','sem_localizacao','obra_sem_morada','desligada'))
);
create index ponto_punches_worker_at_idx on public.ponto_punches(worker_id,at);
create index ponto_punches_project_at_idx on public.ponto_punches(project_id,at);
create index ponto_punches_coords_idx on public.ponto_punches(at) where lat is not null;
create table public.ponto_adjustments (
 id uuid default gen_random_uuid() primary key,
 worker_id uuid not null references public.ponto_workers(user_id) on delete restrict,
 project_id uuid not null references public.crm_projects(id) on delete restrict,
 day date not null,
 minutes integer not null check (minutes<>0 and minutes between -1440 and 1440),
 reason text not null check (length(btrim(reason))>=3),
 created_by uuid not null references public.users(id) on delete restrict,
 created_at timestamptz default now() not null,
 voided_at timestamptz,
 voided_by uuid references public.users(id) on delete restrict
);
create index ponto_adjustments_worker_day_idx on public.ponto_adjustments(worker_id,day);
create index ponto_adjustments_project_idx on public.ponto_adjustments(project_id);

insert into public.crm_settings(key,value) values('pica_ponto','{"gps":false,"guardar_coordenadas_dias":30}') on conflict(key) do nothing;
-- O GPS começa desligado. Quando for ligado, cada trabalhador volta a ver o aviso, agora com a localização.
create function private.ponto_gps_notice() returns trigger language plpgsql security definer set search_path='' as $$
begin update public.ponto_workers set informed_at=null where informed_at is not null;return null;end; $$;
revoke all on function private.ponto_gps_notice() from public,anon,authenticated;
create trigger ponto_gps_notice after update on public.crm_settings for each row
 when (new.key='pica_ponto' and coalesce(new.value->>'gps','')='true' and coalesce(old.value->>'gps','')<>'true') execute function private.ponto_gps_notice();

-- 4. Acesso direto às tabelas. Os trabalhadores só usam as funções da secção 6.
do $$ declare t text; begin
 foreach t in array array['crm_projects','ponto_workers','ponto_assignments','ponto_punches','ponto_adjustments'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('revoke all on public.%I from anon,authenticated',t);
  execute format('grant select on public.%I to authenticated',t);
  execute format('grant all on public.%I to service_role',t);
  execute format('create policy obras_select on public.%I for select to authenticated using ((select private.obras_can_manage()))',t);
 end loop;
end $$;
grant insert,update,delete on public.crm_projects to authenticated;
create policy obras_insert on public.crm_projects for insert to authenticated with check ((select private.obras_can_manage()));
create policy obras_update on public.crm_projects for update to authenticated using ((select private.obras_can_manage())) with check ((select private.obras_can_manage()));
create policy obras_delete on public.crm_projects for delete to authenticated using ((select private.obras_can_manage()));

-- A função atribuída em Gerir Utilizadores e a ficha do trabalhador andam sempre juntas.
create function private.ponto_sync_worker() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.role='trabalhador' then
  insert into public.ponto_workers(user_id,name,status) values(new.id,coalesce(nullif(new.name,''),new.email),'ativo')
  on conflict(user_id) do update set status='ativo';
 elsif tg_op='UPDATE' and old.role='trabalhador' then
  update public.ponto_workers set status='inativo' where user_id=new.id;
 end if;
 return null;
end; $$;
revoke all on function private.ponto_sync_worker() from public,anon,authenticated;
create trigger ponto_sync_worker after insert or update of role on public.users for each row execute function private.ponto_sync_worker();

-- 5. Cálculo das horas.
-- Cada troço vai de uma picagem à seguinte. Só contam os troços que começam em entrada ou retoma
-- e acabam em pausa ou saída. Sem saída ao fim de 16 horas, o troço não conta e fica assinalado.
create view private.ponto_segments as
select p.*,(p.at at time zone 'Europe/Lisbon')::date as day,
 lead(p.at) over w as next_at, lead(p.kind) over w as next_kind
from public.ponto_punches p window w as (partition by p.worker_id order by p.at,p.seq);
revoke all on private.ponto_segments from public,anon,authenticated;

create function private.ponto_minutes(s private.ponto_segments) returns numeric language sql immutable set search_path='' as $$
 select case when s.kind in ('entrada','retoma') and s.next_kind in ('pausa','saida') then extract(epoch from s.next_at-s.at)/60 else 0 end;
$$;
create function private.ponto_missing_exit(s private.ponto_segments) returns boolean language sql stable set search_path='' as $$
 select s.kind<>'saida' and (s.next_kind='entrada' or (s.next_kind is null and s.at<now()-interval '16 hours'));
$$;
revoke all on function private.ponto_minutes(private.ponto_segments),private.ponto_missing_exit(private.ponto_segments) from public,anon,authenticated;

create function private.ponto_distance_m(lat1 numeric,lng1 numeric,lat2 numeric,lng2 numeric) returns integer language sql immutable set search_path='' as $$
 select round(6371000*2*asin(least(1,sqrt(power(sin(radians((lat2-lat1)::float8)/2),2)+cos(radians(lat1::float8))*cos(radians(lat2::float8))*power(sin(radians((lng2-lng1)::float8)/2),2)))))::integer;
$$;
revoke all on function private.ponto_distance_m(numeric,numeric,numeric,numeric) from public,anon,authenticated;

create function private.ponto_month(p_worker uuid,p_month date,p_manager boolean) returns jsonb language sql stable security definer set search_path='' as $$
 with bounds as (select date_trunc('month',p_month)::date d1,(date_trunc('month',p_month)+interval '1 month')::date d2),
 seg as (select s.*,private.ponto_minutes(s) mins,private.ponto_missing_exit(s) missing from private.ponto_segments s,bounds b where s.worker_id=p_worker and s.day>=b.d1 and s.day<b.d2),
 adj as (select a.* from public.ponto_adjustments a,bounds b where a.worker_id=p_worker and a.day>=b.d1 and a.day<b.d2),
 days as (select day from seg union select day from adj),
 rows as (
  select d.day,
   coalesce((select round(sum(mins))::int from seg where seg.day=d.day),0) worked,
   coalesce((select sum(minutes)::int from adj where adj.day=d.day and voided_at is null),0) adjusted,
   coalesce((select bool_or(missing) from seg where seg.day=d.day),false) missing,
   (select jsonb_agg(jsonb_build_object('id',s.id,'kind',s.kind,'at',s.at,'project_id',s.project_id,'project',pr.name,'location_status',s.location_status,'offline',s.offline)
     || case when p_manager then jsonb_build_object('lat',s.lat,'lng',s.lng,'accuracy_m',s.accuracy_m,'distance_m',s.distance_m,'received_at',s.received_at) else '{}'::jsonb end order by s.at,s.seq)
     from seg s join public.crm_projects pr on pr.id=s.project_id where s.day=d.day) punches,
   (select jsonb_agg(jsonb_build_object('id',a.id,'minutes',a.minutes,'reason',a.reason,'project',pr.name,'by',coalesce(u.name,'Escritório'),'created_at',a.created_at,'voided',a.voided_at is not null) order by a.created_at)
     from adj a join public.crm_projects pr on pr.id=a.project_id left join public.users u on u.id=a.created_by where a.day=d.day) adjustments
  from days d)
 select jsonb_build_object('month',(select d1 from bounds),
  'worker',(select jsonb_build_object('id',w.user_id,'name',w.name,'company',w.company,'status',w.status) from public.ponto_workers w where w.user_id=p_worker),
  'worked',coalesce((select sum(worked) from rows),0),'adjusted',coalesce((select sum(adjusted) from rows),0),
  'total',coalesce((select sum(worked+adjusted) from rows),0),
  'days',coalesce((select jsonb_agg(jsonb_build_object('day',day,'worked',worked,'adjusted',adjusted,'total',worked+adjusted,'missing',missing,'punches',coalesce(punches,'[]'::jsonb),'adjustments',coalesce(adjustments,'[]'::jsonb)) order by day desc) from rows),'[]'::jsonb));
$$;
revoke all on function private.ponto_month(uuid,date,boolean) from public,anon,authenticated;

create function private.ponto_state(p_worker uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare w public.ponto_workers; l public.ponto_punches; open boolean;
begin
 select * into w from public.ponto_workers where user_id=p_worker;
 if not found then return jsonb_build_object('status','nao_registado');end if;
 if w.status<>'ativo' then return jsonb_build_object('status',w.status,'name',w.name);end if;
 select * into l from public.ponto_punches where worker_id=p_worker order by at desc,seq desc limit 1;
 open:=l.id is not null and l.kind<>'saida' and l.at>now()-interval '16 hours';
 return jsonb_build_object('status','ativo','name',w.name,'informed',w.informed_at is not null,
  'gps',coalesce((select (value->>'gps')::boolean from public.crm_settings where key='pica_ponto'),false),
  'state',case when not open then 'fora' when l.kind='pausa' then 'pausa' else 'a_trabalhar' end,
  'last_at',l.at,'project_id',case when open then l.project_id end,
  'project',case when open then (select name from public.crm_projects where id=l.project_id) end,
  'forgot_exit',l.id is not null and l.kind<>'saida' and not open,
  'projects',coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'name',p.name,'address',p.address) order by p.name) from public.ponto_assignments a join public.crm_projects p on p.id=a.project_id where a.worker_id=p_worker and p.status in ('em_curso','planeado')),'[]'::jsonb));
end; $$;
revoke all on function private.ponto_state(uuid) from public,anon,authenticated;

-- 6. Funções usadas pela página do trabalhador.
create function public.ponto_my_state() returns jsonb language sql stable security definer set search_path='' as $$
 select case when (select auth.uid()) is null then null else private.ponto_state((select auth.uid())) end;
$$;
create function public.ponto_my_month(p_month date) returns jsonb language sql stable security definer set search_path='' as $$
 select case when exists(select 1 from public.ponto_workers where user_id=(select auth.uid())) then private.ponto_month((select auth.uid()),p_month,false) end;
$$;
create function public.ponto_request_access(p_name text) returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid:=(select auth.uid());
begin
 if uid is null then raise exception 'Entre primeiro na sua conta.' using errcode='42501';end if;
 if length(btrim(coalesce(p_name,'')))<2 then raise exception 'Escreva o seu nome.';end if;
 insert into public.ponto_workers(user_id,name) values(uid,left(btrim(p_name),120)) on conflict(user_id) do nothing;
 return private.ponto_state(uid);
end; $$;
create function public.ponto_ack_info() returns jsonb language plpgsql security definer set search_path='' as $$
begin
 update public.ponto_workers set informed_at=coalesce(informed_at,now()) where user_id=(select auth.uid());
 return private.ponto_state((select auth.uid()));
end; $$;
create function public.ponto_punch(p_kind text,p_client_id uuid,p_project_id uuid default null,p_lat numeric default null,p_lng numeric default null,p_accuracy numeric default null,p_at timestamptz default null) returns jsonb
language plpgsql security definer set search_path='' as $$
declare uid uuid:=(select auth.uid()); l public.ponto_punches; pr public.crm_projects; cfg jsonb; v_at timestamptz; open boolean; dist integer; loc text; pid uuid; n integer; keep integer;
begin
 if uid is null then raise exception 'Entre primeiro na sua conta.' using errcode='42501';end if;
 if not exists(select 1 from public.ponto_workers where user_id=uid and status='ativo') then raise exception 'A sua conta ainda não está ativa. Fale com o escritório.' using errcode='42501';end if;
 if p_kind not in ('entrada','pausa','retoma','saida') or p_client_id is null then raise exception 'Picagem inválida.';end if;
 perform pg_advisory_xact_lock(hashtextextended(uid::text,20270101));
 -- Repetir o envio da mesma picagem nunca cria uma segunda.
 if exists(select 1 from public.ponto_punches where client_id=p_client_id and worker_id=uid) then return private.ponto_state(uid);end if;
 select * into l from public.ponto_punches where worker_id=uid order by at desc,seq desc limit 1;
 -- A hora é a do servidor. Só uma picagem feita sem rede traz a hora do telemóvel, e fica assinalada.
 v_at:=case when p_at is null then clock_timestamp() else least(p_at,clock_timestamp()) end;
 if v_at<now()-interval '72 hours' then raise exception 'Esta picagem é demasiado antiga. Fale com o escritório.';end if;
 if l.id is not null and v_at<=l.at then raise exception 'Já existe uma picagem depois desta hora. Fale com o escritório.';end if;
 open:=l.id is not null and l.kind<>'saida' and l.at>v_at-interval '16 hours';
 if p_kind='entrada' and open then raise exception 'Já tem uma entrada marcada.';
 elsif p_kind<>'entrada' and not open then raise exception 'Ainda não marcou a entrada.';
 elsif p_kind='pausa' and l.kind='pausa' then raise exception 'Já está em pausa.';
 elsif p_kind='retoma' and l.kind<>'pausa' then raise exception 'Não está em pausa.';end if;
 if p_kind='entrada' then
  select count(*),(array_agg(p.id))[1] into n,pid from public.ponto_assignments a join public.crm_projects p on p.id=a.project_id
   where a.worker_id=uid and p.status in ('em_curso','planeado') and (p_project_id is null or p.id=p_project_id);
  if n=0 then raise exception 'Não tem esta obra atribuída. Fale com o escritório.';end if;
  if n>1 then raise exception 'Escolha a obra.';end if;
 else pid:=l.project_id;end if;
 select * into pr from public.crm_projects where id=pid;
 select value into cfg from public.crm_settings where key='pica_ponto';
 if not coalesce((cfg->>'gps')::boolean,false) then
  loc:='desligada';p_lat:=null;p_lng:=null;p_accuracy:=null;
 elsif p_lat is null or p_lng is null or p_lat not between -90 and 90 or p_lng not between -180 and 180 then
  loc:='sem_localizacao';p_lat:=null;p_lng:=null;p_accuracy:=null;
 elsif pr.latitude is null then loc:='obra_sem_morada';
 else
  dist:=private.ponto_distance_m(p_lat,p_lng,pr.latitude,pr.longitude);
  -- Se a margem de erro do GPS puder explicar a distância, não se acusa ninguém de estar fora.
  loc:=case when dist<=pr.radius_m then 'na_obra' when dist-coalesce(p_accuracy,0)<=pr.radius_m then 'impreciso' else 'fora' end;
 end if;
 insert into public.ponto_punches(client_id,worker_id,project_id,kind,at,offline,lat,lng,accuracy_m,distance_m,location_status)
 values(p_client_id,uid,pid,p_kind,v_at,p_at is not null,round(p_lat,6),round(p_lng,6),least(round(p_accuracy),1000000)::integer,dist,loc);
 -- As coordenadas exatas são apagadas ao fim do prazo. Fica só se estava ou não na obra.
 keep:=greatest(1,least(365,coalesce((cfg->>'guardar_coordenadas_dias')::integer,30)));
 update public.ponto_punches set lat=null,lng=null,accuracy_m=null,distance_m=null where lat is not null and at<now()-make_interval(days=>keep);
 return private.ponto_state(uid);
end; $$;

-- 7. Funções usadas pelo escritório.
create function private.obras_require() returns void language plpgsql stable security definer set search_path='' as $$
begin if not private.obras_can_manage() then raise exception 'Não tem permissão para esta operação.' using errcode='42501';end if;end; $$;
revoke all on function private.obras_require() from public,anon,authenticated;
create function public.ponto_team(p_month date) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare d1 date:=date_trunc('month',p_month)::date; d2 date:=(date_trunc('month',p_month)+interval '1 month')::date; result jsonb;
begin
 perform private.obras_require();
 with seg as (select s.worker_id,s.project_id,s.location_status,private.ponto_minutes(s) mins,private.ponto_missing_exit(s) missing from private.ponto_segments s where s.day>=d1 and s.day<d2),
 adj as (select * from public.ponto_adjustments where day>=d1 and day<d2 and voided_at is null)
 select jsonb_build_object(
  'workers',coalesce((select jsonb_agg(jsonb_build_object('id',w.user_id,'name',w.name,'email',u.email,'company',w.company,'status',w.status,'informed_at',w.informed_at,
    'project_ids',coalesce((select jsonb_agg(project_id) from public.ponto_assignments where worker_id=w.user_id),'[]'::jsonb),
    'worked',coalesce((select round(sum(mins))::int from seg where worker_id=w.user_id),0),
    'adjusted',coalesce((select sum(minutes)::int from adj where worker_id=w.user_id),0),
    'missing',(select count(*) from seg where worker_id=w.user_id and missing),
    'outside',(select count(*) from seg where worker_id=w.user_id and location_status='fora'),
    'no_location',(select count(*) from seg where worker_id=w.user_id and location_status='sem_localizacao'),
    'now',private.ponto_state(w.user_id)) order by w.name) from public.ponto_workers w join public.users u on u.id=w.user_id),'[]'::jsonb),
  'projects',coalesce((select jsonb_agg(jsonb_build_object('project_id',project_id,'worker_id',worker_id,'minutes',minutes)) from
    (select project_id,worker_id,round(sum(m))::int minutes from (select project_id,worker_id,mins m from seg union all select project_id,worker_id,minutes from adj) x group by 1,2) y),'[]'::jsonb)) into result;
 return result;
end; $$;
create function public.ponto_worker_month(p_worker uuid,p_month date) returns jsonb language plpgsql stable security definer set search_path='' as $$
begin perform private.obras_require();return private.ponto_month(p_worker,p_month,true);end; $$;
create function public.ponto_set_worker(p_worker uuid,p_status text,p_name text default null,p_company text default null) returns void language plpgsql security definer set search_path='' as $$
declare r text;
begin
 perform private.obras_require();
 if p_status not in ('ativo','inativo') then raise exception 'Estado inválido.';end if;
 select role into r from public.users where id=p_worker;
 if not found or not exists(select 1 from public.ponto_workers where user_id=p_worker) then raise exception 'Trabalhador não encontrado.';end if;
 if p_status='ativo' and r='user' then update public.users set role='trabalhador' where id=p_worker;
 elsif p_status='inativo' and r='trabalhador' then update public.users set role='user' where id=p_worker;end if;
 update public.ponto_workers set status=p_status,name=coalesce(nullif(btrim(p_name),''),name),company=coalesce(nullif(btrim(p_company),''),company) where user_id=p_worker;
end; $$;
create function public.ponto_assign(p_project uuid,p_worker uuid,p_on boolean) returns void language plpgsql security definer set search_path='' as $$
begin
 perform private.obras_require();
 if p_on then insert into public.ponto_assignments(project_id,worker_id) values(p_project,p_worker) on conflict do nothing;
 else delete from public.ponto_assignments where project_id=p_project and worker_id=p_worker;end if;
end; $$;
create function public.ponto_adjust(p_worker uuid,p_project uuid,p_day date,p_minutes integer,p_reason text) returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid:=(select auth.uid()); day_total numeric;
begin
 perform private.obras_require();
 if uid=p_worker then raise exception 'Não pode acertar as suas próprias horas.' using errcode='42501';end if;
 if p_day>(now() at time zone 'Europe/Lisbon')::date then raise exception 'Não pode acertar horas de um dia futuro.';end if;
 if length(btrim(coalesce(p_reason,'')))<3 then raise exception 'Escreva o motivo do acerto.';end if;
 perform pg_advisory_xact_lock(hashtextextended(p_worker::text,20270101));
 select coalesce((select round(sum(private.ponto_minutes(s))) from private.ponto_segments s where s.worker_id=p_worker and s.day=p_day),0)
  +coalesce((select sum(minutes) from public.ponto_adjustments where worker_id=p_worker and day=p_day and voided_at is null),0) into day_total;
 if day_total+p_minutes<0 then raise exception 'Não pode retirar mais horas do que as desse dia.';end if;
 if day_total+p_minutes>1440 then raise exception 'O dia não pode passar de 24 horas.';end if;
 insert into public.ponto_adjustments(worker_id,project_id,day,minutes,reason,created_by) values(p_worker,p_project,p_day,p_minutes,btrim(p_reason),uid);
 return private.ponto_month(p_worker,p_day,true);
end; $$;
create function public.ponto_void_adjustment(p_id uuid) returns void language plpgsql security definer set search_path='' as $$
begin
 perform private.obras_require();
 if exists(select 1 from public.ponto_adjustments where id=p_id and worker_id=(select auth.uid())) then raise exception 'Não pode acertar as suas próprias horas.' using errcode='42501';end if;
 update public.ponto_adjustments set voided_at=now(),voided_by=(select auth.uid()) where id=p_id and voided_at is null;
end; $$;
do $$ declare f text; begin
 foreach f in array array['ponto_my_state()','ponto_my_month(date)','ponto_request_access(text)','ponto_ack_info()','ponto_punch(text,uuid,uuid,numeric,numeric,numeric,timestamptz)','ponto_team(date)','ponto_worker_month(uuid,date)','ponto_set_worker(uuid,text,text,text)','ponto_assign(uuid,uuid,boolean)','ponto_adjust(uuid,uuid,date,integer,text)','ponto_void_adjustment(uuid)'] loop
  execute 'revoke all on function public.'||f||' from public,anon';
  execute 'grant execute on function public.'||f||' to authenticated';
 end loop;
end $$;
