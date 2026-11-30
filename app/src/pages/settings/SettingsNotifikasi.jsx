import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';

export default function SettingsNotifikasi() {
  const { user, updateUser } = useAuth();
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    if (user) setForm({
      pref_email_notifications: user.pref_email_notifications !== false,
      pref_product_updates: user.pref_product_updates !== false,
    });
  }, [user]);

  const save = async (e) => {
    e.preventDefault();
    setSaving(true); setSaved(''); setErr('');
    try {
      await updateUser(form);
      setSaved('Preferensi notifikasi tersimpan.');
    } catch (error) {
      setErr('Gagal menyimpan: ' + (error.message || ''));
    } finally {
      setSaving(false);
    }
  };

  if (!form) return <div className="account-card"><div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" /></div>;

  return (
    <form className="account-card" onSubmit={save}>
      <h2>Notifikasi</h2>
      <p className="hint">Pilih pemberitahuan yang ingin kamu terima di email.</p>
      <label className="check-label">
        <input type="checkbox" checked={form.pref_email_notifications} onChange={e => setForm({ ...form, pref_email_notifications: e.target.checked })} />
        Notifikasi hasil konversi lewat email
      </label>
      <label className="check-label">
        <input type="checkbox" checked={form.pref_product_updates} onChange={e => setForm({ ...form, pref_product_updates: e.target.checked })} />
        Kabar tool baru dan pembaruan produk
      </label>
      <div className="actions">
        <button type="submit" className="btn-neu" disabled={saving}>{saving ? 'Menyimpan…' : 'Simpan preferensi'}</button>
      </div>
      {saved && <p className="hint" style={{ color: 'hsl(var(--ok))', fontWeight: 700 }}>{saved}</p>}
      {err && <p className="notice err" role="alert"><b>Ada masalah</b><span>{err}</span></p>}
      <div className="notice" style={{ marginTop: 14 }}>
        <b>Email penting selalu terkirim</b>
        <span>Email verifikasi, reset password, dan tanda terima pembayaran tidak dipengaruhi preferensi ini.</span>
      </div>
    </form>
  );
}