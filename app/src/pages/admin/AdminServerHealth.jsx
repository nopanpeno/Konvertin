import React, { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { formatDateTime } from '@/lib/account';

export default function AdminServerHealth() {
  const [stats, setStats] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [lastRun, setLastRun] = useState('');

  const load = async () => {
    try {
      const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
      const [stored, logs, subs, anns, recent] = await Promise.all([
        base44.entities.Conversion.count({ file_uri: { $exists: true, $ne: '' } }),
        base44.entities.AdminLog.count({ created_date: { $gte: cutoff } }),
        base44.entities.Subscription.count({ status: 'active' }),
        base44.entities.Announcement.count({ published: true }),
        base44.entities.AdminLog.filter({ action: 'bersihkan_log' }, { sort: '-created_date', limit: 1 }),
      ]);
      setStats({ stored, logs, subs, anns });
      if (recent.items && recent.items[0]) setLastRun(formatDateTime(recent.items[0].created_date));
    } catch (e) { setErr('Gagal memuat kesehatan sistem: ' + (e.message || '')); }
  };
  useEffect(() => { load(); }, []);

  const clean = async () => {
    setBusy(true); setMsg(''); setErr('');
    try {
      await base44.functions.invoke('cleanOldLogs');
      setMsg('Pembersihan otomatis selesai dijalankan.');
      await load();
    } catch (e) { setErr('Pembersihan gagal: ' + (e.message || '')); }
    setBusy(false);
  };

  if (err && !stats) return <section className="dashboard-section"><p className="notice err" role="alert"><b>Ada masalah</b><span>{err}</span></p></section>;
  if (!stats) return <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" />;

  return (
    <section className="dashboard-section" style={{ paddingTop: 8 }}>
      <div className="section-heading">
        <div><p className="eyebrow">Sistem & infrastruktur · Monitor</p><h2>Kesehatan server</h2></div>
        <button type="button" className="btn-neu sm" disabled={busy} onClick={clean}>{busy ? 'Membersihkan…' : 'Jalankan pembersihan otomatis'}</button>
      </div>
      <p className="hint">Pembersihan otomatis menghapus log aktivitas lebih dari 24 jam (kebijakan retensi) sesuai jadwal terjadwal. Jalankan manual kapan saja dari tombol di atas.</p>
      {msg && <p className="notice" role="status">{msg}</p>}
      {err && <p className="notice err" role="alert"><b>Ada masalah</b><span>{err}</span></p>}
      <div className="stats-grid">
        <div className="stat-card"><span>Hasil konversi tersimpan</span><strong>{stats.stored}</strong><small>file hasil di storage</small></div>
        <div className="stat-card"><span>Log 24 jam terakhir</span><strong>{stats.logs}</strong><small>entri audit</small></div>
        <div className="stat-card"><span>Langganan aktif</span><strong>{stats.subs}</strong><small>paket berbayar</small></div>
      </div>
      <div className="account-card">
        <h3>Status sistem</h3>
        <div className="table-scroll" style={{ margin: '12px 0 0' }}>
          <table>
            <thead><tr><th>Komponen</th><th>Kondisi</th><th>Keterangan</th></tr></thead>
            <tbody>
              <tr><td>Antrean konversi</td><td><span className="status-pill active">sehat</span></td><td>Client-side; beban ada di perangkat pengguna</td></tr>
              <tr><td>Pembersihan log terjadwal</td><td><span className="status-pill active">berjalan</span></td><td>{lastRun ? `terakhir: ${lastRun}` : 'belum ada riwayat eksekusi'}</td></tr>
              <tr><td>Pengumuman aktif</td><td><span className={`status-pill ${stats.anns ? 'pending' : 'active'}`}>{stats.anns ? `${stats.anns} tayang` : 'tidak ada'}</span></td><td>banner informasi di beranda</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}