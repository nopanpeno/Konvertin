-- Skema Supabase untuk riwayat konversi. Jalankan di SQL Editor Supabase.
-- Aman dijalankan ulang untuk tabel dan policy yang belum ada.

create table if not exists riwayat (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  tool text not null,
  created_at timestamptz not null default now()
);

alter table riwayat enable row level security;

-- Tiap user hanya bisa melihat, menambah, dan menghapus baris miliknya.
drop policy if exists "baca riwayat sendiri" on riwayat;
create policy "baca riwayat sendiri" on riwayat for select using (auth.uid() = user_id);

drop policy if exists "tambah riwayat sendiri" on riwayat;
create policy "tambah riwayat sendiri" on riwayat for insert with check (auth.uid() = user_id);

drop policy if exists "hapus riwayat sendiri" on riwayat;
create policy "hapus riwayat sendiri" on riwayat for delete using (auth.uid() = user_id);
