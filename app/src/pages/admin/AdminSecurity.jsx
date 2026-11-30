import React, { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { logAdmin, formatDateTime } from '@/lib/account';

export default function AdminSecurity() {
  const { user } = useAuth();
  const [items, setItems] = useState(null);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');

  const load = async () => {
    try {
      const { items } = await base44.entities.IPBlacklist.filter({}, { sort: '-created_date', limit: 100 });
      setItems(items || []);
    } catch (e) { setErr('Gagal memuat daftar hitam: ' + (e.message || '')); }
  };
  useEffect(() => { load(); }, []);

  const add = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const ip = String(fd.get('ip') || '').trim();
    if (!ip) return;
    try {
      await base44.entities.IPBlacklist.create({ ip, reason: String(fd.get('reason') || '').trim(), active: true });
      setMsg(`IP ${ip} masuk daftar hitam.`);
      logAdmin(user.email, 'blacklist_tambah', ip);
      e.target.reset();
      load();
    } catch (e2) { setErr('Gagal menambahkan: ' + (e2.message || '')); }
  };

  const toggle = async (it) => {
    await base44.entities.IPBlacklist.update(it.id, { active: !it.active });
    setMsg(`IP ${it.ip} ${it.active ? 'dinonaktifkan' : 'diaktifkan'}.`);
    logAdmin(user.email, it.active ? 'blacklist_nonaktif' : 'blacklist_aktif', it.ip);
    load();
  };

  const remove = async (it) => {
    if (!window.confirm(`Hapus IP ${it.ip} dari daftar hitam?`)) return;
    await base44.entities.IPBlacklist.delete(it.id);
    setMsg(`IP ${it.ip} dihapus dari daftar hitam.`);
    logAdmin(user.email, 'blacklist_hapus', it.ip);
    load();
  };

  return (
    <section className="dashboard-section" style={{ paddingTop: 8 }}>
      <div className="section-heading"><div><p className="eyebrow">Keamanan & moderasi · Firewall</p><h2>Sistem keamanan</h2></div></div>
      <p className="hint">Daftar hitam IP: catat alamat IP yang melakukan spamming atau penyalahgunaan agar tim tidak menyetujuinya kembali saat moderasi.</p>
      {msg && <p className="notice" role="status">{msg}</p>}
      {err && <p className="notice err" role="alert"><b>Ada masalah</b><span>{err}</span></p>}
      <div className="account-card">
        <h3>Tambahkan IP</h3>
        <form onSubmit={add} className="actions" style={{ display: 'grid', gap: 10 }}>
          <label>Alamat IP<input name="ip" required placeholder="contoh: 203.0.113.7" /></label>
          <label>Alasan<input name="reason" placeholder="contoh: spam konversi otomatis" /></label>
          <div><button type="submit" className="btn-neu sm">Masukkan daftar hitam</button></div>
        </form>
      </div>
      {!items ? <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" /> : (
        <div className="table-scroll">
          <table>
            <thead><tr><th>IP</th><th>Alasan</th><th>Status</th><th>Ditambahkan</th><th>Aksi</th></tr></thead>
            <tbody>
              {items.length === 0 && <tr><td colSpan={5} className="muted">Daftar hitam masih kosong.</td></tr>}
              {items.map(it => (
                <tr key={it.id}>
                  <td className="font-mono">{it.ip}</td>
                  <td>{it.reason || '-'}</td>
                  <td><span className={`status-pill ${it.active ? 'failed' : 'pending'}`}>{it.active ? 'diblokir' : 'nonaktif'}</span></td>
                  <td>{formatDateTime(it.created_date)}</td>
                  <td>
                    <button type="button" className="btn-neu ghost sm" onClick={() => toggle(it)}>{it.active ? 'Nonaktifkan' : 'Aktifkan'}</button>
                    <button type="button" className="btn-neu ghost sm" onClick={() => remove(it)}>Hapus</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}