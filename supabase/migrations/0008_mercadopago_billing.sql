-- Cobrança pelo Mercado Pago (Checkout Pro + Split de Pagamentos 1:1).
-- Cada professor conecta a conta Mercado Pago dele (OAuth); a venda é feita em nome dele
-- e a comissão da plataforma (marketplace_fee) cai na conta da plataforma automaticamente.

-- 0) Curso gravado é sempre compra única com acesso vitalício (não existe mais curso mensal).
update public.courses set billing = 'one_time' where billing <> 'one_time';
alter table public.courses alter column billing set default 'one_time';
alter table public.courses add constraint courses_lifetime_access check (billing = 'one_time');

-- 1) Matrículas passam a aceitar o Mercado Pago.
alter table public.enrollments drop constraint if exists enrollments_provider_check;
alter table public.enrollments
  add constraint enrollments_provider_check check (provider in ('stripe', 'manual', 'mercadopago'));

alter table public.enrollments
  add column mp_preference_id text,
  add column checkout_url text,
  -- Prazo do acesso (reservado para planos futuros). Vazio = acesso vitalício, que é o caso dos cursos.
  add column paid_until timestamptz;

create or replace function public.has_course_access(p_course uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
           select 1 from public.courses c
           where c.id = p_course
             and (c.teacher_id = auth.uid() or (c.published and c.price_cents = 0))
         )
      or exists (
           select 1 from public.enrollments e
           where e.course_id = p_course and e.user_id = auth.uid() and e.status = 'active'
             and (e.paid_until is null or e.paid_until > now())
         );
$$;
revoke execute on function public.has_course_access(uuid) from public, anon;
grant execute on function public.has_course_access(uuid) to authenticated;

-- 2) Conta Mercado Pago conectada de cada professor.
-- Guarda os tokens do OAuth: sem nenhuma política, só o servidor (service role) lê e escreve.
create table public.mercadopago_accounts (
  teacher_id uuid primary key references public.profiles (id) on delete cascade,
  mp_user_id text not null,
  access_token text not null,
  refresh_token text,
  public_key text,
  live_mode boolean not null default true,
  expires_at timestamptz not null,
  connected_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.mercadopago_accounts enable row level security;
revoke all on public.mercadopago_accounts from anon, authenticated;

create trigger mercadopago_accounts_touch
  before update on public.mercadopago_accounts
  for each row execute function public.touch_updated_at();

-- 3) Vendas aprovadas (uma linha por pagamento), para o relatório de recebimentos.
create table public.sales (
  id uuid primary key default gen_random_uuid(),
  mp_payment_id text not null unique,
  course_id uuid references public.courses (id) on delete set null,
  teacher_id uuid references public.profiles (id) on delete set null,
  student_id uuid references public.profiles (id) on delete set null,
  course_title text not null,
  payment_method text,
  value_cents integer not null,
  mp_fee_cents integer not null default 0,
  platform_cents integer not null default 0,
  teacher_cents integer not null,
  status text not null default 'paid' check (status in ('paid', 'refunded')),
  paid_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index sales_teacher_idx on public.sales (teacher_id, paid_at desc);
alter table public.sales enable row level security;
create policy "sales: professor vê as suas vendas" on public.sales
  for select to authenticated using (teacher_id = auth.uid());
