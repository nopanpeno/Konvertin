import React, { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { logAdmin } from '@/lib/account';
import { TOOLS, CATEGORIES } from '@/data/tools';

export default function AdminCatalog() {
  const { user } = useAuth();
  const [setting, setSetting] = useState(null);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState('');

  const load = async () => {
    try {
      const { items } = await base44.entities.Setting.list({ limit: 1 });
      setSetting(items[0]);
    } catch (e) { setErr('Gagal memuat konfigurasi: ' + (e.message || '')); }
  };
  useEffect(() => { load(); }, []);

  if (err) return <section className="dashboard-section"><p className="notice err" role="alert"><b>Ada masalah</b><span>{err}</span></p></section>;
  if (!setting) return <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" />;

  const disabled = setting.disabled_tools || [];
  const activeCount = TOOLS.filter(t => !disabled.includes(t.slug)).length;

  const apply = async (next, note, key) => {
    setBusy(key);
    try {
      await base44.entities.Setting.update(setting.id, { disabled_tools: next });
      setSetting({ ...setting, disabled_tools: next });
      setMsg(note);
      logAdmin(user.email, 'katalog_massal', note);
    } catch (e) { setErr('Gagal menyimpan: ' + (e.message || '')); }
    setBusy('');
  };

  const toggleCat = (cat) => {
    const slugs = TOOLS.filter(t => t.cat === cat.id).map(t => t.slug);
    const allOff = slugs.every(s => disabled.includes(s));
    const next = allOff ? disabled.filter(s => !slugs.includes(s)) : [...new Set(disabled.concat(slugs))];
    apply(next, allOff ? `Semua tool kategori ${cat.label} diaktifkan (${slugs.length} tool).` : `Semua tool kategori ${cat.label} dinonaktifkan (${slugs.length} tool).`, cat.id);
  };

  const enableAll = () => apply([], 'Semua tool diaktifkan kembali.', 'semua');
  const disableAll = () => {
    const next = TOOLS.filter(t => !t.server).map(t => t.slug);
    apply(next, 'Semua tool browser dinonaktifkan sementara (mode pemeliharaan katalog).', 'semua');
  };

  return (
    <section className="dashboard-section" style={{ paddingTop: 8 }}>
      <div className="section-heading">
        <div><p className="eyebrow">Manajemen layanan · Katalog</p><h2>Katalog & status tool</h2></div>
        <div className="admin-filter-row">
          <button type="button" className="btn-neu sm" disabled={!!busy} onClick={enableAll}>Aktifkan semua</button>
          <button type="button" className="btn-neu ghost sm" disabled={!!busy} onClick={disableAll}>Nonaktifkan semua</button>
        </div>
      </div>
      <p className="hint">{TOOLS.length} tool terdaftar · {activeCount} aktif · {TOOLS.length - activeCount} dinonaktifkan. Perubahan langsung memengaruhi halaman tool pengguna.</p>
      {msg && <p className="notice" role="status">{msg}</p>}
      {err && <p className="notice err" role="alert"><b>Ada masalah</b><span>{err}</span></p>}
      <div className="table-scroll">
        <table>
          <thead><tr><th>Kategori</th><th>Tool aktif / total</th><th>Status</th><th>Aksi</th></tr></thead>
          <tbody>
            {CATEGORIES.map(cat => {
              const slugs = TOOLS.filter(t => t.cat === cat.id);
              const off = slugs.filter(t => disabled.includes(t.slug)).length;
              return (
                <tr key={cat.id}>
                  <td><b>{cat.label}</b></td>
                  <td>{slugs.length - off} / {slugs.length}</td>
                  <td><span className={`status-pill ${off === 0 ? 'active' : off === slugs.length ? 'failed' : 'pending'}`}>
                    {off === 0 ? 'aktif semua' : off === slugs.length ? 'nonaktif semua' : `${off} nonaktif`}
                  </span></td>
                  <td>
                    <button type="button" className="btn-neu ghost sm" disabled={busy === cat.id} onClick={() => toggleCat(cat)}>
                      {off === slugs.length ? 'Aktifkan semua' : 'Nonaktifkan semua'}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}