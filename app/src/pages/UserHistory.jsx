import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { getAccountState, formatBytes, formatDateTime } from '@/lib/account';
import '@/components/dashboard/dashboards.css';
import UserAnalytics from '@/components/dashboard/UserAnalytics';

export default function UserHistory() {
  const { user } = useAuth();
  const [history, setHistory] = useState(null);
  const [err, setErr] = useState('');
  const [cursor, setCursor] = useState(null);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);

  const load = async (nextCursor = null) => {
    if (!user) return;
    setLoading(true); setErr('');
    try {
      const page = await base44.entities.Conversion.filter({ created_by_id: user.id }, { sort: '-created_date', limit: 50, ...(nextCursor ? { cursor: nextCursor } : {}) });
      setHistory(previous => nextCursor ? [...previous, ...page.items] : page.items);
      setCursor(page.next_cursor); setHasMore(page.has_more);
    } catch (e) { setErr('Gagal memuat riwayat: ' + (e.message || '')); setHistory(previous => previous || []); }
    finally { setLoading(false); }
  };
  useEffect(() => { setHistory(null); load(); }, [user?.id]);

  const redownload = async (h) => {
    try {
      const { signed_url } = await base44.integrations.Core.CreateFileSignedUrl({ file_uri: h.file_uri });
      window.open(signed_url, '_blank');
    } catch {
      setErr('Hasil konversi ini sudah tidak tersedia untuk diunduh ulang.');
    }
  };

  const deleteHistory = async (id) => {
    await base44.entities.Conversion.delete(id);
    setHistory(prev => (prev || []).filter(h => h.id !== id));
    getAccountState(user).catch(() => {});
  };

  return (
    <section className="account-wrap">
      <div className="section-heading">
        <div><p className="eyebrow">Aktivitas terbaru</p><h2>Riwayat konversi</h2></div>
        <Link className="btn-neu ghost sm" to="/#tool">Konversi baru</Link>
      </div>
      <UserAnalytics user={user} compact />
      <div className="flex items-center justify-between gap-4 mt-10 mb-5"><h3 className="text-lg">Daftar riwayat konversi</h3><span className="text-xs text-muted-foreground">Terbaru lebih dulu</span></div>
      {err && <p className="notice err" role="alert"><b>Ada masalah</b><span>{err}</span></p>}
      {!history ? <div className="w-8 h-8 border-4 border-slate-200 dark:border-slate-700 border-t-slate-800 dark:border-t-slate-100 rounded-full animate-spin" /> : history.length === 0 ? (
        <div className="account-card"><p className="muted">Belum ada konversi. Mulai dari salah satu tool di beranda.</p></div>
      ) : (
        <div className="table-scroll">
          <table>
            <thead><tr><th>Waktu</th><th>Tool</th><th>Format</th><th>Ukuran</th><th>Status</th><th>Aksi</th></tr></thead>
            <tbody>
              {history.map(h => (
                <tr key={h.id}>
                  <td>{formatDateTime(h.created_date)}</td>
                  <td><Link className="font-bold hover:underline" to={`/tool/${h.tool_slug}`}>{h.tool_title}</Link>{h.file_name && <span className="block text-xs text-muted-foreground mt-1 max-w-56 truncate" title={h.file_name}>{h.file_name}</span>}</td>
                  <td>{h.from_format || '—'} {h.to_format ? <span className="tag">{h.to_format}</span> : null}</td>
                  <td>{formatBytes(h.output_size || h.input_size)}</td>
                  <td><span className={`status-pill ${h.status}`}>{h.status === 'success' ? 'Berhasil' : h.status === 'failed' ? 'Gagal' : 'Diproses'}</span></td>
                  <td>
                    <div className="history-actions">
                      {h.file_uri && <button type="button" className="btn-neu ghost sm" onClick={() => redownload(h)}>Unduh ulang</button>}
                      <button type="button" className="btn-neu ghost sm" onClick={() => deleteHistory(h.id)}>Hapus</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {hasMore && <button type="button" className="btn-neu ghost sm" disabled={loading} onClick={() => load(cursor)}>{loading ? 'Memuat…' : 'Muat riwayat lainnya'}</button>}
      <p className="hint">Hasil yang disimpan secara privat dapat diunduh ulang selama masih tersedia. Menghapus riwayat menghapus catatan dan tautannya, bukan file fisik di penyimpanan.</p>
    </section>
  );
}