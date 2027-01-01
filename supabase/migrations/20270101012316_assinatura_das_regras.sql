-- O trabalhador lê as regras do Pica Ponto e assina com o dedo, uma vez por cada versão do texto.
-- Guarda-se o texto exato, quem assinou, a data e a hora do servidor e só o desenho da assinatura,
-- sem pressão nem velocidade do traço. Nada disto se altera depois.
create table public.ponto_signatures (
 id uuid default gen_random_uuid() primary key,
 worker_id uuid not null references public.ponto_workers(user_id) on delete restrict,
 name text not null,
 email text not null,
 company text,
 rules text not null,
 rules_version text not null,
 signature text not null check (length(signature) between 40 and 60000 and signature ~ '^M[ML0-9 ]+$'),
 signed_at timestamptz default now() not null
);
create index ponto_signatures_worker_idx on public.ponto_signatures(worker_id,signed_at);
alter table public.ponto_signatures enable row level security;
revoke all on public.ponto_signatures from anon,authenticated;
create function private.ponto_signature_locked() returns trigger language plpgsql set search_path='' as $$
begin raise exception 'As assinaturas não podem ser alteradas nem apagadas.';end; $$;
create trigger ponto_signature_locked before update or delete on public.ponto_signatures for each row execute function private.ponto_signature_locked();

-- Ao mudar este texto, todos os trabalhadores voltam a ler e a assinar. ** marca o que aparece a negrito.
create function private.ponto_rules(p_gps boolean,p_save boolean,p_days integer) returns text[] language sql immutable set search_path='' as $$
 select array_remove(array[
  'Carregue em **Entrar** quando chega à obra e em **Sair** quando vai embora. Nas pausas, carregue em **Pausa** e depois em **Voltar ao trabalho**.',
  'Se mudar de obra, saia de uma e entre na outra.',
  case when p_gps then '**Longe da obra não dá para entrar** nem para voltar da pausa. Fazer pausa e sair dá sempre.' end,
  case when p_save then 'Quando carrega num botão, fica registada a hora e o sítio onde está. O sítio exato é apagado ao fim de '||p_days||' dias.' else 'Quando carrega num botão, fica registada a hora.' end,
  case when p_gps and not p_save then '**O sítio onde está não sai do telemóvel.** O escritório só vê se estava na obra.' end,
  case when p_gps then '**Não é seguido.** Entre um botão e outro, ninguém sabe onde está.' end,
  case when p_gps then 'Se não autorizar a localização, pode picar o ponto na mesma. O escritório vê que ficou por confirmar.' end,
  'Sem internet também funciona. Fica guardado no telemóvel e segue depois.',
  case when p_gps then 'Serve para contar as suas horas e confirmar a obra. Só o escritório vê.' else 'Serve para contar as suas horas. Só o escritório vê.' end,
  'Se se enganar ou esquecer, avise o escritório. Em **As minhas horas** vê as horas e todos os acertos feitos.',
  '**A sua assinatura** fica guardada com este texto, o seu nome, a data e a hora. Aceita que ela serve de prova de que leu e aceitou estas regras, também em tribunal.'
 ],null);
$$;
create function private.ponto_rules_version(p_rules text[]) returns text language sql immutable set search_path='' as $$
 select encode(sha256(convert_to(array_to_string(p_rules,E'\n'),'UTF8')),'hex');
$$;
revoke all on function private.ponto_rules(boolean,boolean,integer),private.ponto_rules_version(text[]),private.ponto_signature_locked() from public,anon,authenticated;

create or replace function private.ponto_state(p_worker uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare w public.ponto_workers; l public.ponto_punches; open boolean; gps boolean; guardar boolean; dias integer; regras text[]; versao text; assinada timestamptz;
begin
 select coalesce((value->>'gps')::boolean,false),coalesce((value->>'guardar_coordenadas')::boolean,false),coalesce((value->>'guardar_coordenadas_dias')::integer,30) into gps,guardar,dias from public.crm_settings where key='pica_ponto';
 gps:=coalesce(gps,false);guardar:=coalesce(guardar,false);
 select * into w from public.ponto_workers where user_id=p_worker;
 if not found then return jsonb_build_object('status','nao_registado');end if;
 if w.status<>'ativo' then return jsonb_build_object('status',w.status,'name',w.name);end if;
 regras:=private.ponto_rules(gps,gps and guardar,dias);versao:=private.ponto_rules_version(regras);
 select max(signed_at) into assinada from public.ponto_signatures where worker_id=p_worker and rules_version=versao;
 select * into l from public.ponto_punches where worker_id=p_worker order by at desc,seq desc limit 1;
 open:=l.id is not null and l.kind<>'saida' and l.at>now()-interval '16 hours';
 return jsonb_build_object('status','ativo','name',w.name,'informed',assinada is not null,'signed_at',assinada,'rules',to_jsonb(regras),'rules_version',versao,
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

create function public.ponto_sign_rules(p_version text,p_signature text) returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid:=(select auth.uid()); s jsonb;
begin
 if uid is null then raise exception 'Entre primeiro na sua conta.' using errcode='42501';end if;
 perform pg_advisory_xact_lock(hashtextextended(uid::text,20270101));
 s:=private.ponto_state(uid);
 if s->>'status'<>'ativo' then raise exception 'A sua conta ainda não está ativa. Fale com o escritório.' using errcode='42501';end if;
 if (s->>'informed')::boolean then return s;end if;
 -- Só se assina o texto que esteve no ecrã.
 if p_version is distinct from s->>'rules_version' then raise exception 'As regras mudaram. Leia-as outra vez e assine.';end if;
 if coalesce(p_signature,'') !~ '^M[ML0-9 ]+$' or length(p_signature) not between 40 and 60000 then raise exception 'Assine com o dedo dentro do quadro.';end if;
 insert into public.ponto_signatures(worker_id,name,email,company,rules,rules_version,signature)
 select uid,w.name,u.email,w.company,array_to_string(private_rules.r,E'\n'),p_version,p_signature
 from public.ponto_workers w join public.users u on u.id=w.user_id,
  lateral (select array_agg(value order by ordinality) r from jsonb_array_elements_text(s->'rules') with ordinality) private_rules
 where w.user_id=uid;
 update public.ponto_workers set informed_at=now() where user_id=uid;
 return private.ponto_state(uid);
end; $$;
create function public.ponto_worker_signatures(p_worker uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 perform private.obras_require();
 return coalesce((select jsonb_agg(to_jsonb(s) order by s.signed_at desc) from public.ponto_signatures s where s.worker_id=p_worker),'[]'::jsonb);
end; $$;
revoke all on function public.ponto_sign_rules(text,text),public.ponto_worker_signatures(uuid) from public,anon;
grant execute on function public.ponto_sign_rules(text,text),public.ponto_worker_signatures(uuid) to authenticated;
-- O antigo "Percebi", sem assinatura, deixa de contar.
revoke all on function public.ponto_ack_info() from authenticated;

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
    'now',private.ponto_state(w.user_id)-'rules'-'projects') order by w.name) from public.ponto_workers w join public.users u on u.id=w.user_id),'[]'::jsonb),
  'projects',coalesce((select jsonb_agg(jsonb_build_object('project_id',project_id,'worker_id',worker_id,'minutes',minutes)) from
    (select project_id,worker_id,round(sum(m))::int minutes from (select project_id,worker_id,mins m from seg union all select project_id,worker_id,minutes from adj) x group by 1,2) y),'[]'::jsonb)) into result;
 return result;
end; $$;

-- As regras prometem apagar o sítio exato ao fim do prazo: limpeza diária, mesmo que ninguém pique o ponto.
create function private.ponto_purge_coordinates() returns integer language plpgsql security definer set search_path='' as $$
declare n integer;
begin
 update public.ponto_punches set lat=null,lng=null,accuracy_m=null,distance_m=null
 where lat is not null and at<now()-make_interval(days=>greatest(1,least(365,coalesce((select (value->>'guardar_coordenadas_dias')::integer from public.crm_settings where key='pica_ponto'),30))));
 get diagnostics n=row_count;return n;
end; $$;
revoke all on function private.ponto_purge_coordinates() from public,anon,authenticated;
