import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user || user.role !== 'admin') return Response.json({ error: 'unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const title = String(body.title || '').trim().slice(0, 120);
    const message = String(body.message || '').trim().slice(0, 2000);
    const kind = ['info', 'maintenance', 'warning'].includes(body.kind) ? body.kind : 'info';
    if (!title || !message) return Response.json({ error: 'title_and_message_required' }, { status: 400 });

    const svc = base44.asServiceRole;
    const batch = (await svc.entities.User.list({ limit: 500 })).items || [];
    let sent = 0;
    for (const u of batch) {
      try {
        await svc.integrations.Core.SendEmail({
          to: u.email,
          template_name: 'AnnouncementNew',
          variables: { announcement_title: title, announcement_message: message, announcement_kind: kind },
        });
        sent++;
      } catch { /* satu gagal tidak menghentikan sisanya */ }
    }
    return Response.json({ ok: true, recipients: sent });
  } catch (error) {
    console.error('sendAnnouncementEmail error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}