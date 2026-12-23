-- Pusat admin baca-saja di Supabase. Jalankan di SQL Editor Supabase. Aman dijalankan ulang.
-- Admin hanya bisa membaca: status akun, email, telepon, riwayat konversi, dan langganan.
-- Tidak ada aksi ubah akun di sini.

-- Daftar admin. Tidak bisa dibaca atau diubah dari client (tanpa policy dan tanpa grant).
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admins enable row level security;
revoke all on table public.admins from anon, authenticated;

-- Dipakai policy RLS dan dipanggil dari client lewat rpc("is_admin").
-- security definer supaya bisa membaca tabel admins walaupun RLS-nya ketat.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- Profil ringan untuk daftar user. Diisi otomatis dari auth.users lewat trigger.
create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null default '',
  display_name text not null default '',
  phone text not null default '',
  email_verified boolean not null default false,
  last_sign_in_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
grant select on table public.profiles to authenticated;

-- User biasa hanya melihat profilnya sendiri. Admin melihat semua profil.
-- Tidak ada policy insert, update, atau delete untuk client.
drop policy if exists "baca profil sendiri atau admin" on public.profiles;
create policy "baca profil sendiri atau admin" on public.profiles for select
  using (user_id = auth.uid() or public.is_admin());

create or replace function public.sync_profile_from_auth()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
begin
  insert into public.profiles (user_id, email, display_name, phone, email_verified, last_sign_in_at, created_at)
  values (
    new.id,
    coalesce(new.email, ''),
    left(coalesce(meta->>'display_name', meta->>'full_name', meta->>'name', ''), 120),
    left(coalesce(meta->>'phone', ''), 30),
    new.email_confirmed_at is not null,
    new.last_sign_in_at,
    coalesce(new.created_at, now())
  )
  on conflict (user_id) do update set
    email = excluded.email,
    display_name = excluded.display_name,
    phone = excluded.phone,
    email_verified = excluded.email_verified,
    last_sign_in_at = excluded.last_sign_in_at;
  return new;
end;
$$;

drop trigger if exists sync_profile_from_auth on auth.users;
create trigger sync_profile_from_auth
after insert or update of email, email_confirmed_at, last_sign_in_at, raw_user_meta_data on auth.users
for each row execute function public.sync_profile_from_auth();

-- Isi profil untuk akun yang sudah ada sebelum trigger dibuat.
insert into public.profiles (user_id, email, display_name, phone, email_verified, last_sign_in_at, created_at)
select
  id,
  coalesce(email, ''),
  left(coalesce(raw_user_meta_data->>'display_name', raw_user_meta_data->>'full_name', raw_user_meta_data->>'name', ''), 120),
  left(coalesce(raw_user_meta_data->>'phone', ''), 30),
  email_confirmed_at is not null,
  last_sign_in_at,
  coalesce(created_at, now())
from auth.users
on conflict (user_id) do nothing;

-- Admin boleh membaca riwayat dan langganan semua user. Hanya select.
drop policy if exists "admin baca riwayat" on public.riwayat;
create policy "admin baca riwayat" on public.riwayat for select using (public.is_admin());

drop policy if exists "admin baca langganan" on public.subscriptions;
create policy "admin baca langganan" on public.subscriptions for select using (public.is_admin());

-- Menambahkan admin: buat dulu akun di Supabase Auth dan konfirmasi emailnya,
-- lalu jalankan (ganti emailnya). Tidak dijalankan otomatis.
-- insert into public.admins (user_id)
-- select id from auth.users where email = 'email-admin@contoh.com'
-- on conflict do nothing;
