import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import '@/components/dashboard/dashboards.css';
import { roleOf, ROLE_LABEL, formatDateTime } from '@/lib/account';

export default function Profil() {
  const { user, logout } = useAuth();
  const [form, setForm] = useState(null);
  const [sub, setSub] = useState(null);
  const [planName, setPlanName] = useState('');
  const [stats, setStats] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    if (!user) return;
    setForm({ display_name: user.display_name || user.full_name || '', phone: user.phone || '' });
    base44.entities.Subscription.filter({ user_email: user.email }, { sort: '-created_date', limit: 5 })
      .then(({ items }) => {
        const act = (items || []).find(s => s.status === 'active');
        setSub(act || null);
        if (act) {
          base44.entities.Plan.filter({ code: act.plan }, { limit: 1 })
            .then(p => setPlanName((p.items[0] && p.items[0].name) || act.plan));
        }
      })
      .catch(() => {});
    Promise.all([
      base44.entities.Conversion.count({ user_email: user.email }),
      base44.entities.Conversion.count({ user_email: user.email, status: 'success' }),
      base44.entities.Conversion.count({ user_email: user.email, status: 'failed' }),
    ])
      .then(([total, ok, fail]) => setStats({ total, ok, fail }))
      .catch(() => setStats({ total: 0, ok: 0, fail: 0 }));
  }, [user]);

  const save = async (e) => {
    e.preventDefault();
    setSaving(true); setSaved(''); setErr('');
    try {
      const res = await base44.auth.updateMe({ display_name: form.display_name.trim(), phone: form.phone.trim() });
      setForm({ display_name: res.display_name || '', phone: res.phone || '' });
      setSaved('Profil tersimpan.');
    } catch (error) {
      setErr('Gagal menyimpan: ' + (error.message || ''));
    } finally {
      setSaving(false);
    }
  };

  if (!user || !form) {
    return <div className="account-wrap"><div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" /></div>;
  }

  return (
    <div className="account-wrap">
      <p className="eyebrow">Halaman profil</p>
      <h1>Profil saya</h1>
      <div className="account-card account-hero">
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <span style={{
            display: 'inline-grid', placeItems: 'center', width: 64, height: 64, flex: 'none',
            border: '3px solid hsl(var(--ink))', boxShadow: '4px 4px 0 hsl(var(--ink))',
            background: 'hsl(var(--sky))', fontWeight: 800, fontSize: '1.6rem',
          }}>
            {(form.display_name || user.full_name || user.email || '?').trim().charAt(0).toUpperCase()}
          </span>
          <div>
            <h2 style={{ margin: 0 }}>{form.display_name || user.full_name || user.email}</h2>
            <p className="muted" style={{ margin: 0 }}>{user.email}</p>
            <div style={{ marginTop: 8 }}><span className="status-pill active">{ROLE_LABEL[roleOf(user)]}</span></div>
          </div>
        </div>
        <div className="hero-actions">
          <Link className="btn-neu sm" to="/profil/pengaturan">Menu pengaturan</Link>
          <button type="button" className="btn-neu ghost sm" onClick={() => logout()}>Keluar</button>
        </div>
      </div>

      <div className="account-columns">
        <form className="account-card" onSubmit={save}>
          <h2>Data identitas</h2>
          <p className="hint">Edit langsung di sini, tanpa perlu ke pengaturan.</p>
          <label>Nama lengkap (resmi)<input value={user.full_name || ''} disabled readOnly /></label>
          <label>Email<input value={user.email || ''} disabled readOnly /></label>
          <label>Nama tampilan<input value={form.display_name} onChange={e => setForm({ ...form, display_name: e.target.value })} /></label>
          <label>Nomor telepon<input value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} placeholder="Opsional" /></label>
          <p className="hint">Terdaftar sejak {user.created_date ? formatDateTime(user.created_date) : '—'}.</p>
          <div className="actions">
            <button type="submit" className="btn-neu" disabled={saving}>{saving ? 'Menyimpan…' : 'Simpan'}</button>
            <Link className="btn-neu ghost" to="/profil/pengaturan/profil">Edit lengkap di pengaturan</Link>
          </div>
          {saved && <p className="hint" style={{ color: 'hsl(var(--ok))', fontWeight: 700 }}>{saved}</p>}
          {err && <p className="notice err" role="alert"><b>Ada masalah</b><span>{err}</span></p>}
        </form>

        <div className="account-card">
          <h2>Langganan</h2>
          {sub ? (
            <>
              <h3 style={{ marginTop: 8 }}>{planName || sub.plan}</h3>
              <p className="hint">Status <span className="status-pill active">aktif</span> sampai {sub.expires_date ? formatDateTime(sub.expires_date) : '—'} ({sub.period}).</p>
            </>
          ) : (
            <>
              <h3 style={{ marginTop: 8 }}>Free</h3>
              <p className="hint">Belum berlangganan. Kuota harian standar berlaku, bisa ditingkatkan kapan saja.</p>
            </>
          )}
          <div className="actions" style={{ marginTop: 12 }}>
            <Link className="btn-neu sm" to="/profil">Kelola paket</Link>
            <Link className="btn-neu ghost sm" to="/profil/pengaturan/paket">Info paket</Link>
          </div>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card"><span>Total konversi</span><strong>{stats ? stats.total : '…'}</strong><small>Semua tool, sejak bergabung</small></div>
        <div className="stat-card"><span>Berhasil</span><strong>{stats ? stats.ok : '…'}</strong><small>File selesai dikonversi</small></div>
        <div className="stat-card"><span>Gagal</span><strong>{stats ? stats.fail : '…'}</strong><small>Umumnya file terproteksi/rusak</small></div>
      </div>

      <div className="dashboard-links">
        <Link to="/profil">Dashboard <span>›</span></Link>
        <Link to="/profil/riwayat">Riwayat konversi <span>›</span></Link>
        <Link to="/profil/pengaturan">Pengaturan <span>›</span></Link>
      </div>
    </div>
  );
}