import { ShieldX } from 'lucide-react';
import { useAuth } from '@/lib/AuthContext';

export default function BlockedAccount() {
  const { user, logout } = useAuth();
  return <section className="wrap py-20"><div className="panel p-7 max-w-xl mx-auto"><ShieldX className="text-destructive mb-5" size={36} aria-hidden="true" /><h1 className="text-3xl mb-4">Akses akun dibatasi</h1><p className="text-muted-foreground text-sm leading-relaxed">Akun ini diblokir oleh pengelola Konvertin. Halaman akun dan pusat admin tidak dapat digunakan sampai blokir dicabut.</p>{user?.blocked_reason && <p className="border-l-4 border-destructive pl-4 py-2 text-sm">{user.blocked_reason}</p>}<p className="text-sm text-muted-foreground">Hubungi pengelola melalui halaman kontak untuk meminta peninjauan.</p><div className="flex gap-3 mt-6"><a href="/kontak" className="btn-neu sm">Kontak pengelola</a><button type="button" className="btn-neu ghost sm" onClick={() => logout()}>Keluar</button></div></div></section>;
}