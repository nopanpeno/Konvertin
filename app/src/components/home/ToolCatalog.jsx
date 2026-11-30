import { useState } from 'react';
import { Link } from 'react-router-dom';
import { TOOLS, CATEGORIES, CAT_LABEL } from '@/data/tools';
import SectionHeading from '@/components/home/SectionHeading';
import ToolSearch from '@/components/home/ToolSearch';
import CategoryCards from '@/components/home/CategoryCards';
import { usePreferences } from '@/components/preferences/PreferencesProvider';

export default function ToolCatalog() {
  const { t } = usePreferences();
  const [search, setSearch] = useState('');
  const term = search.trim().toLowerCase();
  const matches = tool => !term || `${tool.title} ${tool.short} ${tool.formats || ''} ${tool.slug}`.toLowerCase().includes(term);
  const visible = TOOLS.filter(matches);
  return (
    <section className="block" id="tool">
      <div className="wrap home-section-wrap">
        <SectionHeading number="01" kicker="WORKSPACE" title={t('Pilih kategori konversi', 'Choose a conversion category')} intro={t('Temukan kategori yang pas, lalu buka daftar lengkapnya dengan pencarian dan filter format.', 'Choose a category, then explore its tools with search and format filters.')}>
          <div className="tool-count"><strong>{TOOLS.length}</strong><span>{t('opsi konversi', 'conversion options')}</span></div>
        </SectionHeading>
        <ToolSearch value={search} onChange={setSearch} />
        {term ? (
          <div className="cat" data-cat="hasil">
            <h3>{t('Hasil pencarian', 'Search results')} ({visible.length})</h3>
            <ul className="tool-list">
              {visible.slice(0, 12).map(tool => (
                <li key={tool.slug}>
                  <Link to={`/tool/${tool.slug}`}>
                    <span><span className="t">{tool.title}</span><span className="s">{CAT_LABEL[tool.cat]} · {tool.short}</span></span>
                    <span className={tool.server ? 'tag-soon' : 'tag on'}>{tool.server ? t('Segera', 'Coming soon') : t('Di browser', 'In browser')}</span>
                  </Link>
                </li>
              ))}
            </ul>
            {visible.length > 12 && <p style={{ marginTop: 12 }}><Link className="btn-neu ghost sm" to={`/kategori/semua?q=${encodeURIComponent(term)}`}>{t('Lihat semua', 'View all')} {visible.length} {t('hasil', 'results')}</Link></p>}
            {!visible.length && <p className="empty" role="status">{t('Tidak ada tool yang cocok. Coba kata lain, misalnya nama format.', 'No matching tools. Try another term, such as a file format.')}</p>}
          </div>
        ) : (
          <CategoryCards />
        )}
      </div>
    </section>
  );
}