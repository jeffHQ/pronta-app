-- Esquema de la base de datos de PRONTA.
-- Ejecútalo una vez en Supabase > SQL Editor.

-- 1. Administradores: solo los usuarios listados aquí pueden ver y editar clientes.
create table if not exists public.administradores (
  user_id uuid primary key references auth.users (id) on delete cascade,
  creado_en timestamptz not null default now()
);

alter table public.administradores enable row level security;

create or replace function public.es_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.administradores where user_id = auth.uid());
$$;

drop policy if exists "admin ve su registro" on public.administradores;
create policy "admin ve su registro" on public.administradores
  for select to authenticated using (user_id = auth.uid());

-- 2. Clientes: datos que se repiten en los formatos de SUCAMEC.
create table if not exists public.clientes (
  id uuid primary key default gen_random_uuid(),
  tipo_documento text not null default 'DNI' check (tipo_documento in ('DNI', 'CE', 'RUC')),
  numero_documento text not null unique,
  primer_apellido text,
  segundo_apellido text,
  nombres text not null,
  fecha_nacimiento date,
  ruc text,
  razon_social text,
  direccion text,
  referencias text,
  distrito text,
  provincia text,
  region text,
  telefono_fijo text,
  celular text,
  correo text,
  fecha_vencimiento date, -- vencimiento de la licencia de arma
  clave_sel text, -- clave del portal SEL de SUCAMEC (solo administradores, por RLS)
  notas text,
  -- Datos adicionales que usen otros formatos (licencias, armas, etc.) sin cambiar el esquema.
  extra jsonb not null default '{}'::jsonb,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);

-- Por si la tabla se creó con una versión anterior de este archivo:
alter table public.clientes add column if not exists fecha_vencimiento date;
alter table public.clientes add column if not exists notas text;
alter table public.clientes alter column primer_apellido drop not null;
alter table public.clientes add column if not exists clave_sel text;
alter table public.clientes drop constraint if exists clientes_tipo_documento_check;
alter table public.clientes add constraint clientes_tipo_documento_check
  check (tipo_documento in ('DNI', 'CE', 'RUC'));

create index if not exists clientes_busqueda_idx on public.clientes
  using gin (to_tsvector('simple',
    coalesce(numero_documento, '') || ' ' || coalesce(primer_apellido, '') || ' ' ||
    coalesce(segundo_apellido, '') || ' ' || coalesce(nombres, '')));

create or replace function public.tocar_actualizado_en()
returns trigger language plpgsql as $$
begin
  new.actualizado_en = now();
  return new;
end;
$$;

drop trigger if exists clientes_actualizado_en on public.clientes;
create trigger clientes_actualizado_en
  before update on public.clientes
  for each row execute function public.tocar_actualizado_en();

alter table public.clientes enable row level security;

drop policy if exists "admins gestionan clientes" on public.clientes;
create policy "admins gestionan clientes" on public.clientes
  for all to authenticated
  using (public.es_admin())
  with check (public.es_admin());

-- 3. Después de crear tu usuario en Authentication > Users, hazlo administrador:
-- insert into public.administradores (user_id)
--   select id from auth.users where email = 'tu-correo@ejemplo.com';
