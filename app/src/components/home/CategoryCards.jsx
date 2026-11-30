import { Link } from 'react-router-dom';
import {
  Image, Music, Film, FileText, File, Table, Presentation, Minimize2, Archive,
  ScanLine, Braces, Code, Globe, BookOpen, Captions, Type, Map, Database,
  Palette, Box, ShieldCheck, Tags,
} from 'lucide-react';
import { TOOLS, CATEGORIES } from '@/data/tools';
import './categories.css';

const ICONS = {
  Image, Music, Film, FileText, File, Table, Presentation, Minimize2, Archive,
  ScanLine, Braces, Code, Globe, BookOpen, Captions, Type, Map, Database,
  Palette, Box, ShieldCheck, Tags,
};

export default function CategoryCards() {
  return (
    <div className="cat-cards">
      {CATEGORIES.map(cat => {
        const tools = TOOLS.filter(t => t.cat === cat.id);
        const ready = tools.filter(t => !t.server).length;
        const Icon = ICONS[cat.icon];
        return (
          <Link key={cat.id} to={`/kategori/${cat.id}`} className="cat-card">
            <span className={`cat-icon ${cat.tone}`}>{Icon ? <Icon size={22} strokeWidth={2.4} /> : null}</span>
            <span className="cat-card-t">{cat.label}</span>
            <span className="cat-card-d">{cat.desc}</span>
            <span className="cat-card-n">
              {ready ? `${ready} siap pakai` : 'Dalam persiapan'}
              {tools.length > ready ? ` · ${tools.length - ready} segera` : ''}
            </span>
          </Link>
        );
      })}
    </div>
  );
}