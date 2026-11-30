import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// Pencatat log aktivitas otomatis — dipanggil oleh workflow (trigger entity/auth).
// Hanya admin/workflow yang boleh memanggil; menulis ke AdminLog lewat service role.
export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const body = await req.json().catch(() => ({}));
    const actor = String(body.actor || user.email || 'sistem').slice(0, 200);
    const action = String(body.action || 'aktivitas').slice(0, 120);
    const detail = String(body.detail || '').slice(0, 500);

    const log = await base44.asServiceRole.entities.AdminLog.create({ actor_email: actor, action, detail });
    return Response.json({ ok: true, id: log.id });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}