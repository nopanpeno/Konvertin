import React, { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { formatDateTime } from '@/lib/account';

export default function AdminLogs() {
  const [logs, setLogs] = useState(null);
  const [err, setErr] = useState('');

  // Kebijakan retensi: log aktivitas hanya disimpan 24 jam, lalu dihapus otomatis
  // (workflow "Bersihkan Log" setiap jam). Tampilan juga hanya menampilkan 24 jam terakhir.
  useEffect(() => {
    let alive = true;
    const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    base44.entities.AdminLog.filter({ created_date: { $gte: cutoff } }, { sort: '-created_date', limit: 100 })
      .then(({ items }) => { if (alive) setLogs(items || []); })
      .catch(e => { if (alive) setErr('Gagal memuat log: ' + (e.message || '')); });
    // Pembaruan real-time: log baru langsung muncul tanpa muat ulang
    const unsub = base44.entities.AdminLog.subscribe((event) => {
      if (event.type === 'create') setLogs(prev => prev ? [event.data, ...prev].slice(0, 100) : [event.data]);
    });
    return () => { alive = false; unsub(); };
  }, []);

  return (
    <section className="dashboard-section" style={{ paddingTop: 8 }}>
      <div className="section-heading"><div><p className="eyebrow">Keamanan</p><h2>Log aktivitas (24 jam terakhir)</h2></div></div>
      <p className="hint">Log aktivitas otomatis dihapus setelah 24 jam oleh pembersihan terjadwal. Riwayat konversi pengguna tidak terpengaruh aturan ini.</p>
      {err && <p className="notice err" role="alert"><b>Ada masalah</b><span>{err}</span></p>}
      {!logs ? <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" /> : (
        <div className="table-scroll log-scroll">
          <table>
            <thead><tr><th>Waktu</th><th>Aktor</th><th>Aksi</th><th>Detail</th></tr></thead>
            <tbody>
              {logs.map(l => (
                <tr key={l.id}><td>{formatDateTime(l.created_date)}</td><td>{l.actor_email}</td><td>{l.action}</td><td>{l.detail}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}