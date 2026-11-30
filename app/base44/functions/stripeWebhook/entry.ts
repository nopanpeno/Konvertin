import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import Stripe from 'npm:stripe@18.5.0';
import { secrets } from 'base44:runtime';

async function activate(svc, paymentId, subId, sessionId, period) {
  const paidAt = new Date().toISOString();
  if (paymentId) {
    try { await svc.entities.Payment.update(paymentId, { status: 'paid', paid_date: paidAt }); } catch (e) { console.error('payment update failed', e); }
  }
  if (subId) {
    const base = new Date();
    const expires = period === 'yearly'
      ? new Date(base.getFullYear() + 1, base.getMonth(), base.getDate())
      : new Date(base.getFullYear(), base.getMonth() + 1, base.getDate());
    try {
      await svc.entities.Subscription.update(subId, {
        status: 'active',
        started_date: paidAt,
        expires_date: expires.toISOString(),
        stripe_session_id: sessionId,
      });
    } catch (e) { console.error('subscription update failed', e); }
  }
}

async function notify(svc, email, title, message, kind = 'info') {
  if (!email) return;
  try {
    await svc.entities.Notification.create({ user_email: email, kind, title, message });
  } catch (e) { console.error('notification create failed', e); }
}

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const svc = base44.asServiceRole;
    const stripe = new Stripe(secrets.get('STRIPE_SECRET_KEY'));
    const sig = req.headers.get('stripe-signature');
    const body = await req.text();
    let event;
    try {
      event = await stripe.webhooks.constructEventAsync(body, sig, secrets.get('STRIPE_WEBHOOK_SECRET'));
    } catch (err) {
      console.error('invalid stripe signature:', err.message);
      return Response.json({ error: 'invalid_signature' }, { status: 400 });
    }

    const t = event.type;
    const obj = event.data.object;
    const meta = obj.metadata || {};

    if (t === 'checkout.session.completed' || t === 'checkout.session.async_payment_succeeded') {
      if (meta.base44_test_checkout === 'true') return Response.json({ received: true });
      await activate(svc, meta.payment_id, meta.subscription_id, obj.id, meta.period);
      await notify(svc, meta.user_email, 'Langganan aktif', `Paket ${meta.plan || 'Premium'} (${meta.period || 'bulanan'}) sudah aktif. Perpanjangan otomatis setiap ${meta.period === 'yearly' ? 'tahun' : 'bulan'}.`);
    } else if (t === 'checkout.session.expired') {
      if (meta.payment_id) {
        try { await svc.entities.Payment.update(meta.payment_id, { status: 'failed' }); } catch (e) { console.error(e); }
        if (meta.subscription_id) {
          try { await svc.entities.Subscription.update(meta.subscription_id, { status: 'cancelled' }); } catch (e) { console.error(e); }
        }
      }
    } else if (t === 'invoice.paid') {
      if (obj.billing_reason && obj.billing_reason !== 'subscription_create') {
        const subMeta = (obj.subscription_details && obj.subscription_details.metadata) || meta;
        const email = subMeta.user_email || obj.customer_email;
        const plan = subMeta.plan || 'premium';
        const period = subMeta.period || 'monthly';
        const currency = (obj.currency || 'idr').toLowerCase();
        const amountIdr = currency === 'idr' ? obj.amount_paid : Math.round(obj.amount_paid * 100);
        const paymentIntent = ((obj.payments && obj.payments.data && obj.payments.data[0] && obj.payments.data[0].payment) || {}).payment_intent || '';
        try {
          await svc.entities.Payment.create({
            user_email: email,
            user_name: email,
            plan, period,
            amount: amountIdr,
            currency: currency.toUpperCase(),
            status: 'paid',
            invoice_no: obj.number || obj.id,
            method: 'Stripe · perpanjangan otomatis',
            stripe_invoice_id: obj.id,
            stripe_subscription_id: obj.subscription || '',
            stripe_payment_intent_id: paymentIntent,
            paid_date: new Date().toISOString(),
          });
          const expires = period === 'yearly'
            ? new Date(new Date().getFullYear() + 1, new Date().getMonth(), new Date().getDate())
            : new Date(new Date().getFullYear(), new Date().getMonth() + 1, new Date().getDate());
          const { items } = await svc.entities.Subscription.filter({ user_email: email, plan }, { sort: '-created_date', limit: 1 });
          if (items[0]) {
            await svc.entities.Subscription.update(items[0].id, {
              status: 'active',
              expires_date: expires.toISOString(),
              stripe_invoice_id: obj.id,
              stripe_subscription_id: obj.subscription || '',
            });
          }
          await notify(svc, email, 'Langganan diperpanjang', `Pembayaran otomatis berhasil (${payment.invoice_no}). Masa aktif berikutnya sampai ${expires.toLocaleDateString('id-ID')}.`);
        } catch (e) { console.error('renewal record failed', e); }
      }
    } else if (t === 'invoice.payment_failed') {
      const email = (meta && meta.user_email) || obj.customer_email;
      await notify(svc, email, 'Pembayaran gagal', 'Percobaan perpanjangan otomatis gagal. Perbarui metode pembayaran dari dashboard agar paket tetap aktif.', 'warning');
    } else if (t === 'customer.subscription.updated') {
      const subMeta = obj.metadata || {};
      const email = subMeta.user_email;
      if (email && typeof obj.cancel_at_period_end === 'boolean') {
        const { items } = await svc.entities.Subscription.filter({ user_email: email, plan: subMeta.plan || 'premium', status: { $ne: 'cancelled' } }, { sort: '-created_date', limit: 1 });
        if (items[0] && items[0].cancel_at_period_end !== obj.cancel_at_period_end) {
          try {
            await svc.entities.Subscription.update(items[0].id, {
              cancel_at_period_end: obj.cancel_at_period_end,
              stripe_subscription_id: items[0].stripe_subscription_id || obj.id,
            });
          } catch (e) { console.error(e); }
          await notify(svc, email, obj.cancel_at_period_end ? 'Langganan akan berhenti' : 'Langganan kembali aktif',
            obj.cancel_at_period_end
              ? `Perpanjangan otomatis dimatikan. Paket ${subMeta.plan || 'Premium'} aktif sampai masa berlaku habis, lalu kembali ke Free.`
              : 'Perpanjangan otomatis dinyalakan kembali.');
        }
      }
    } else if (t === 'customer.subscription.deleted') {
      const subMeta = obj.metadata || {};
      const email = subMeta.user_email || obj.metadata?.user_email;
      const plan = subMeta.plan || obj.metadata?.plan;
      if (email) {
        const { items } = await svc.entities.Subscription.filter({ user_email: email, plan }, { sort: '-created_date', limit: 1 });
        if (items[0]) {
          try { await svc.entities.Subscription.update(items[0].id, { status: 'cancelled' }); } catch (e) { console.error(e); }
        }
        await notify(svc, email, 'Langganan berakhir', 'Langgananmu dihentikan dan akun kembali ke paket Free.', 'critical');
      }
    } else if (t === 'charge.refunded') {
      try {
        const { items } = await svc.entities.Payment.filter({ stripe_payment_intent_id: obj.payment_intent || undefined }, { limit: 1 });
        if (items.length) await svc.entities.Payment.update(items[0].id, { status: 'refunded' });
      } catch (e) { console.error(e); }
    }

    return Response.json({ received: true });
  } catch (error) {
    console.error('stripeWebhook error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}