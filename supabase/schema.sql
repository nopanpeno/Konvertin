-- Skema Supabase untuk riwayat konversi. Jalankan di SQL Editor Supabase.
-- Aman dijalankan ulang untuk tabel dan policy yang belum ada.

create table if not exists riwayat (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  tool text not null,
  created_at timestamptz not null default now()
);

alter table riwayat enable row level security;

-- RLS membatasi baris, sedangkan GRANT memberi role akses ke tabelnya.
grant select, insert, delete on table public.riwayat to authenticated;

-- Tiap user hanya bisa melihat, menambah, dan menghapus baris miliknya.
drop policy if exists "baca riwayat sendiri" on riwayat;
create policy "baca riwayat sendiri" on riwayat for select using (auth.uid() = user_id);

drop policy if exists "tambah riwayat sendiri" on riwayat;
create policy "tambah riwayat sendiri" on riwayat for insert with check (auth.uid() = user_id);

drop policy if exists "hapus riwayat sendiri" on riwayat;
create policy "hapus riwayat sendiri" on riwayat for delete using (auth.uid() = user_id);


-- Batasi metadata tool untuk baris baru tanpa gagal bila tabel lama memiliki data di luar batas.
do $$
begin
  if not exists (
    select 1 from pg_catalog.pg_constraint
    where conrelid = 'public.riwayat'::regclass
      and conname = 'riwayat_tool_length_check'
  ) then
    alter table public.riwayat
      add constraint riwayat_tool_length_check
      check (char_length(tool) between 1 and 80) not valid;
  end if;
end;
$$;

-- Jangan izinkan client mengirim waktu buatan yang dapat menghindari retensi.
create or replace function public.set_riwayat_created_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.created_at := pg_catalog.now();
  return new;
end;
$$;

drop trigger if exists set_riwayat_created_at on public.riwayat;
create trigger set_riwayat_created_at
before insert on public.riwayat
for each row execute function public.set_riwayat_created_at();
