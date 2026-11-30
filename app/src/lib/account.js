import { base44 } from '@/api/base44Client';

export const SUPERADMIN_EMAIL = 'setara.sea@gmail.com';

export function roleOf(user) {
  if (!user) return 'guest';
  if (user.account_status === 'blocked' || user.role === 'blocked') return 'blocked';
  if (user.role !== 'admin') return 'user';
  if (user.email === SUPERADMIN_EMAIL) return 'superadmin';
  return ['superadmin', 'staff', 'admin'].includes(user.admin_level) ? user.admin_level : 'admin';
}

export const ROLE_LABEL = { superadmin: 'Admin Pusat', staff: 'Staff Admin', admin: 'Tim Admin', user: 'Pengguna', blocked: 'Diblokir', guest: 'Pengunjung' };

export function isAdminUser(user) {
  const r = roleOf(user);
  return ['superadmin', 'staff', 'admin'].includes(r);
}

export function todayStartISO() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
}

export function formatBytes(n) {
  if (!n && n !== 0) return '—';
  if (n < 1024) return n + ' B';
  if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB';
  return (n / (1024 * 1024)).toFixed(2) + ' MB';
}

export function formatIDR(n) {
  if (!n) return 'Gratis';
  return 'Rp ' + Number(n).toLocaleString('id-ID');
}

export function formatDateTime(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export async function getAccountState(user) {
  const [{ items: plans }, { items: settings }] = await Promise.all([
    base44.entities.Plan.filter({ active: true }, { limit: 10 }),
    base44.entities.Setting.list({ limit: 1 }),
  ]);
  const setting = settings[0] || {};
  const { items: subs } = await base44.entities.Subscription.filter(
    { user_email: user.email, status: 'active', $or: [
      { expires_date: { $gt: new Date().toISOString() } },
      { expires_date: { $exists: false } },
      { expires_date: '' },
      { expires_date: null },
    ] },
    { sort: '-created_date', limit: 1, fields: ['status', 'expires_date', 'plan', 'period'] }
  );
  const activeSub = (subs[0] && (!subs[0].expires_date || new Date(subs[0].expires_date) > new Date())) ? subs[0] : null;
  const planCode = activeSub ? activeSub.plan : 'free';
  const FALLBACK_PLANS = {
    free: { code: 'free', name: 'Free', daily_quota: setting.free_daily_quota || 20, max_file_mb: setting.free_max_file_mb || 20, max_batch: 10, features: [] },
    basic: { code: 'basic', name: 'Basic', daily_quota: 60, max_file_mb: 40, max_batch: 15, features: [] },
    standard: { code: 'standard', name: 'Standard', daily_quota: 150, max_file_mb: 70, max_batch: 20, features: [] },
    premium: { code: 'premium', name: 'Premium', daily_quota: setting.premium_daily_quota || 300, max_file_mb: setting.premium_max_file_mb || 100, max_batch: 50, features: [] },
    pro: { code: 'pro', name: 'Pro', daily_quota: 500, max_file_mb: 200, max_batch: 30, features: [] },
  };
  const plan = plans.find(p => p.code === planCode) || FALLBACK_PLANS[planCode] || FALLBACK_PLANS.free;
  const used = await base44.entities.Conversion.count({ created_by_id: user.id, created_date: { $gte: todayStartISO() } });
  return { plans, setting, activeSub, planCode, plan, used, remaining: Math.max(0, (plan.daily_quota || 0) - used) };
}

export async function logConversion(user, tool, entry) {
  return base44.entities.Conversion.create({
    tool_slug: tool.slug,
    tool_title: tool.title,
    from_format: entry.fromFormat || tool.formats || '',
    to_format: entry.toFormat || tool.tag || '',
    status: entry.status,
    input_size: entry.inputSize || 0,
    output_size: entry.outputSize || 0,
    file_name: entry.fileName || '',
    file_uri: entry.fileUri || '',
    message: entry.message || '',
    user_email: user.email,
    user_name: user.full_name || user.email,
  });
}

export async function saveConversionResult(user, tool, entry, result) {
  const rec = await logConversion(user, tool, entry);
  if (user.pref_store_results !== false && result && result.blob) {
    try {
      const file = new File([result.blob], result.name || 'hasil', { type: result.blob.type || 'application/octet-stream' });
      const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });
      await base44.entities.Conversion.update(rec.id, { file_uri });
      return { ...rec, file_uri };
    } catch (e) {
      console.warn('Upload hasil konversi gagal:', e);
      return rec;
    }
  }
  return rec;
}

export function logAdmin(actorEmail, action, detail = '') {
  return base44.entities.AdminLog.create({ actor_email: actorEmail, action, detail }).catch(() => {});
}

export function notifyConversion(user, tool, entry) {
  if (!user) return Promise.resolve();
  const failed = entry.status === 'failed';
  return base44.entities.Notification.create({
    user_email: user.email,
    kind: failed ? 'warning' : 'info',
    title: failed ? 'Konversi gagal' : 'Konversi selesai',
    message: failed
      ? `${tool.title}: ${entry.message || 'coba lagi atau coba file lain'}.`
      : `${tool.title}: ${entry.fileName || 'hasil konversi'} siap diunduh.`,
  }).catch(() => {});
}