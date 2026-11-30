import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// Hapus log aktivitas (AdminLog) yang berusia lebih dari 24 jam.
// Dipanggil oleh workflow terjadwal "Bersihkan Log" setiap jam (Asia/Jakarta).
export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'forbidden' }, { status: 403 });

    const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    let deleted = 0;
    let hasMore = true;
    let guard = 0;
    while (hasMore && guard < 50) {
      guard++;
      const res = await base44.asServiceRole.entities.AdminLog.deleteMany({ created_date: { $lt: cutoff } });
      const n = (res && (res.deleted ?? res.deletedCount ?? res.count)) || 0;
      deleted += n;
      hasMore = !!(res && res.has_more) && n > 0;
    }
    return Response.json({ ok: true, deleted, cutoff });
  } catch (error) {
    console.error('cleanOldLogs gagal:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}