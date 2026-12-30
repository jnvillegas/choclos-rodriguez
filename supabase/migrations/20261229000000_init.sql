-- Choclos Rodríguez: esquema inicial MVP
-- Ejecutar en el SQL Editor de Supabase (project -> SQL Editor -> New query)

create extension if not exists pgcrypto;

-- Usuarios/kits de perfil ---------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null default '',
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.email, '')
  )
  on conflict (id) do update
    set full_name = excluded.full_name,
        email = excluded.email;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Temporadas (por disponibilidad real de choclo, ej. 26/27) ------------------
create table if not exists public.seasons (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  start_date date,
  end_date date,
  is_active boolean not null default false,
  created_at timestamptz not null default now()
);

create unique index if not exists seasons_single_active
  on public.seasons (is_active) where is_active = true;

-- Parámetros ajustables ------------------------------------------------------
create table if not exists public.settings (
  id integer primary key check (id = 1),
  packaging_cost numeric(12, 2) not null default 0 check (packaging_cost >= 0),
  updated_at timestamptz not null default now()
);

insert into public.settings (id, packaging_cost)
values (1, 0)
on conflict (id) do nothing;

-- Ingreso de materia prima (chacra -> emprendimiento) ------------------------
-- Choclo: unidad / docena / centena -> cantidad_base = choclos individuales
-- Zapallo: kg -> cantidad_base = kg
create table if not exists public.ingresos (
  id uuid primary key default gen_random_uuid(),
  season_id uuid not null references public.seasons(id),
  fecha date not null,
  producto text not null check (producto in ('choclo', 'zapallo')),
  cantidad numeric(12, 2) not null check (cantidad > 0),
  unidad text not null check (unidad in ('unidad', 'docena', 'centena', 'kg')),
  cantidad_base numeric(12, 2) not null check (cantidad_base > 0),
  precio_unitario numeric(12, 2) not null check (precio_unitario >= 0),
  costo_total numeric(12, 2) not null check (costo_total >= 0),
  costo_unitario_base numeric(14, 4) not null check (costo_unitario_base >= 0),
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  constraint ingresos_producto_unidad check (
    (producto = 'choclo' and unidad in ('unidad', 'docena', 'centena')) or
    (producto = 'zapallo' and unidad = 'kg')
  )
);

create index if not exists ingresos_season_fecha_idx on public.ingresos (season_id, fecha);

-- Producción (choclo entero -> bandejas de rallado de 1 kg) ------------------
create table if not exists public.producciones (
  id uuid primary key default gen_random_uuid(),
  season_id uuid not null references public.seasons(id),
  fecha date not null,
  choclos_usados integer not null check (choclos_usados > 0),
  bandejas_obtenidas integer not null check (bandejas_obtenidas > 0),
  costo_choclo_unitario numeric(14, 4) not null default 0,
  costo_materia_prima numeric(12, 2) not null default 0,
  costo_por_bandeja numeric(14, 4) not null default 0,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create index if not exists producciones_season_fecha_idx on public.producciones (season_id, fecha);

-- Venta (entero / rallado / combo con composición variable) ------------------
create table if not exists public.ventas (
  id uuid primary key default gen_random_uuid(),
  season_id uuid not null references public.seasons(id),
  fecha date not null,
  tipo text not null check (tipo in ('entero', 'rallado', 'combo')),
  cantidad numeric(12, 2) not null check (cantidad > 0),
  unidad text not null check (unidad in ('unidad', 'docena', 'centena', 'bandeja', 'combo')),
  cliente text,
  precio_unitario numeric(12, 2) not null check (precio_unitario >= 0),
  total numeric(12, 2) not null check (total >= 0),
  costo_total numeric(12, 2) not null default 0 check (costo_total >= 0),
  ganancia numeric(12, 2) not null default 0,
  costo_envio numeric(12, 2) not null default 0 check (costo_envio >= 0),
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create index if not exists ventas_season_fecha_idx on public.ventas (season_id, fecha);

-- Componentes consumidos por cada venta (para stock y costo al vender) -------
create table if not exists public.venta_items (
  id uuid primary key default gen_random_uuid(),
  venta_id uuid not null references public.ventas(id) on delete cascade,
  producto text not null check (producto in ('choclo', 'rallado', 'zapallo')),
  cantidad_base numeric(12, 2) not null check (cantidad_base > 0),
  costo_unitario numeric(14, 4) not null default 0,
  costo_linea numeric(12, 2) not null default 0
);

create index if not exists venta_items_venta_idx on public.venta_items (venta_id);

-- Seguridad: los 3 usuarios de confianza acceden a todo; sin roles por ahora --
alter table public.profiles enable row level security;
alter table public.seasons enable row level security;
alter table public.settings enable row level security;
alter table public.ingresos enable row level security;
alter table public.producciones enable row level security;
alter table public.ventas enable row level security;
alter table public.venta_items enable row level security;

drop policy if exists "authenticated_all" on public.seasons;
create policy "authenticated_all" on public.seasons
  for all to authenticated using (true) with check (true);

drop policy if exists "authenticated_all" on public.settings;
create policy "authenticated_all" on public.settings
  for all to authenticated using (true) with check (true);

drop policy if exists "authenticated_all" on public.ingresos;
create policy "authenticated_all" on public.ingresos
  for all to authenticated using (true) with check (true);

drop policy if exists "authenticated_all" on public.producciones;
create policy "authenticated_all" on public.producciones
  for all to authenticated using (true) with check (true);

drop policy if exists "authenticated_all" on public.ventas;
create policy "authenticated_all" on public.ventas
  for all to authenticated using (true) with check (true);

drop policy if exists "authenticated_all" on public.venta_items;
create policy "authenticated_all" on public.venta_items
  for all to authenticated using (true) with check (true);

drop policy if exists "authenticated_read_profiles" on public.profiles;
create policy "authenticated_read_profiles" on public.profiles
  for select to authenticated using (true);
