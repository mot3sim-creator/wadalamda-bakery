-- مخطط تأسيسي لقاعدة بيانات مخبز ودالعمدة.
-- نفّذ هذا الملف في Supabase SQL Editor بعد إنشاء مشروعك.
create extension if not exists pgcrypto;

create table if not exists public.sales (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references auth.users(id),
  quantity numeric(14,2) not null check (quantity >= 0),
  unit_price numeric(14,2) not null check (unit_price >= 0),
  sale_date date not null default current_date,
  created_at timestamptz not null default now()
);

alter table public.sales enable row level security;

-- مبدئياً: المستخدم المسجل يستطيع مشاهدة وإضافة سجلاته فقط.
drop policy if exists "users read own sales" on public.sales;
create policy "users read own sales" on public.sales
for select to authenticated using (created_by = auth.uid());

drop policy if exists "users insert own sales" on public.sales;
create policy "users insert own sales" on public.sales
for insert to authenticated with check (created_by = auth.uid());

-- جداول المرحلة التالية:
create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references auth.users(id),
  category text not null,
  amount numeric(14,2) not null check (amount >= 0),
  expense_date date not null default current_date,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.flour_movements (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references auth.users(id),
  movement_type text not null check (movement_type in ('opening','purchase','used','adjustment')),
  bags numeric(14,2) not null check (bags >= 0),
  movement_date date not null default current_date,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.purchases (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references auth.users(id),
  item_name text not null,
  quantity numeric(14,2) not null default 0,
  total_amount numeric(14,2) not null check (total_amount >= 0),
  purchase_date date not null default current_date,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.cheques (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references auth.users(id),
  cheque_number text,
  bank_name text,
  amount numeric(14,2) not null check (amount >= 0),
  due_date date,
  period_type text not null check (period_type in ('daily','monthly')),
  status text not null default 'pending',
  notes text,
  created_at timestamptz not null default now()
);

-- تنبيه أمني: لا تفتح صلاحيات الجداول للعامة.
-- قبل الاستخدام الفعلي، أضف سياسات RLS مناسبة لكل جدول،
-- وأنشئ آلية دخول العامل عبر Edge Function آمنة؛ لا تخزّن PIN كنص مكشوف.
