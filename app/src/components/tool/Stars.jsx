import { Star } from 'lucide-react';
import { usePreferences } from '@/components/preferences/PreferencesProvider';

export function Stars({ value, onSelect, disabled }) {
  const { t } = usePreferences();
  return (
    <div className="flex gap-1.5" role="group" aria-label={t('Pilih rating 1 sampai 5', 'Choose a rating from 1 to 5')}>
      {[1, 2, 3, 4, 5].map(n => (
        <button key={n} type="button" disabled={disabled} aria-pressed={value === n} aria-label={`${n} ${t('bintang', 'stars')}`}
          onClick={() => onSelect?.(n)}
          className={`grid place-items-center w-10 h-10 border-2 border-ink shadow-neu-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2 disabled:opacity-60 ${value >= n ? 'bg-primary text-primary-foreground' : 'bg-card text-muted-foreground'}`}>
          <Star size={20} fill={value >= n ? 'currentColor' : 'none'} aria-hidden="true" />
        </button>
      ))}
    </div>
  );
}

export default Stars;