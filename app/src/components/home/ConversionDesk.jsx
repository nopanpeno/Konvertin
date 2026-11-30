import { ArrowDown, ArrowUpRight, FileImage, Check, ShieldCheck } from 'lucide-react';
import { usePreferences } from '@/components/preferences/PreferencesProvider';
import '@/components/home/conversion-desk.css';

export default function ConversionDesk() {
  const { t } = usePreferences();
  return (
    <div className="conversion-desk" aria-hidden="true">
      <div className="desk-backplate" />
      <div className="desk-window">
        <div className="desk-titlebar"><span><i /><i /><i /></span><b>FILE WORKSPACE</b><ArrowUpRight size={17} /></div>
        <div className="desk-content">
          <div className="desk-step"><span>01 / INPUT</span><span>PNG</span></div>
          <div className="desk-file"><span className="desk-file-icon"><FileImage size={30} strokeWidth={1.5} /></span><div><strong>studio-photo.png</strong><small>{t('Satu file. Banyak kemungkinan.', 'One file. More possibilities.')}</small></div></div>
          <div className="desk-transition"><span /><ArrowDown size={22} /><b>{t('UBAH FORMAT', 'CONVERT FORMAT')}</b><span /></div>
          <div className="desk-output"><div className="desk-step"><span>02 / OUTPUT</span><span><Check size={14} /> WEBP</span></div><strong>studio-photo.webp</strong><small>{t('Format baru. Siap digunakan.', 'New format. Ready to use.')}</small></div>
          <div className="desk-footer"><ShieldCheck size={16} /><span>{t('Diproses di browser kamu', 'Processed in your browser')}</span></div>
        </div>
      </div>
      <span className="desk-stamp">BROWSER<br /><b>FIRST.</b></span>
      <span className="desk-caption">{t('FILE KAMU. KENDALI KAMU.', 'YOUR FILES. YOUR CONTROL.')}</span>
    </div>
  );
}