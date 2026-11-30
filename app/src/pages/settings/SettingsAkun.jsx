import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { roleOf, ROLE_LABEL, formatDateTime } from '@/lib/account';

export default function SettingsAkun() {
  const { user, logout } = useAuth();
  return (
    <div className="account-card">
      <h2>Akun</h2>
      <p className="hint">Identitas yang dipakai untuk masuk ke Konvertin.</p>
      <label>Email (identitas masuk)<input value={user?.email || ''} disabled readOnly /></label>
      <div className="actions" style={{ margin: '14px 0' }}>
        <span className="status-pill active">{ROLE_LABEL[roleOf(user)]}</span>
      </div>
      <p className="hint">Terdaftar sejak {user?.created_date ? formatDateTime(user.created_date) : '—'}. Role akun hanya dapat diubah oleh admin.</p>
      <div className="actions">
        <button type="button" className="btn-neu ghost" onClick={() => logout()}>Keluar dari sesi ini</button>
      </div>
      <div className="notice" style={{ marginTop: 14 }}>
        <b>Perlu hapus akun?</b>
        <span>Ajukan lewat halaman Bantuan di Dashboard; penghapusan diproses oleh admin bersama datanya.</span>
      </div>
    </div>
  );
}