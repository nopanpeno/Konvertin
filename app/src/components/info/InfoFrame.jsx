import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import '@/pages/pages.css';

export default function InfoFrame({ eyebrow, title, intro, aside, children }) {
  return (
    <div className="info-page">
      <nav className="info-crumb" aria-label="Jejak halaman"><Link to="/">Beranda</Link><span>/</span><span>{eyebrow}</span></nav>
      <header className="info-hero">
        <div><span className="info-eyebrow">{eyebrow}</span><h1>{title}</h1><p>{intro}</p></div>
        <div className="info-stamp"><ArrowUpRight size={32} aria-hidden="true" /><span>KONVERTIN</span><strong>{aside}</strong></div>
      </header>
      {children}
    </div>
  );
}