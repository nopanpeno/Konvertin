import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const toolTitle = String(body.tool_title || '').trim().slice(0, 100);
    const fileName = String(body.file_name || '').trim().slice(0, 200);
    const status = body.status === 'failed' ? 'failed' : 'success';
    const message = String(body.message || '').trim().slice(0, 500);
    if (!toolTitle) return Response.json({ error: 'tool_title_required' }, { status: 400 });

    await base44.asServiceRole.integrations.Core.SendEmail({
      to: user.email,
      template_name: 'ConversionDone',
      variables: {
        tool_title: toolTitle,
        file_name: fileName || 'hasil konversi',
        conversion_status: status,
        conversion_message: message,
      },
    });
    return Response.json({ ok: true });
  } catch (error) {
    console.error('sendConversionEmail error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}