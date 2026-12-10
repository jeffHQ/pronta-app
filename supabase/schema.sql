-- Esquema de la base de datos de PRONTA.
-- Ejecútalo en Supabase > SQL Editor. Se puede volver a ejecutar sin perder datos.

-- 1. Administradores: solo estas cuentas (ingreso con Google) pueden ver y editar clientes.
--    Cualquier otra cuenta de Google puede iniciar sesión, pero no verá ningún dato y la app la expulsa.

-- (Versión anterior de este archivo usaba user_id; se reemplaza por correo.)
do $$ begin
  if exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'administradores' and column_name = 'user_id') then
    drop table public.administradores cascade;
  end if;
end $$;

create table if not exists public.administradores (
  correo text primary key check (correo = lower(correo)),
  creado_en timestamptz not null default now()
);

alter table public.administradores enable row level security; -- sin políticas: nadie la lee desde la app

insert into public.administradores (correo) values
  ('pronta.peru@gmail.com'),
  ('jeffry.hilario@utec.edu.pe')
on conflict do nothing;

-- Para agregar o quitar administradores:
--   insert into public.administradores (correo) values ('nuevo@gmail.com');
--   delete from public.administradores where correo = 'nuevo@gmail.com';

create or replace function public.es_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.administradores
    where correo = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

revoke all on function public.es_admin() from public, anon;
grant execute on function public.es_admin() to authenticated;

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


-- Permisos de tabla (las filas las sigue filtrando la política RLS de arriba).
revoke all on public.clientes from anon;
grant select, insert, update, delete on public.clientes to authenticated;
