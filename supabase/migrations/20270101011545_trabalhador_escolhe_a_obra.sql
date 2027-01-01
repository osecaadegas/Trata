-- O trabalhador escolhe a obra ao picar: aparecem-lhe todas as obras em curso, sem atribuições feitas pelo escritório.
-- Com a localização ligada, longe da obra não se marca entrada nem regresso da pausa.
-- crm_settings.pica_ponto: gps (confirmar o local) e guardar_coordenadas (guardar também o ponto exato).
-- ponto_assignments e ponto_assign ficam sem uso.
update public.crm_settings set value=value||'{"guardar_coordenadas":false}' where key='pica_ponto' and not value ? 'guardar_coordenadas';
create or replace trigger ponto_gps_notice after update on public.crm_settings for each row
 when (new.key='pica_ponto' and ((coalesce(new.value->>'gps','')='true' and coalesce(old.value->>'gps','')<>'true')
  or (coalesce(new.value->>'guardar_coordenadas','')='true' and coalesce(old.value->>'guardar_coordenadas','')<>'true'))) execute function private.ponto_gps_notice();

create or replace function private.ponto_state(p_worker uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare w public.ponto_workers; l public.ponto_punches; open boolean; gps boolean; guardar boolean;
begin
 select coalesce((value->>'gps')::boolean,false),coalesce((value->>'guardar_coordenadas')::boolean,false) into gps,guardar from public.crm_settings where key='pica_ponto';
 gps:=coalesce(gps,false);guardar:=coalesce(guardar,false);
 select * into w from public.ponto_workers where user_id=p_worker;
 if not found then return jsonb_build_object('status','nao_registado');end if;
 if w.status<>'ativo' then return jsonb_build_object('status',w.status,'name',w.name);end if;
 select * into l from public.ponto_punches where worker_id=p_worker order by at desc,seq desc limit 1;
 open:=l.id is not null and l.kind<>'saida' and l.at>now()-interval '16 hours';
 return jsonb_build_object('status','ativo','name',w.name,'informed',w.informed_at is not null,
  'gps',gps,
  'state',case when not open then 'fora' when l.kind='pausa' then 'pausa' else 'a_trabalhar' end,
  'last_at',l.at,'project_id',case when open then l.project_id end,
  'project',case when open then (select name from public.crm_projects where id=l.project_id) end,
  'forgot_exit',l.id is not null and l.kind<>'saida' and not open,
  'guardar',gps and guardar,
  'projects',coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'name',p.name,'address',p.address)
    || case when gps then jsonb_build_object('lat',p.latitude,'lng',p.longitude,'radius_m',p.radius_m) else '{}'::jsonb end order by p.name)
    from public.crm_projects p where p.status='em_curso'),'[]'::jsonb));
end; $$;

drop function public.ponto_punch(text,uuid,uuid,numeric,numeric,numeric,timestamptz);
create function public.ponto_punch(p_kind text,p_client_id uuid,p_project_id uuid default null,p_lat numeric default null,p_lng numeric default null,p_accuracy numeric default null,p_at timestamptz default null,p_location text default null) returns jsonb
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
  select count(*),(array_agg(p.id))[1] into n,pid from public.crm_projects p
   where p.status='em_curso' and (p_project_id is null or p.id=p_project_id);
  if n=0 then raise exception 'Esta obra não está em curso. Fale com o escritório.';end if;
  if n>1 then raise exception 'Escolha a obra.';end if;
 else pid:=l.project_id;end if;
 select * into pr from public.crm_projects where id=pid;
 select value into cfg from public.crm_settings where key='pica_ponto';
 if not coalesce((cfg->>'gps')::boolean,false) then
  loc:='desligada';p_lat:=null;p_lng:=null;p_accuracy:=null;
 elsif not coalesce((cfg->>'guardar_coordenadas')::boolean,false) then
  -- A distância é vista no telemóvel. Aqui só chega o resultado, e coordenadas enviadas por engano são ignoradas.
  loc:=case when pr.latitude is null then 'obra_sem_morada' when p_location in ('na_obra','fora','impreciso') then p_location else 'sem_localizacao' end;
  p_lat:=null;p_lng:=null;p_accuracy:=null;
 elsif p_lat is null or p_lng is null or p_lat not between -90 and 90 or p_lng not between -180 and 180 then
  loc:='sem_localizacao';p_lat:=null;p_lng:=null;p_accuracy:=null;
 elsif pr.latitude is null then loc:='obra_sem_morada';
 else
  dist:=private.ponto_distance_m(p_lat,p_lng,pr.latitude,pr.longitude);
  -- Se a margem de erro do GPS puder explicar a distância, não se acusa ninguém de estar fora.
  loc:=case when dist<=pr.radius_m then 'na_obra' when dist-coalesce(p_accuracy,0)<=pr.radius_m then 'impreciso' else 'fora' end;
 end if;
 -- Longe da obra não se começa a trabalhar. Pausa e saída passam sempre, para ninguém ficar com horas abertas.
 if loc='fora' and p_kind in ('entrada','retoma') then raise exception 'Está longe desta obra. Vá até à obra e tente outra vez.';end if;
 insert into public.ponto_punches(client_id,worker_id,project_id,kind,at,offline,lat,lng,accuracy_m,distance_m,location_status)
 values(p_client_id,uid,pid,p_kind,v_at,p_at is not null,round(p_lat,6),round(p_lng,6),least(round(p_accuracy),1000000)::integer,dist,loc);
 -- As coordenadas exatas são apagadas ao fim do prazo. Fica só se estava ou não na obra.
 keep:=greatest(1,least(365,coalesce((cfg->>'guardar_coordenadas_dias')::integer,30)));
 update public.ponto_punches set lat=null,lng=null,accuracy_m=null,distance_m=null where lat is not null and at<now()-make_interval(days=>keep);
 return private.ponto_state(uid);
end; $$;
revoke all on function public.ponto_punch(text,uuid,uuid,numeric,numeric,numeric,timestamptz,text) from public,anon;
grant execute on function public.ponto_punch(text,uuid,uuid,numeric,numeric,numeric,timestamptz,text) to authenticated;

create or replace function public.ponto_team(p_month date) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare d1 date:=date_trunc('month',p_month)::date; d2 date:=(date_trunc('month',p_month)+interval '1 month')::date; result jsonb;
begin
 perform private.obras_require();
 with seg as (select s.worker_id,s.project_id,s.location_status,s.kind,private.ponto_minutes(s) mins,private.ponto_missing_exit(s) missing from private.ponto_segments s where s.day>=d1 and s.day<d2),
 adj as (select * from public.ponto_adjustments where day>=d1 and day<d2 and voided_at is null)
 select jsonb_build_object(
  'workers',coalesce((select jsonb_agg(jsonb_build_object('id',w.user_id,'name',w.name,'email',u.email,'company',w.company,'status',w.status,'informed_at',w.informed_at,
    'project_ids',coalesce((select jsonb_agg(project_id) from public.ponto_assignments where worker_id=w.user_id),'[]'::jsonb),
    'worked',coalesce((select round(sum(mins))::int from seg where worker_id=w.user_id),0),
    'adjusted',coalesce((select sum(minutes)::int from adj where worker_id=w.user_id),0),
    'missing',(select count(*) from seg where worker_id=w.user_id and missing),
    'outside',(select count(*) from seg where worker_id=w.user_id and location_status='fora' and kind<>'pausa'),
    'no_location',(select count(*) from seg where worker_id=w.user_id and location_status='sem_localizacao'),
    'now',private.ponto_state(w.user_id)) order by w.name) from public.ponto_workers w join public.users u on u.id=w.user_id),'[]'::jsonb),
  'projects',coalesce((select jsonb_agg(jsonb_build_object('project_id',project_id,'worker_id',worker_id,'minutes',minutes)) from
    (select project_id,worker_id,round(sum(m))::int minutes from (select project_id,worker_id,mins m from seg union all select project_id,worker_id,minutes from adj) x group by 1,2) y),'[]'::jsonb)) into result;
 return result;
end; $$;
