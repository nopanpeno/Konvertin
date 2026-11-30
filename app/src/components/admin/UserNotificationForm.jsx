import { useState } from 'react';

export default function UserNotificationForm({ form, onChange, onSubmit, disabled }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const send = async event => {
    event.preventDefault(); setSaving(true); setError(''); setSent(false);
    try { await onSubmit(event); setSent(true); }
    catch (e) { setError(e.message || 'Notifikasi gagal dikirim.'); }
    finally { setSaving(false); }
  };
  return (
    <form className="border-2 border-ink bg-card p-5 shadow-neu-sm self-start min-w-0" onSubmit={send}>
      <h3 className="text-base mb-2">Kirim notifikasi</h3>
      <p className="text-sm text-muted-foreground mb-5">Pemberitahuan akan tampil di dashboard akun ini.</p>
      <fieldset className="border-0 p-0 m-0 min-w-0 space-y-4" disabled={saving || disabled}>
        <label className="block text-sm font-bold">Jenis<select className="neu-input mt-2 border-2" value={form.kind} onChange={e => onChange({ ...form, kind: e.target.value })}><option value="info">Informasi</option><option value="warning">Peringatan</option><option value="critical">Peringatan keras</option></select></label>
        <label className="block text-sm font-bold">Judul<input className="neu-input mt-2 border-2" required maxLength={120} value={form.title} onChange={e => onChange({ ...form, title: e.target.value })} /></label>
        <label className="block text-sm font-bold">Pesan<textarea className="neu-input mt-2 border-2 resize-y" rows={4} required maxLength={3000} value={form.message} onChange={e => onChange({ ...form, message: e.target.value })} /></label>
        <button className="btn-neu sm w-full" type="submit">{saving ? 'Mengirim…' : 'Kirim notifikasi'}</button>
      </fieldset>
      {error && <p role="alert" className="text-destructive text-sm mt-4">{error}</p>}
      {sent && <p role="status" className="text-ok text-sm mt-4">Notifikasi berhasil dikirim.</p>}
    </form>
  );
}