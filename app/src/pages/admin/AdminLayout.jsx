import React, { useState } from 'react';
import { Outlet, Link, useLocation, Navigate } from 'react-router-dom';
import { useAuth } from '@/lib/AuthContext';
import { roleOf, isAdminUser } from '@/lib/account';
import {
  LayoutDashboard, BarChart3, Users, ScrollText, SlidersHorizontal, Boxes, Plug,
  Layers, Server, Package, Wallet, ShieldAlert, LifeBuoy, Megaphone,
  Home, LogOut, Menu, X, ShieldCheck,
} from 'lucide-react';
import '@/components/dashboard/dashboards.css';
import '@/pages/admin/admin-extras.css';

const MENU_GROUPS = [
  ['Main Dashboard', [
    ['Control Center', '/admin', LayoutDashboard],
    ['Analitik & Laporan', '/admin/analitik', BarChart3],
  ]],
  ['Pengguna & Tim', [
    ['Akun User', '/admin/pengguna', Users],
    ['Log Admin', '/admin/log', ScrollText],
  ]],
  ['Akses & Moderasi', [
    ['Blokir & Akses', '/admin/blokir', ShieldAlert],
  ]],
  ['Manajemen Layanan', [
    ['Konverter & Batas', '/admin/konverter', SlidersHorizontal],
    ['Katalog & Status Tool', '/admin/katalog', Boxes],
    ['Integrasi & API', '/admin/integrasi', Plug],
  ]],
  ['Sistem & Infrastruktur', [
    ['Antrean', '/admin/antrean', Layers],
    ['Kesehatan Server', '/admin/server', Server],
  ]],
  ['Monetisasi & Keuangan', [
    ['Paket', '/admin/paket', Package],
    ['Pembayaran', '/admin/pembayaran', Wallet],
  ]],
  ['Keamanan & Moderasi', [
    ['Sistem Keamanan', '/admin/keamanan', ShieldAlert],
  ]],
  ['Support & Informasi', [
    ['Bantuan', '/admin/bantuan', LifeBuoy],
    ['Pengumuman', '/admin/pengumuman', Megaphone],
  ]],
];

const OWNER_ONLY = new Set([
  '/admin/paket', '/admin/pembayaran', '/admin/log', '/admin/analitik',
  '/admin/katalog', '/admin/integrasi', '/admin/server', '/admin/keamanan',
  '/admin/blokir',
]);

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const role = roleOf(user);
  const owner = role === 'superadmin';

  if (!isAdminUser(user)) {
    return (
      <div className="account-wrap">
        <p className="eyebrow">Konvertin · Control center</p>
        <h1>Akses ditolak</h1>
        <p className="muted">Halaman ini khusus admin. Akun kamu terdaftar sebagai user biasa.</p>
        <Link to="/" className="btn-neu">Kembali ke beranda</Link>
      </div>
    );
  }
  if (!owner && OWNER_ONLY.has(pathname)) return <Navigate to="/admin" replace />;

  const side = (
    <div className="admin-side">
      <Link to="/" className="admin-side-brand">
        <ShieldCheck size={20} aria-hidden="true" />
        <span>Control center</span>
      </Link>
      <nav aria-label="Navigasi admin">
        {MENU_GROUPS.map(([group, items]) => {
          const menu = items.filter(([, to]) => owner || !OWNER_ONLY.has(to));
          if (!menu.length) return null;
          return (
            <div key={group}>
              <span className="group-label">{group}</span>
              {menu.map(([label, to, Icon]) => (
                <Link key={to} to={to} className={pathname === to ? 'current' : ''} onClick={() => setOpen(false)}>
                  <Icon size={17} aria-hidden="true" /> {label}
                </Link>
              ))}
            </div>
          );
        })}
      </nav>
      <div className="admin-side-foot">
        <Link to="/"><Home size={17} aria-hidden="true" /> Beranda</Link>
        <button type="button" onClick={() => logout()}><LogOut size={17} aria-hidden="true" /> Keluar</button>
      </div>
    </div>
  );

  return (
    <div className="account-wrap dashboard-page admin-page">
      <div className="admin-mobile-bar">
        <button type="button" className="btn-neu sm" onClick={() => setOpen(v => !v)} aria-expanded={open}>
          {open ? <X size={16} /> : <Menu size={16} />} Menu admin
        </button>
        <span className="status-pill pending">{owner ? 'Superadmin' : 'Admin'}</span>
      </div>
      <div className="admin-shell">
        <aside className={open ? 'admin-side-wrap show' : 'admin-side-wrap'}>{side}</aside>
        <main>
          <div className="account-hero account-card" style={{ marginTop: 18 }}>
            <div>
              <p className="eyebrow">Konvertin · Control center</p>
              <h1 className="admin-title">Pusat Admin</h1>
              <p className="muted">{user.email}</p>
              <span className="status-pill pending">{owner ? 'Admin pusat · pemilik' : 'Admin · fitur inti'}</span>
            </div>
          </div>
          <div className={`role-strip role-${role}`}><span className="role-tag"><i aria-hidden="true" />Mode akses: {owner ? 'Superadmin · kontrol penuh' : 'Admin · fitur inti'}</span></div>
          <Outlet />
        </main>
      </div>
    </div>
  );
}