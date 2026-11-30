import React from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '@/lib/AuthContext';
import { isAdminUser } from '@/lib/account';
import '@/components/dashboard/dashboards.css';

export default function Akun() {
  const { user, isAuthenticated } = useAuth();
  if (isAuthenticated) return <Navigate to={isAdminUser(user) ? '/admin' : '/profil'} replace />;
  return (
    <div className="account-wrap">
      <p className="eyebrow">Ruang kerja Konvertin</p>
      <h1>Akun Konvertin</h1>
      <p className="muted">Masuk atau buat akun gratis untuk menyimpan riwayat konversi, memantau kuota, dan berlangganan Premium.</p>
      <div className="account-columns">
        <div className="account-card">
          <p className="eyebrow">Selamat datang kembali</p>
          <h2>Masuk</h2>
          <p className="muted">Gunakan email dan password, atau akun Google resmi.</p>
          <Link to="/login" className="btn-neu w-full">Masuk ke akun</Link>
          <Link to="/forgot-password" className="hint block mt-3">Lupa password?</Link>
        </div>
        <div className="account-card">
          <p className="eyebrow">Mulai gratis</p>
          <h2>Buat akun</h2>
          <p className="muted">Paket Free aktif otomatis: 20 konversi per hari, file sampai 20 MB.</p>
          <Link to="/register" className="btn-neu ghost w-full">Buat akun gratis</Link>
        </div>
      </div>
      <p className="hint">Riwayat menyimpan metadata aktivitas dan hasil konversi, bukan isi file sumber; file sumber tidak pernah meninggalkan browser kamu.</p>
    </div>
  );
}