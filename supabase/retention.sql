-- Jalankan setelah mengaktifkan Supabase Cron (pg_cron) di Dashboard.
-- Menjaga metadata riwayat maksimal 365 hari; job ini aman dijalankan ulang.
select cron.schedule(
  'konvertin-riwayat-retention',
  '17 3 * * *',
  $cron$delete from public.riwayat where created_at < now() - interval '365 days';$cron$
);
