import { useEffect, useRef, useState } from 'react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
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
  const wrapRef = useRef(null);
  const [shell, setShell] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { pathname } = useLocation();

  // Panel dirender di dalam .konvertin-shell agar CSS bertema tetap berlaku.
  useEffect(() => {
    setShell(wrapRef.current?.closest('.konvertin-shell') ?? null);
  }, [isAuthenticated]);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const name = user?.display_name || user?.full_name || 'Akun';

  const accountLinks = [
    { to: admin ? '/admin' : '/profil', Icon: LayoutDashboard, label: t('Dashboard', 'Dashboard') },
    { to: '/profil/profil', Icon: UserRound, label: t('Profil', 'Profile') },
    { to: '/profil/pengaturan', Icon: Settings, label: t('Pengaturan', 'Settings') },
  ];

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
              <div ref={wrapRef} className="site-account-menu">
                <DropdownMenu.Root modal={false}>
                  <DropdownMenu.Trigger className="account-chip" aria-label={t(`Menu akun ${name}`, `${name} account menu`)} title={name}>
                    <span className="account-chip-avatar" aria-hidden="true">{name.charAt(0).toUpperCase()}</span>
                    <span className="account-chip-name">{name}</span>
                    <ChevronDown className="account-chip-caret" size={14} aria-hidden="true" />
                  </DropdownMenu.Trigger>
                  <DropdownMenu.Portal container={shell}>
                    <DropdownMenu.Content className="site-account-panel account-menu-content" align="end" sideOffset={12} collisionPadding={12} loop>
                      <DropdownMenu.Label className="panel-role">{ROLE_LABEL[roleOf(user)]}</DropdownMenu.Label>
                      {accountLinks.map(({ to, Icon, label }) => (
                        <DropdownMenu.Item key={to} asChild>
                          <Link to={to}><Icon size={16} aria-hidden="true" /> {label}</Link>
                        </DropdownMenu.Item>
                      ))}
                      <DropdownMenu.Separator className="panel-sep" />
                      <DropdownMenu.Item asChild onSelect={() => logout()}>
                        <button type="button"><LogOut size={16} aria-hidden="true" /> {t('Keluar', 'Sign out')}</button>
                      </DropdownMenu.Item>
                    </DropdownMenu.Content>
                  </DropdownMenu.Portal>
                </DropdownMenu.Root>
              </div>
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
                {accountLinks.map(({ to, Icon, label }) => (
                  <li key={to}><Link to={to} onClick={() => setMobileOpen(false)}><Icon size={17} aria-hidden="true" /> {label}</Link></li>
                ))}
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