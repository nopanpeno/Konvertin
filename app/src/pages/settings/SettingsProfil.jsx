import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';

export default function SettingsProfil() {
  const { user, updateUser } = useAuth();
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    if (user) setForm({ display_name: user.display_name || user.full_name || '', phone: user.phone || '' });
  }, [user]);

  const save = async (e) => {
    e.preventDefault();
    setSaving(true); setSaved(''); setErr('');
    try {
      const res = await updateUser({
        display_name: form.display_name.trim(),
        phone: form.phone.trim(),
      });
      setForm({ display_name: res.display_name || '', phone: res.phone || '' });
      setSaved('Profil tersimpan.');
    } catch (error) {
      setErr('Gagal menyimpan: ' + (error.message || ''));
    } finally {
      setSaving(false);
    }
  };

  if (!form) return <div className="account-card"><div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" /></div>;

  return (
    <form className="account-card" onSubmit={save}>
      <h2>Profil</h2>
      <p className="hint">Data identitas yang tampil di akun dan riwayat konversimu.</p>
      <label>Nama tampilan<input value={form.display_name} onChange={e => setForm({ ...form, display_name: e.target.value })} placeholder="Nama yang tampil di aplikasi" /></label>
      <label>Nomor telepon<input value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} placeholder="Opsional" /></label>
      <p className="hint">Nama resmi (full name) diatur saat pendaftaran dan hanya dapat diubah lewat bantuan admin.</p>
      <div className="actions">
        <button type="submit" className="btn-neu" disabled={saving}>{saving ? 'Menyimpan…' : 'Simpan profil'}</button>
      </div>
      {saved && <p className="hint" style={{ color: 'hsl(var(--ok))', fontWeight: 700 }}>{saved}</p>}
      {err && <p className="notice err" role="alert"><b>Ada masalah</b><span>{err}</span></p>}
    </form>
  );
}