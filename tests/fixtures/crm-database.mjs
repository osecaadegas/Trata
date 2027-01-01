import { PGlite } from "@electric-sql/pglite";
import fs from "node:fs";
const ADMIN = "00000000-0000-4000-8000-000000000001";
const SELLER = "00000000-0000-4000-8000-000000000002";
const CUSTOMER = "00000000-0000-4000-8000-000000000003";
const PROPERTY = "00000000-0000-4000-8000-000000000004";
export const fixture = `
create role anon;create role authenticated;create role service_role bypassrls;
create schema auth;create schema storage;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
create function auth.role() returns text language sql stable as $$ select nullif(current_setting('request.jwt.claim.role',true),'') $$;
grant usage on schema public,auth,storage to anon,authenticated,service_role;
grant execute on all functions in schema auth to anon,authenticated,service_role;
create table public.users(id uuid primary key,email text not null unique,name text,phone text,role text default 'user',avatar_url text,created_at timestamptz default now(),updated_at timestamptz default now());
insert into public.users(id,email,name,role) values('${ADMIN}','admin@example.test','Admin','admin'),('${SELLER}','seller@example.test','Seller','seller'),('${CUSTOMER}','customer@example.test','Customer','user');
grant select,insert,update on public.users to authenticated;
grant select on public.users to anon;
create policy "Users can update own data" on public.users for update to authenticated using(auth.uid()=id) with check(auth.uid()=id);
create policy "Full update for admins and configurators on users" on public.users for update using((exists(select 1 from public.users u where u.id=auth.uid() and u.role in ('admin','configurador','configurator'))) or id=auth.uid());
create policy "Anyone can read users" on public.users for select using(true);
create policy "Anyone authenticated can read users" on public.users for select to authenticated using(true);
create policy "Users can insert own data" on public.users for insert to authenticated with check(auth.uid()=id);
create table public.properties(id uuid primary key default gen_random_uuid(),title text not null,description text,location text,neighborhood text,price numeric,price_type text default 'sale',property_type text,condition text default 'new',bedrooms integer,bathrooms integer,area_sqm integer,lot_area_sqm integer,year_built integer,energy_rating text,features text[],images text[],virtual_tour_url text,video_url text,status text default 'available',featured boolean default false,created_by uuid references public.users(id),seller_id uuid references public.users(id),created_at timestamptz default now(),updated_at timestamptz default now());
alter table public.properties enable row level security;
grant select,insert,update,delete on public.properties to anon,authenticated;
create policy "Anyone can view properties" on public.properties for select to anon,authenticated using(true);
insert into public.properties(id,title,location,price,property_type,seller_id) values('${PROPERTY}','Existing property','Braga',200000,'house','${SELLER}');
create table public.messages(id uuid primary key default gen_random_uuid(),name text,email text,phone text,subject text,message text,property_id uuid,property_title text,status text default 'unread',assigned_to uuid,notes text,created_at timestamptz default now(),updated_at timestamptz default now());
create table public.inquiries(id uuid primary key default gen_random_uuid(),name text,email text,phone text,property_id uuid,property_title text,message text,inquiry_type text,status text default 'new',assigned_agent_id uuid,preferred_contact text,preferred_time text,marketing_consent boolean default false,source text default 'website',utm_campaign text,created_at timestamptz default now(),updated_at timestamptz default now());
create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text,name text);
alter table storage.objects enable row level security;
grant select,insert,update,delete on storage.objects to anon,authenticated;
`;
const migrationFile = fs
  .readdirSync(new URL("../../supabase/migrations/", import.meta.url))
  .find((f) => f.endsWith("_integrate_trata_crm.sql"));
export const migration = fs.readFileSync(
  new URL("../../supabase/migrations/" + migrationFile, import.meta.url),
  "utf8",
);
export async function setup() {
  const db = new PGlite();
  await db.exec(fixture);
  await db.exec(migration);
  for (const suffix of ['_add_inquiry_privacy_consent.sql', '_hydrate_web_leads_and_sales_alerts.sql', '_projetos_e_pica_ponto.sql', '_proteger_contas.sql', '_contactos_publicos_so_de_vendedores.sql', '_corrigir_alteracao_de_contas.sql', '_trabalhador_escolhe_a_obra.sql', '_assinatura_das_regras.sql']) {
    const file = fs.readdirSync(new URL('../../supabase/migrations/', import.meta.url)).find(f => f.endsWith(suffix));
    if (file) await db.exec(fs.readFileSync(new URL('../../supabase/migrations/' + file, import.meta.url), 'utf8'));
  }
  return db;
}
