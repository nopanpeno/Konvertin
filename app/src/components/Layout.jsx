import { Outlet, useLocation } from 'react-router-dom';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import '@/components/home/home.css';

export default function Layout() {
  const { pathname } = useLocation();
  return (
    <div className={`konvertin-shell min-h-screen flex flex-col${pathname === '/' ? ' home-page' : ''}`}>
      <a className="skip" href="#main">Lewati ke isi</a>
      <SiteHeader />
      <main id="main" className="flex-1"><Outlet /></main>
      <SiteFooter />
    </div>
  );
}