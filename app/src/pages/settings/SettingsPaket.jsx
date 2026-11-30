import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { LoaderCircle } from 'lucide-react';
import { useAuth } from '@/lib/AuthContext';
import { getAccountState, formatDateTime } from '@/lib/account';
import { usePreferences } from '@/components/preferences/PreferencesProvider';
import { Progress } from '@/components/ui/progress';

export default function SettingsPaket() {
  const { user } = useAuth();
  const { t } = usePreferences();
  const { data, isPending, error } = useQuery({ queryKey: ['account-settings', user.id], queryFn: () => getAccountState(user) });
  return (
    <div className="account-card">
      <h2>{t('Paket & kuota', 'Plan & usage')}</h2>
      <p className="hint">{t('Paket aktif dan penggunaan konversimu hari ini.', 'Your active plan and today’s conversion usage.')}</p>
      {isPending ? <p role="status" className="flex items-center gap-2 text-muted-foreground"><LoaderCircle className="animate-spin" size={20} />{t('Memuat paket…', 'Loading plan…')}</p> : error ? <p className="notice err" role="alert">{error.message}</p> : <>
        <div className="flex items-center justify-between gap-3 flex-wrap"><h3>{data.plan.name}</h3><span className="status-pill active">{t('Aktif', 'Active')}</span></div>
        <p className="hint">{data.activeSub ? `${t('Berlaku sampai', 'Valid until')} ${data.activeSub.expires_date ? formatDateTime(data.activeSub.expires_date) : t('tidak ditentukan', 'not specified')}` : t('Paket gratis aktif. Pilih paket berbayar untuk batas penggunaan lebih besar.', 'Your free plan is active. Choose a paid plan for higher usage limits.')}</p>
        <div className="settings-plan-stats">
          <div><span>{t('Konversi hari ini', 'Conversions today')}</span><strong>{data.used} / {data.plan.daily_quota}</strong></div>
          <div><span>{t('Sisa kuota', 'Remaining quota')}</span><strong>{data.remaining}</strong></div>
          <div><span>{t('Batas paket per file', 'Plan file limit')}</span><strong>{data.plan.max_file_mb} MB</strong></div>
        </div>
        <Progress value={Math.min(100, data.plan.daily_quota ? data.used / data.plan.daily_quota * 100 : 0)} aria-label={t('Penggunaan kuota harian', 'Daily quota usage')} />
        <p className="hint mt-3">{t('Batas masing-masing tool tetap berlaku.', 'Individual tool limits still apply.')}</p>
      </>}
      <div className="actions mt-6">
        <Link className="btn-neu" to="/profil">{t('Kelola langganan', 'Manage subscription')}</Link>
        <Link className="btn-neu ghost" to="/pricing">{t('Bandingkan paket', 'Compare plans')}</Link>
      </div>
    </div>
  );
}