import React, { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { logAdmin } from '@/lib/account';
import { TOOLS, CAT_LABEL, CATEGORIES } from '@/data/tools';

const PAGE_SIZE = 15;

export default function AdminTools() {
  const { user } = useAuth();
  const [setting, setSetting] = useState(null);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('semua');
  const [page, setPage] = useState(1);

  const load = async () => {
    try {
      const { items } = await base44.entities.Setting.list({ limit: 1 });
      setSetting(items[0]);
    } catch (e) { setErr('Gagal memuat konfigurasi: ' + (e.message || '')); }
  };
  useEffect(() => { load(); }, []);

  if (!setting) return <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" />;

  const disabled = setting.disabled_tools || [];

  const saveLimits = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    try {
      await base44.entities.Setting.update(setting.id, {
        free_daily_quota: Number(fd.get('free_daily_quota')),
        premium_daily_quota: Number(fd.get('premium_daily_quota')),
        free_max_file_mb: Number(fd.get('free_max_file_mb')),
        premium_max_file_mb: Number(fd.get('premium_max_file_mb')),
      });
      setMsg('Batas kuota tersimpan.');
      logAdmin(user.email, 'update_batas', JSON.stringify(Object.fromEntries(fd)));
      load();
    } catch (e2) { setErr('Gagal menyimpan batas: ' + (e2.message || '')); }
  };

  const toggleTool = async (t) => {
    const wasOff = disabled.includes(t.slug);
    const next = wasOff ? disabled.filter(s => s !== t.slug) : disabled.concat([t.slug]);
    await base44.entities.Setting.update(setting.id, { disabled_tools: next });
    setSetting({ ...setting, disabled_tools: next });
    setMsg(`${t.title} ${wasOff ? 'diaktifkan' : 'dinonaktifkan'}.`);
    logAdmin(user.email, wasOff ? 'aktifkan_tool' : 'nonaktifkan_tool', t.slug);
  };

  const filtered = TOOLS.filter(t =>
    (cat === 'semua' || t.cat === cat) &&
    (!q || t.title.toLowerCase().includes(q.toLowerCase()) || (t.tag || '').toLowerCase().includes(q.toLowerCase()))
  );
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const cur = Math.min(page, pages);
  const shown = filtered.slice((cur - 1) * PAGE_SIZE, cur * PAGE_SIZE);

  return (
    <section className="dashboard-section" style={{ paddingTop: 8 }}>
      <div className="section-heading"><div><p className="eyebrow">Konfigurasi layanan</p><h2>Konverter, format, dan batas</h2></div></div>
      {msg && <p className="notice" role="status">{msg}</p>}
      {err && <p className="notice err" role="alert"><b>Ada masalah</b><span>{err}</span></p>}

      <form className="account-card" onSubmit={saveLimits}>
        <h3>Batas kuota per paket</h3>
        <div className="account-columns">
          <label>Kuota Free per hari<input name="free_daily_quota" type="number" min="1" defaultValue={setting.free_daily_quota} required /></label>
          <label>Kuota Premium per hari<input name="premium_daily_quota" type="number" min="1" defaultValue={setting.premium_daily_quota} required /></label>
          <label>Maksimum file Free (MB)<input name="free_max_file_mb" type="number" min="1" defaultValue={setting.free_max_file_mb} required /></label>
          <label>Maksimum file Premium (MB)<input name="premium_max_file_mb" type="number" min="1" defaultValue={setting.premium_max_file_mb} required /></label>
        </div>
        <button className="btn-neu" type="submit">Simpan batas</button>
      </form>

      <div className="section-heading" style={{ marginTop: 26 }}>
        <div><p className="eyebrow">Katalog lengkap · {TOOLS.length} tool</p><h2>Format dan ketersediaan tool</h2></div>
        <input className="neu-input" style={{ maxWidth: 260 }} type="search" placeholder="Cari tool atau format" value={q} onChange={e => { setQ(e.target.value); setPage(1); }} />
      </div>
      <div className="admin-filter-row">
        <button type="button" className={`btn-neu sm ${cat === 'semua' ? '' : 'ghost'}`} onClick={() => { setCat('semua'); setPage(1); }}>Semua ({TOOLS.length})</button>
        {CATEGORIES.map(c => {
          const n = TOOLS.filter(t => t.cat === c.id).length;
          return n > 0 ? <button key={c.id} type="button" className={`btn-neu sm ${cat === c.id ? '' : 'ghost'}`} onClick={() => { setCat(c.id); setPage(1); }}>{c.label} ({n})</button> : null;
        })}
      </div>
      <div className="table-scroll">
        <table>
          <thead><tr><th>Jenis tool</th><th>Kategori</th><th>Format asal</th><th>Format hasil</th><th>Status</th><th>Tindakan</th></tr></thead>
          <tbody>
            {shown.map(t => {
              const [from, to] = (t.tag || '').split('→').map(s => s.trim());
              const off = disabled.includes(t.slug);
              return (
                <tr key={t.slug}>
                  <td><strong>{t.title}</strong></td>
                  <td>{CAT_LABEL[t.cat]}</td>
                  <td>{from || '—'}</td>
                  <td>{to || '—'}</td>
                  <td><span className={`status-pill ${off ? 'failed' : 'success'}`}>{off ? 'nonaktif' : 'aktif'}</span></td>
                  <td><button type="button" className="btn-neu ghost sm" onClick={() => toggleTool(t)}>{off ? 'Aktifkan' : 'Nonaktifkan'}</button></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <div className="actions" style={{ marginTop: 14 }}>
          <button type="button" className="btn-neu ghost sm" disabled={cur <= 1} onClick={() => setPage(cur - 1)}>‹ Sebelumnya</button>
          <span className="font-mono font-bold">Halaman {cur} / {pages}</span>
          <button type="button" className="btn-neu ghost sm" disabled={cur >= pages} onClick={() => setPage(cur + 1)}>Selanjutnya ›</button>
        </div>
      )}
      <p className="hint">Tool yang dinonaktifkan disembunyikan dari katalog beranda dan halamannya menampilkan pemberitahuan pemeliharaan. Semua tool aktif diproses di browser pengguna tanpa server.</p>
    </section>
  );
}