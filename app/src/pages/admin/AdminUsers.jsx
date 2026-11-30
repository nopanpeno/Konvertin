import { BarChart3, Megaphone, UserCog } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/lib/AuthContext';
import { roleOf, ROLE_LABEL } from '@/lib/account';
import useAdminUsers from '@/components/admin/useAdminUsers';
import UserFilters from '@/components/admin/UserFilters';
import UserTable from '@/components/admin/UserTable';
import UserDetailDialog from '@/components/admin/UserDetailDialog';
import UserNotificationForm from '@/components/admin/UserNotificationForm';
import UserManagementControls from '@/components/admin/UserManagementControls';

export default function AdminUsers() {
  const { user } = useAuth();
  const state = useAdminUsers();
  const { query, mutation, filters, setFilters, detail, setDetail, message } = state;
  return (
    <section className="dashboard-section" style={{ paddingTop: 8 }}>
      <div className="section-heading">
        <div><p className="eyebrow">Akses dan pelanggan</p><h2>Kelola akun user</h2><p className="text-xs text-muted-foreground mt-2">Peran, pembatasan akses, pemberian paket, notifikasi, dan audit perubahan akun.</p></div>
        <div className="flex gap-3"><Link className="btn-neu ghost sm" to="/admin/keamanan"><BarChart3 size={15} />Moderasi</Link><Link className="btn-neu ghost sm" to="/admin/pengumuman"><Megaphone size={15} />Pengumuman</Link></div>
      </div>
      <UserFilters filters={filters} onChange={setFilters} />
      {message && <p className="notice" role="status"><b>Perubahan tersimpan</b><span>{message}</span></p>}
      {mutation.error && <p className="notice err" role="alert"><b>Ada masalah</b><span>{mutation.error.message}</span></p>}
      {query.error ? <p className="notice err" role="alert"><b>Ada masalah</b><span>{query.error.message}</span><button className="btn-neu ghost sm mt-2" onClick={() => query.refetch()}>Coba muat lagi</button></p>
        : query.isPending ? <div role="status" aria-label="Memuat daftar akun" className="w-8 h-8 border-4 border-muted border-t-primary rounded-full animate-spin" />
        : <>
          <p className="text-xs text-muted-foreground mt-3">Halaman {filters.page + 1} · {query.data.items.length} akun ditampilkan{query.data.has_more ? ' · gunakan tombol di bawah untuk memuat halaman berikutnya' : ''}.</p>
          <UserTable items={query.data.items} openDetail={state.openDetail} actorId={user.id} />
          {query.data.has_more && <button type="button" className="btn-neu ghost sm" onClick={() => setFilters(current => ({ ...current, page: current.page + 1 }))}>Halaman berikutnya</button>}
          {filters.page > 0 && <button type="button" className="btn-neu ghost sm" onClick={() => setFilters(current => ({ ...current, page: current.page - 1 }))}>Halaman sebelumnya</button>}
        </>}
      {detail && (
        <UserDetailDialog detail={detail} onClose={() => setDetail(null)}>
          <UserManagementControls detail={detail} actor={user} onAction={state.action} busy={mutation.isPending} error={mutation.error} />
          <div className="mt-7"><UserNotificationForm key={detail.id} form={state.notifForm} onChange={state.setNotifForm} onSubmit={state.send} disabled={detail.loading} /></div>
        </UserDetailDialog>
      )}
      <p className="hint flex items-center gap-2"><UserCog size={14} />Hierarki akses: {ROLE_LABEL.superadmin} → {ROLE_LABEL.staff} → {ROLE_LABEL.admin} → {ROLE_LABEL.user}. Peran kamu: {ROLE_LABEL[roleOf(user)]}.</p>
    </section>
  );
}