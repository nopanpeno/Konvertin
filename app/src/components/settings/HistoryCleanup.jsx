import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { usePreferences } from '@/components/preferences/PreferencesProvider';
import { AlertDialog, AlertDialogTrigger, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction } from '@/components/ui/alert-dialog';

export default function HistoryCleanup() {
  const { user } = useAuth();
  const { t } = usePreferences();
  const client = useQueryClient();
  const [open, setOpen] = useState(false);
  const query = { created_by_id: user.id };
  const count = useQuery({ queryKey: ['settings-history', user.id], queryFn: () => base44.entities.Conversion.count(query) });
  const deletion = useMutation({
    mutationFn: () => base44.entities.Conversion.deleteMany(query),
    onSuccess: async () => { await client.invalidateQueries({ queryKey: ['settings-history', user.id] }); setOpen(false); },
  });
  return (
    <div className="settings-subsection settings-danger-zone">
      <h3>{t('Hapus riwayat konversi', 'Clear conversion history')}</h3>
      <p className="hint" aria-live="polite">{count.isPending ? t('Memuat jumlah riwayat…', 'Loading history count…') : `${count.data ?? '—'} ${t('catatan konversi di akun ini.', 'conversion records in this account.')}`}</p>
      <p className="hint">{t('Penghapusan ini hanya menghapus catatan dan tautan hasil dari akunmu, bukan file yang sudah diunduh atau file fisik di penyimpanan.', 'This removes records and result links from your account, not downloaded files or physical files in storage.')}</p>
      {count.error && <p className="notice err" role="alert">{count.error.message}</p>}
      <AlertDialog open={open} onOpenChange={value => { if (!deletion.isPending) { setOpen(value); deletion.reset(); } }}>
        <AlertDialogTrigger asChild><button type="button" className="btn-neu ghost sm" disabled={count.isPending || !count.data}><Trash2 size={16} />{t('Hapus seluruh riwayat saya', 'Clear my entire history')}</button></AlertDialogTrigger>
        <AlertDialogContent className="w-[calc(100%_-_32px)] max-w-lg border-2 border-ink bg-card shadow-neu">
          <AlertDialogHeader><AlertDialogTitle>{t('Hapus semua riwayat akun ini?', 'Clear all history for this account?')}</AlertDialogTitle><AlertDialogDescription>{t('Semua catatan konversimu akan dihapus dan tidak dapat dipulihkan dari aplikasi. Riwayat pengguna lain tidak berubah.', 'All your conversion records will be removed and cannot be restored from the app. Other users’ history will not change.')}</AlertDialogDescription></AlertDialogHeader>
          {deletion.error && <p className="text-destructive text-sm" role="alert">{deletion.error.message}</p>}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deletion.isPending}>{t('Batal', 'Cancel')}</AlertDialogCancel>
            <AlertDialogAction disabled={deletion.isPending} className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={e => { e.preventDefault(); deletion.mutate(); }}>{deletion.isPending ? t('Menghapus…', 'Deleting…') : t('Ya, hapus riwayat', 'Yes, clear history')}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}