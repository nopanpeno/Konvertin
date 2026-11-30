import React, { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { formatDateTime } from '@/lib/account';

export default function AdminJobs() {
  const [jobs, setJobs] = useState(null);
  const [err, setErr] = useState('');

  const load = async () => {
    try {
      const { items } = await base44.entities.Conversion.filter({ status: { $in: ['processing', 'failed'] } }, { sort: '-created_date', limit: 20 });
      setJobs(items || []);
    } catch (e) { setErr('Gagal memuat antrean: ' + (e.message || '')); }
  };
  useEffect(() => { load(); }, []);

  return (
    <section className="dashboard-section" style={{ paddingTop: 8 }}>
      <div className="section-heading"><div><p className="eyebrow">Kesehatan pemrosesan</p><h2>Antrean dan kegagalan</h2></div></div>
      {err && <p className="notice err" role="alert"><b>Ada masalah</b><span>{err}</span></p>}
      {!jobs ? <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" /> : jobs.length === 0 ? (
        <p className="muted">Tidak ada konversi yang menggantung. Semua selesai.</p>
      ) : (
        <div className="table-scroll">
          <table>
            <thead><tr><th>Waktu</th><th>User</th><th>Tool</th><th>Status</th><th>Catatan</th></tr></thead>
            <tbody>
              {jobs.map(j => (
                <tr key={j.id}>
                  <td>{formatDateTime(j.created_date)}</td>
                  <td>{j.user_email || '—'}</td>
                  <td>{j.tool_title}</td>
                  <td><span className={`status-pill ${j.status}`}>{j.status}</span></td>
                  <td>{j.message || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="hint">Konversi di browser pengguna tidak lewat antrean server; daftar ini memantau konversi yang tercatat masih diproses atau gagal.</p>
    </section>
  );
}