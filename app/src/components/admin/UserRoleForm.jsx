import { useState } from 'react';
import { ROLE_LABEL } from '@/lib/account';
const RANK = { superadmin: 4, staff: 3, admin: 2, user: 1 };
export default function UserRoleForm({ detail, actorLevel, onAction }) {
  const [level, setLevel] = useState(detail.admin_level);
  return <form onSubmit={event => { event.preventDefault(); onAction('role', { level }); }} className="border border-border p-4"><h4 className="font-bold text-sm mb-3">Peran pengelola</h4><label className="text-xs font-bold block">Posisi akun<select className="neu-input mt-2 text-sm" value={level} onChange={event => setLevel(event.target.value)}>{Object.entries(RANK).filter(([, rank]) => rank < RANK[actorLevel]).map(([key]) => <option key={key} value={key}>{ROLE_LABEL[key]}</option>)}</select></label><button className="btn-neu ghost sm mt-4" type="submit" disabled={level === detail.admin_level}>Simpan peran</button><p className="text-xs text-muted-foreground mt-3 mb-0">Peran setara/lebih tinggi tidak dapat diubah. Admin pusat pemilik tetap dilindungi.</p></form>;
}