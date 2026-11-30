import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const OWNER = 'setara.sea@gmail.com';
const LEVELS = { superadmin: 4, staff: 3, admin: 2, user: 1 };
const levelOf = u => u.role !== 'admin' ? 'user' : u.email === OWNER ? 'superadmin' : (['superadmin', 'staff', 'admin'].includes(u.admin_level) ? u.admin_level : 'admin');
const profile = u => ({ id: u.id, email: u.email, full_name: u.full_name, display_name: u.display_name || '', phone: u.phone || '', role: u.role, admin_level: levelOf(u), account_status: u.account_status === 'blocked' || u.role === 'blocked' ? 'blocked' : 'active', blocked_reason: u.blocked_reason || '', blocked_at: u.blocked_at || '', created_date: u.created_date, pref_email_notifications: u.pref_email_notifications !== false });
const reject = (message, status = 400) => Response.json({ error: message }, { status });

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    if (!(await base44.auth.isAuthenticated())) return reject('Silakan masuk.', 401);
    const actor = await base44.auth.me();
    if (!actor || actor.role !== 'admin' || actor.account_status === 'blocked') return reject('Akses pengelolaan ditolak.', 403);
    const level = levelOf(actor), rank = LEVELS[level], service = base44.asServiceRole.entities;
    const body = await req.json(), action = body.action || 'list';
    if (action === 'stats') {
      const all = await service.User.filter({}, '-created_date', 10000, 0);
      const rows = Array.isArray(all) ? all : all.items || [];
      return Response.json({ total: rows.length, blocked: rows.filter(u => u.account_status === 'blocked' || u.role === 'blocked').length });
    }
    if (action === 'list') {
      const page = Math.max(0, Math.min(10000, Number(body.page) || 0)), query = {}, search = String(body.search || '').trim().slice(0, 120);
      if (search) { const pattern = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); query.$or = ['email', 'full_name', 'display_name'].map(field => ({ [field]: { $regex: pattern, $options: 'i' } })); }
      if (['superadmin', 'staff', 'admin'].includes(body.level)) { query.role = 'admin'; query.admin_level = body.level; }
      if (body.level === 'user') query.role = 'user';
      if (['active', 'blocked'].includes(body.status)) query.account_status = body.status;
      const records = await service.User.filter(query, '-created_date', 51, page * 50), rows = Array.isArray(records) ? records : records.items || [], selected = rows.slice(0, 50);
      const emails = selected.map(u => u.email);
      const [counts, subscriptions] = emails.length ? await Promise.all([
        service.Conversion.aggregate({ query: { user_email: { $in: emails } }, groupBy: 'user_email' }),
        service.Subscription.filter({ user_email: { $in: emails }, status: 'active', $or: [{ expires_date: { $gt: new Date().toISOString() } }, { expires_date: { $exists: false } }, { expires_date: '' }, { expires_date: null }] }, { sort: '-created_date', limit: 100 }),
      ]) : [{ rows: [] }, { items: [] }];
      const conv = Object.fromEntries(counts.rows.map(row => [row.user_email, row.count])), subs = {};
      subscriptions.items.forEach(sub => { if (!subs[sub.user_email]) subs[sub.user_email] = { plan: sub.plan, expires_date: sub.expires_date }; });
      return Response.json({ items: selected.map(u => ({ ...profile(u), conversions: conv[u.email] || 0, subscription: subs[u.email] || null })), has_more: rows.length > 50, page, actor_level: level });
    }
    if (!body.user_id || typeof body.user_id !== 'string' || body.user_id.length > 100) return reject('Pilih akun yang valid.');
    const target = await service.User.get(body.user_id); if (!target) return reject('Akun tidak ditemukan.', 404);
    if (action === 'detail') {
      const query = { user_email: target.email }, options = { sort: '-created_date', limit: 10 };
      const [conv, pay, fbk, notifs] = await Promise.all([service.Conversion.filter(query, { ...options, fields: ['tool_title', 'status', 'created_date'] }), service.Payment.filter(query, { ...options, fields: ['invoice_no', 'amount', 'currency', 'status', 'created_date'] }), service.Feedback.filter(query, { ...options, fields: ['subject', 'status', 'created_date'] }), service.Notification.filter(query, options)]);
      return Response.json({ ...profile(target), conv: conv.items, pay: pay.items, fbk: fbk.items, notifs: notifs.items });
    }
    if (!['role', 'block', 'unblock', 'notify', 'profile', 'preferences', 'delete', 'grant'].includes(action)) return reject('Tindakan tidak dikenal.');
    if (target.id === actor.id || target.email === OWNER || LEVELS[levelOf(target)] >= rank) return reject('Akun sendiri dan akun setara/lebih tinggi dilindungi.', 403);
    if (level === 'admin' && action !== 'notify') return reject('Tim admin hanya dapat mengirim notifikasi ke pengguna biasa.', 403);
    if (['delete', 'grant'].includes(action) && level !== 'superadmin') return reject('Tindakan ini hanya untuk admin pusat.', 403);
    let data = null;
    if (action === 'role') {
      if (!Object.hasOwn(LEVELS, body.level) || LEVELS[body.level] >= rank) return reject('Peran tujuan tidak boleh setara atau melebihi peran pengelola.', 403);
      await service.User.update(target.id, { role: body.level === 'user' ? 'user' : 'admin', admin_level: body.level });
    } else if (action === 'block' || action === 'unblock') {
      const reason = String(body.reason || '').trim(); if (action === 'block' && (reason.length < 5 || reason.length > 500)) return reject('Alasan blokir harus 5–500 karakter.');
      await service.User.update(target.id, { account_status: action === 'block' ? 'blocked' : 'active', blocked_reason: action === 'block' ? reason : '', blocked_at: action === 'block' ? new Date().toISOString() : '', blocked_by: action === 'block' ? actor.id : '' });
    } else if (action === 'notify') {
      const title = String(body.title || '').trim(), message = String(body.message || '').trim();
      if (!['info', 'warning', 'critical'].includes(body.kind) || !title || title.length > 120 || !message || message.length > 3000) return reject('Jenis, judul, atau pesan notifikasi tidak valid.');
      data = await service.Notification.create({ user_email: target.email, kind: body.kind, title, message });
    } else if (action === 'profile') {
      const name = String(body.display_name || '').trim(), phone = String(body.phone || '').trim(); if (!name || name.length > 100 || phone.length > 40) return reject('Nama wajib diisi, maksimal 100 karakter; telepon maksimal 40 karakter.');
      await service.User.update(target.id, { display_name: name, phone });
    } else if (action === 'preferences') {
      if (typeof body.enabled !== 'boolean') return reject('Preferensi tidak valid.');
      await service.User.update(target.id, { pref_email_notifications: body.enabled });
    } else if (action === 'grant' || action === 'delete') {
      const active = await service.Subscription.filter({ user_email: target.email, status: 'active' }, { limit: 50 });
      if (active.items.some(sub => sub.stripe_subscription_id && (!sub.expires_date || new Date(sub.expires_date) > new Date()))) return reject('Kelola atau batalkan langganan Stripe aktif terlebih dahulu.');
      if (action === 'delete') { if (body.confirm_email !== target.email) return reject('Ketik ulang email akun untuk mengonfirmasi penghapusan.'); await service.User.delete(target.id); }
      else {
        if (!['premium', 'pro'].includes(body.plan)) return reject('Paket pemberian tidak valid.');
        if (active.items.length) return reject('Akun masih mempunyai paket aktif. Tunggu masa berlakunya berakhir.');
        const expires = new Date(); expires.setMonth(expires.getMonth() + 1);
        await service.Subscription.create({ user_email: target.email, user_name: target.display_name || target.full_name || '', plan: body.plan, period: 'monthly', status: 'active', started_date: new Date().toISOString(), expires_date: expires.toISOString() });
        await service.Notification.create({ user_email: target.email, kind: 'info', title: 'Paket diaktifkan', message: `Paket ${body.plan} diberikan pengelola selama satu bulan.` });
      }
    }
    await service.AdminLog.create({ actor_email: actor.email, action: `akun.${action}`, detail: `${target.email}${action === 'role' ? ` → ${body.level}` : action === 'block' ? `: ${String(body.reason).trim()}` : ''}` });
    return Response.json({ success: true, notification: data, account: action === 'delete' ? null : profile(await service.User.get(target.id)) });
  } catch (error) {
    console.error('Pengelolaan akun gagal:', error.message);
    return reject(error.message || 'Pengelolaan akun gagal.', error.status === 401 ? 401 : 500);
  }
}