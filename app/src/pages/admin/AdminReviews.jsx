import React, { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { logAdmin, formatDateTime } from '@/lib/account';
import { Stars } from '@/components/tool/Stars';

export default function AdminReviews() {
  const { user } = useAuth();
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [filterSlug, setFilterSlug] = useState('');

  const load = async () => {
    setLoading(true); setErr('');
    try {
      const { items } = await base44.entities.Review.filter(
        filterSlug ? { tool_slug: filterSlug } : {},
        { sort: '-created_date', limit: 100 }
      );
      setReviews(items || []);
    } catch (e) { setErr('Gagal memuat ulasan: ' + (e.message || '')); }
    setLoading(false);
  };

  useEffect(() => { load(); }, [filterSlug]);

  const remove = async (r) => {
    if (!window.confirm(`Hapus ulasan dari ${r.user_email || 'pengguna'} untuk ${r.tool_title || r.tool_slug}?`)) return;
    try {
      await base44.entities.Review.delete(r.id);
      logAdmin(user.email, 'hapus_ulasan', `tool=${r.tool_slug} user=${r.user_email}`);
      load();
    } catch (e) { setErr('Gagal menghapus: ' + (e.message || '')); }
  };

  const byTool = {};
  reviews.forEach(r => { byTool[r.tool_slug] = byTool[r.tool_slug] || { n: 0, sum: 0 }; byTool[r.tool_slug].n++; byTool[r.tool_slug].sum += r.rating || 0; });
  const summary = Object.entries(byTool)
    .map(([slug, s]) => ({ slug, n: s.n, avg: (s.sum / s.n).toFixed(1) }))
    .sort((a, b) => b.n - a.n).slice(0, 8);

  return (
    <section className="dashboard-section">
      <div className="section-heading">
        <div><p className="eyebrow">Masukan pengguna</p><h2>Ulasan &amp; rating tool</h2></div>
        <select value={filterSlug} onChange={e => setFilterSlug(e.target.value)}>
          <option value="">Semua tool</option>
          {[...new Set(reviews.map(r => r.tool_slug))].map(slug => <option key={slug} value={slug}>{slug}</option>)}
        </select>
      </div>
      {err && <p className="notice err" role="alert"><b>Ada masalah</b><span>{err}</span></p>}
      {summary.length > 0 && (
        <div className="stats-grid admin-stats">
          {summary.map(s => (
            <article key={s.slug} className="stat-card">
              <span>{s.slug}</span>
              <strong>★ {s.avg}</strong>
              <small>{s.n} ulasan</small>
            </article>
          ))}
        </div>
      )}
      {loading ? (
        <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" />
      ) : reviews.length === 0 ? (
        <p className="muted">Belum ada ulasan masuk.</p>
      ) : (
        <div className="table-scroll">
          <table>
            <thead><tr><th>Tool</th><th>Nilai</th><th>Komentar</th><th>Pengguna</th><th>Waktu</th><th>Aksi</th></tr></thead>
            <tbody>
              {reviews.map(r => (
                <tr key={r.id}>
                  <td>{r.tool_title || r.tool_slug}</td>
                  <td><span className="tag">{'★'.repeat(r.rating)}</span></td>
                  <td className="max-w-[320px]">{r.comment || <span className="muted">tanpa komentar</span>}</td>
                  <td>{r.user_name || r.user_email}</td>
                  <td>{formatDateTime(r.created_date)}</td>
                  <td><button type="button" className="btn-neu ghost sm" onClick={() => remove(r)}>Hapus</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="hint">Ulasan yang dihapus tidak bisa dikembalikan. Rating memengaruhi skor rata-rata yang tampil di halaman tool.</p>
    </section>
  );
}