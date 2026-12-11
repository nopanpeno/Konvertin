import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, UserRound, Settings, LogOut, Menu, X, LogIn, ChevronDown } from 'lucide-react';
import Logo from '@/components/Logo';
import { useAuth } from '@/lib/AuthContext';
import { roleOf, ROLE_LABEL, isAdminUser } from '@/lib/account';
import AppearanceControls from '@/components/preferences/AppearanceControls';
import { usePreferences } from '@/components/preferences/PreferencesProvider';
import '@/components/home/navbar.css';

const LINKS = [['Tool', '/#tool'], ['Pricing', '/pricing'], ['Blog', '/blog']];

export default function SiteHeader() {
  const { user, isAuthenticated, logout } = useAuth();
  const { t } = usePreferences();
  const admin = isAdminUser(user);
  const menuRef = useRef(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    const close = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) menuRef.current.removeAttribute('open');
    };
    document.addEventListener('click', close);
    return () => document.removeEventListener('click', close);
  }, []);

  useEffect(() => {
    if (menuRef.current) menuRef.current.removeAttribute('open');
    setMobileOpen(false);
  }, [pathname]);

  const name = user?.display_name || user?.full_name || 'Akun';

  const onMenuKeyDown = (e) => {
    const menu = menuRef.current;
    if (e.key !== 'Escape' || !menu?.hasAttribute('open')) return;
    menu.removeAttribute('open');
    menu.querySelector('summary')?.focus();
  };

  return (
    <header className="site-nav">
      <div className="wrap">
        <Link className="site-logo" to="/" aria-label={t('Konvertin, beranda', 'Konvertin, home')}><Logo lockup /></Link>
        <nav aria-label={t('Utama', 'Main navigation')} className="nav-desktop">
          <ul className="nav-list">
            {LINKS.map(([label, to]) => (
              <li key={to}><Link className="nl-link" to={to}>{t(label, label === 'Tool' ? 'Tools' : label)}</Link></li>
            ))}
          </ul>
        </nav>
        <div className="nav-side">
          <AppearanceControls compact />
          <div id="account-login-item" className="nav-desktop">
            {isAuthenticated ? (
              <details ref={menuRef} className="site-account-menu" onKeyDown={onMenuKeyDown}>
                <summary className="account-chip" aria-label={t(`Menu akun ${name}`, `${name} account menu`)} title={name}>
                  <span className="account-chip-avatar" aria-hidden="true">{name.charAt(0).toUpperCase()}</span>
                  <span className="account-chip-name">{name}</span>
                  <ChevronDown className="account-chip-caret" size={14} aria-hidden="true" />
                </summary>
                <div className="site-account-panel">
                  <span className="panel-role">{ROLE_LABEL[roleOf(user)]}</span>
                  <Link to={admin ? '/admin' : '/profil'}><LayoutDashboard size={16} aria-hidden="true" /> {t('Dashboard', 'Dashboard')}</Link>
                  <Link to="/profil/profil"><UserRound size={16} aria-hidden="true" /> {t('Profil', 'Profile')}</Link>
                  <Link to="/profil/pengaturan"><Settings size={16} aria-hidden="true" /> {t('Pengaturan', 'Settings')}</Link>
                  <span className="panel-sep" aria-hidden="true" />
                  <button type="button" onClick={() => logout()}><LogOut size={16} aria-hidden="true" /> {t('Keluar', 'Sign out')}</button>
                </div>
              </details>
            ) : <Link className="account-entry" to="/login">{t('Masuk / Daftar', 'Sign in / Sign up')}</Link>}
          </div>
          <button
            type="button"
            className="nav-burger"
            aria-expanded={mobileOpen}
            aria-controls="nav-mobile"
            aria-label={mobileOpen ? t('Tutup menu', 'Close menu') : t('Buka menu', 'Open menu')}
            onClick={() => setMobileOpen(v => !v)}
          >
            {mobileOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
          </button>
        </div>
      </div>
      {mobileOpen && (
        <div className="nav-mobile" id="nav-mobile">
          <div className="wrap">
            <p className="nav-mobile-label">{t('Menu', 'Menu')}</p>
            <ul className="nav-mobile-list">
              {LINKS.map(([label, to]) => (
                <li key={to}><Link to={to} onClick={() => setMobileOpen(false)}>{t(label, label === 'Tool' ? 'Tools' : label)}</Link></li>
              ))}
            </ul>
            <p className="nav-mobile-label">{t('Akun', 'Account')}</p>
            {isAuthenticated ? (
              <ul className="nav-mobile-list">
                <li><span className="nav-mobile-role">{name} · {ROLE_LABEL[roleOf(user)]}</span></li>
                <li><Link to={admin ? '/admin' : '/profil'} onClick={() => setMobileOpen(false)}><LayoutDashboard size={17} aria-hidden="true" /> {t('Dashboard', 'Dashboard')}</Link></li>
                <li><Link to="/profil/profil" onClick={() => setMobileOpen(false)}><UserRound size={17} aria-hidden="true" /> {t('Profil', 'Profile')}</Link></li>
                <li><Link to="/profil/pengaturan" onClick={() => setMobileOpen(false)}><Settings size={17} aria-hidden="true" /> {t('Pengaturan', 'Settings')}</Link></li>
                <li><button type="button" onClick={() => logout()}><LogOut size={17} aria-hidden="true" /> {t('Keluar', 'Sign out')}</button></li>
              </ul>
            ) : (
              <Link className="btn-neu nav-mobile-login" to="/login"><LogIn size={17} aria-hidden="true" /> {t('Masuk / Daftar', 'Sign in / Sign up')}</Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}