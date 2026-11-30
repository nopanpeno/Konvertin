import React, { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { logAdmin } from '@/lib/account';

export default function AdminAnnouncements() {
  const { user } = useAuth();
  const [announcements, setAnnouncements] = useState(null);
  const [annForm, setAnnForm] = useState(null);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const load = async () => {
    try {
      const { items } = await base44.entities.Announcement.filter({}, { sort: '-created_date', limit: 20 });
      setAnnouncements(items || []);
    } catch (e) { setErr('Gagal memuat pengumuman: ' + (e.message || '')); }
  };
  useEffect(() => { load(); }, []);

  const submit = async (e) => {
    e.preventDefault();
    const starts = annForm.starts_at ? new Date(annForm.starts_at).toISOString() : '';
    const ends = annForm.ends_at ? new Date(annForm.ends_at).toISOString() : '';
    const payload = { title: annForm.title, message: annForm.message, kind: annForm.kind, published: annForm.published !== false, starts_at: starts, ends_at: ends };
    try {
      if (annForm.id) await base44.entities.Announcement.update(annForm.id, payload);
      else await base44.entities.Announcement.create(payload);
      setMsg('Pengumuman tersimpan.');
      setAnnForm(null);
      logAdmin(user.email, annForm.id ? 'edit_pengumuman' : 'buat_pengumuman', annForm.title);
      load();
    } catch (e2) { setErr('Gagal menyimpan: ' + (e2.message || '')); }
  };

  const remove = async (a) => {
    if (!window.confirm(`Hapus pengumuman "${a.title}"?`)) return;
    await base44.entities.Announcement.delete(a.id);
    logAdmin(user.email, 'hapus_pengumuman', a.title);
    load();
  };

  return (
    <section className="dashboard-section" style={{ paddingTop: 8 }}>
      <div className="section-heading"><div><p className="eyebrow">Korunikasi layanan</p><h2>Pengumuman &amp; pemeliharaan</h2></div></div>
      {msg && <p className="notice" role="status">{msg}</p>}
      {err && <p className="notice err" role="alert"><b>Ada masalah</b><span>{err}</span></p>}

      <form className="account-card" onSubmit={submit}>
        <h3>{annForm && annForm.id ? 'Edit pengumuman' : 'Buat pengumuman'}</h3>
        <label>Judul<input required maxLength={120} value={(annForm && annForm.title) || ''} onChange={e => setAnnForm({ ...(annForm || { kind: 'info', published: true }), title: e.target.value })} /></label>
        <label>Pesan<textarea rows={3} required maxLength={3000} value={(annForm && annForm.message) || ''} onChange={e => setAnnForm({ ...(annForm || { kind: 'info', published: true }), message: e.target.value })} /></label>
        <div className="account-columns">
          <label>Jenis
            <select value={(annForm && annForm.kind) || 'info'} onChange={e => setAnnForm({ ...(annForm || { title: '', message: '', published: true }), kind: e.target.value })}>
              <option value="info">Informasi</option><option value="maintenance">Pemeliharaan</option><option value="warning">Peringatan</option>
            </select>
          </label>
          <label>Mulai ditampilkan (opsional)
            <input type="datetime-local" value={(annForm && annForm.starts_at) || ''} onChange={e => setAnnForm({ ...(annForm || { title: '', message: '', kind: 'info', published: true }), starts_at: e.target.value })} />
          </label>
        </div>
        <div className="account-columns">
          <label>Berakhir (opsional)
            <input type="datetime-local" value={(annForm && annForm.ends_at) || ''} onChange={e => setAnnForm({ ...(annForm || { title: '', message: '', kind: 'info', published: true }), ends_at: e.target.value })} />
          </label>
          <label className="check-label" style={{ marginTop: 28 }}>
            <input type="checkbox" checked={!annForm || annForm.published !== false} onChange={e => setAnnForm({ ...(annForm || { title: '', message: '', kind: 'info' }), published: e.target.checked })} /> Tampilkan saat jadwal aktif
          </label>
        </div>
        <div className="actions">
          <button className="btn-neu" type="submit">Terbitkan pengumuman</button>
          {annForm && annForm.id && <button type="button" className="btn-neu ghost" onClick={() => setAnnForm(null)}>Batal mengedit</button>}
        </div>
      </form>

      {!announcements ? <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" /> : announcements.length === 0 ? (
        <p className="muted">Belum ada pengumuman.</p>
      ) : (
        <div className="support-admin-list">
          {announcements.map(a => (
            <div key={a.id} className="account-card" style={{ margin: 0 }}>
              <strong>{a.title}</strong> <span className="status-pill pending">{a.kind}</span> {!a.published ? <span className="status-pill failed">draft</span> : null}
              <p className="muted" style={{ margin: '4px 0' }}>{a.message}</p>
              <div className="actions">
                <button type="button" className="btn-neu ghost sm" onClick={() => setAnnForm({ ...a, starts_at: a.starts_at ? a.starts_at.slice(0, 16) : '', ends_at: a.ends_at ? a.ends_at.slice(0, 16) : '' })}>Edit</button>
                <button type="button" className="btn-neu ghost sm" onClick={() => remove(a)}>Hapus</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}