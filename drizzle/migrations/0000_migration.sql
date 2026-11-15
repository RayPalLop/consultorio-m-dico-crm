create type public.app_role as enum ('admin','medico','recepcion');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text,
  created_at timestamptz not null default now()
);
grant select, insert, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role app_role not null,
  unique (user_id, role)
);
grant select, insert, delete on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

create or replace function public.is_staff(_user_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id)
$$;

create policy "staff read profiles" on public.profiles for select to authenticated using (public.is_staff(auth.uid()) or id = auth.uid());
create policy "own profile update" on public.profiles for update to authenticated using (id = auth.uid());
create policy "read roles" on public.user_roles for select to authenticated using (user_id = auth.uid() or public.has_role(auth.uid(),'admin'));
create policy "admin insert roles" on public.user_roles for insert to authenticated with check (public.has_role(auth.uid(),'admin'));
create policy "admin delete roles" on public.user_roles for delete to authenticated using (public.has_role(auth.uid(),'admin'));

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, email)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''), new.email);
  if not exists (select 1 from public.user_roles where role = 'admin') then
    insert into public.user_roles (user_id, role) values (new.id, 'admin');
  end if;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create table public.patients (
  id uuid primary key default gen_random_uuid(),
  first_name text not null,
  last_name text not null,
  document_id text,
  birth_date date,
  sex text,
  phone text,
  email text,
  address text,
  insurance text,
  allergies text,
  medical_history text,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.patients to authenticated;
grant all on public.patients to service_role;
alter table public.patients enable row level security;
create policy "staff all patients" on public.patients for all to authenticated using (public.is_staff(auth.uid())) with check (public.is_staff(auth.uid()));

create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients(id) on delete cascade,
  doctor_id uuid not null references public.profiles(id),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  reason text,
  status text not null default 'programada' check (status in ('programada','confirmada','atendida','cancelada')),
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.appointments to authenticated;
grant all on public.appointments to service_role;
alter table public.appointments enable row level security;
create policy "staff all appointments" on public.appointments for all to authenticated using (public.is_staff(auth.uid())) with check (public.is_staff(auth.uid()));

create table public.consultations (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients(id) on delete cascade,
  doctor_id uuid not null references public.profiles(id),
  appointment_id uuid references public.appointments(id) on delete set null,
  reason text,
  vitals jsonb not null default '{}'::jsonb,
  diagnosis text,
  treatment text,
  prescription text,
  notes text,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.consultations to authenticated;
grant all on public.consultations to service_role;
alter table public.consultations enable row level security;
create policy "clinical read" on public.consultations for select to authenticated using (public.has_role(auth.uid(),'admin') or public.has_role(auth.uid(),'medico'));
create policy "doctor insert" on public.consultations for insert to authenticated with check ((public.has_role(auth.uid(),'medico') or public.has_role(auth.uid(),'admin')) and doctor_id = auth.uid());
create policy "doctor update own" on public.consultations for update to authenticated using (doctor_id = auth.uid() or public.has_role(auth.uid(),'admin'));
create policy "admin delete consult" on public.consultations for delete to authenticated using (public.has_role(auth.uid(),'admin'));

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients(id) on delete cascade,
  appointment_id uuid references public.appointments(id) on delete set null,
  concept text not null default 'Consulta',
  amount numeric(10,2) not null check (amount >= 0),
  method text not null default 'efectivo' check (method in ('efectivo','tarjeta','transferencia')),
  status text not null default 'pendiente' check (status in ('pagado','pendiente')),
  paid_at timestamptz,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.payments to authenticated;
grant all on public.payments to service_role;
alter table public.payments enable row level security;
create policy "staff read payments" on public.payments for select to authenticated using (public.is_staff(auth.uid()));
create policy "billing write" on public.payments for insert to authenticated with check (public.has_role(auth.uid(),'admin') or public.has_role(auth.uid(),'recepcion'));
create policy "billing update" on public.payments for update to authenticated using (public.has_role(auth.uid(),'admin') or public.has_role(auth.uid(),'recepcion'));
create policy "admin delete payments" on public.payments for delete to authenticated using (public.has_role(auth.uid(),'admin'));