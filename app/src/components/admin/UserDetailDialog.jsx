import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogClose } from '@/components/ui/dialog';
import UserAccountSummary from '@/components/admin/UserAccountSummary';

export default function UserDetailDialog({ detail, onClose, children }) {
  if (!detail) return null;
  return (
    <Dialog open={!!detail} onOpenChange={open => { if (!open) onClose(); }}>
      <DialogContent className="block w-[calc(100%_-_32px)] max-w-[1000px] max-h-[85dvh] overflow-y-auto border-2 border-ink bg-card p-5 sm:p-7 shadow-neu">
        <DialogHeader className="mb-6 border-b border-border pb-5 pr-8 text-left">
          <p className="text-xs font-mono font-bold text-muted-foreground uppercase tracking-wider mb-2">Control Center / Pengguna</p>
          <DialogTitle className="text-xl sm:text-2xl font-extrabold">Data akun terpadu</DialogTitle>
          <DialogDescription className="break-all">{detail.display_name || detail.full_name || 'Pengguna'} · {detail.email}</DialogDescription>
        </DialogHeader>
        <div className="grid lg:grid-cols-[minmax(0,1fr)_310px] gap-7 items-start"><UserAccountSummary detail={detail} /><div>{children}</div></div>
        <div className="flex justify-end border-t border-border mt-7 pt-5"><DialogClose asChild><button type="button" className="btn-neu ghost sm">Tutup detail akun</button></DialogClose></div>
      </DialogContent>
    </Dialog>
  );
}