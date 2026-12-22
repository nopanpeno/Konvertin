-- Skema billing Midtrans untuk mode Supabase. Jalankan di SQL Editor setelah schema.sql.
-- Aman dijalankan ulang. Tulisan ke tabel billing hanya lewat Edge Function (service role).

create table if not exists public.plans (
  plan_id text primary key,
  name text not null check (char_length(name) between 1 and 80),
  interval text not null check (interval in ('month', 'year')),
  price integer not null check (price >= 0),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.subscriptions (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_id text not null references public.plans(plan_id),
  status text not null check (status in ('pending', 'active', 'expired', 'failed', 'cancelled')),
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists subscriptions_user_status on public.subscriptions(user_id, status);

create table if not exists public.payments (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  subscription_id bigint references public.subscriptions(id) on delete set null,
  order_id text not null unique,
  amount integer not null check (amount > 0),
  currency text not null default 'IDR',
  status text not null check (status in ('pending', 'paid', 'failed', 'expired', 'cancelled')),
  provider text not null default 'midtrans',
  snap_token text,
  redirect_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.plans enable row level security;
alter table public.subscriptions enable row level security;
alter table public.payments enable row level security;

-- Paket boleh dibaca siapa pun (termasuk tamu) dan hanya yang aktif.
grant select on table public.plans to anon, authenticated;
drop policy if exists "baca paket aktif" on public.plans;
create policy "baca paket aktif" on public.plans for select using (active);

-- User hanya boleh membaca langganan dan pembayarannya sendiri. Tidak ada policy tulis untuk client.
grant select on table public.subscriptions to authenticated;
grant select on table public.payments to authenticated;
drop policy if exists "baca langganan sendiri" on public.subscriptions;
create policy "baca langganan sendiri" on public.subscriptions for select using (auth.uid() = user_id);
drop policy if exists "baca pembayaran sendiri" on public.payments;
create policy "baca pembayaran sendiri" on public.payments for select using (auth.uid() = user_id);

-- Harga dan kolom sensitif hanya diubah oleh service role. Kolom updated_at diatur dari database.
create or replace function public.set_payment_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := pg_catalog.now();
  return new;
end;
$$;

drop trigger if exists set_payment_updated_at on public.payments;
create trigger set_payment_updated_at
before update on public.payments
for each row execute function public.set_payment_updated_at();

-- Paket awal dengan harga PLACEHOLDER (rupiah). Ganti sebelum dipakai, atau update lewat tabel plans.
insert into public.plans (plan_id, name, interval, price, active) values
  ('premium_monthly', 'Premium Bulanan', 'month', 12000, true),
  ('premium_yearly', 'Premium Tahunan', 'year', 100000, true)
on conflict (plan_id) do nothing;

-- Fungsi yang dipakai webhook: aktifkan langganan dan perpanjang masa aktif secara atomik.
-- Hanya bisa dipanggil dengan service role.
create or replace function public.activate_subscription(p_order_id text, p_provider_status text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  pay public.payments%rowtype;
  sub public.subscriptions%rowtype;
  plan public.plans%rowtype;
  base_time timestamptz;
begin
  select * into pay from public.payments where order_id = p_order_id for update;
  if not found then
    raise exception 'payment not found';
  end if;
  if pay.status = 'paid' then
    return; -- webhook bisa datang berulang; jangan dobel-perpanjang
  end if;

  select * into sub from public.subscriptions where id = pay.subscription_id for update;
  if not found then
    raise exception 'subscription missing for order %', p_order_id;
  end if;
  select * into plan from public.plans where plan_id = sub.plan_id;

  -- Perpanjangan mulai dari akhir masa aktif yang masih berjalan, jika ada.
  select greatest(coalesce(max(ends_at), now()), now()) into base_time
    from public.subscriptions
    where user_id = pay.user_id and status = 'active' and ends_at > now();

  update public.subscriptions
    set status = 'active',
        starts_at = coalesce(starts_at, now()),
        ends_at = base_time + (case when plan.interval = 'year' then interval '1 year' else interval '1 month' end)
    where id = sub.id;

  -- Langganan lama yang sudah habis ditandai expired agar tidak dihitung aktif.
  update public.subscriptions set status = 'expired'
    where user_id = pay.user_id and status = 'active' and ends_at <= now();

  update public.payments set status = 'paid' where id = pay.id;
end;
$$;

revoke all on function public.activate_subscription(text, text) from public, anon, authenticated;
grant execute on function public.activate_subscription(text, text) to service_role;

-- Edge Function memakai kunci secret (role service_role). Project yang tidak otomatis memberi akses ke tabel baru perlu grant eksplisit ini.
grant select, insert, update, delete on table public.plans, public.subscriptions, public.payments to service_role;
grant usage, select on all sequences in schema public to service_role;
