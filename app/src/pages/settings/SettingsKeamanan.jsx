import { Link } from 'react-router-dom';
import { useAuth } from '@/lib/AuthContext';
import { roleOf, ROLE_LABEL } from '@/lib/account';

export default function SettingsKeamanan() {
  const { user, logout } = useAuth();
  return (
    <div className="account-card">
      <h2>Keamanan</h2>
      <p className="hint">Kendali akses dan kredensial akunmu.</p>
      <label>Password<input value="••••••••" disabled readOnly /></label>
      <div className="actions">
        <Link className="btn-neu sm" to="/forgot-password">Ganti password lewat email</Link>
      </div>
      <p className="hint" style={{ marginTop: 12 }}>Role akun: <b>{ROLE_LABEL[roleOf(user)]}</b> — diatur oleh admin.</p>
      <div className="actions" style={{ marginTop: 12 }}>
        <button type="button" className="btn-neu ghost" onClick={() => logout()}>Akhiri sesi (keluar)</button>
      </div>
      <div className="notice" style={{ marginTop: 14 }}>
        <b>Satu sesi per perangkat</b>
        <span>Sesi aktif berakhir otomatis saat kamu keluar atau setelah waktu login habis. Verifikasi dua langkah belum tersedia.</span>
      </div>
    </div>
  );
}