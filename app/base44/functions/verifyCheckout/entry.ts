import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import Stripe from 'npm:stripe@18.5.0';
import { secrets } from 'base44:runtime';

async function applyPaid(svc, paymentId, subId, sessionId, period) {
  const paidAt = new Date().toISOString();
  if (paymentId) {
    try { const p = await svc.entities.Payment.get(paymentId); if (p && p.status !== 'paid') await svc.entities.Payment.update(paymentId, { status: 'paid', paid_date: paidAt }); } catch (e) { console.error(e); }
  }
  if (subId) {
    const expires = new Date();
    if (period === 'yearly') expires.setFullYear(expires.getFullYear() + 1);
    else expires.setMonth(expires.getMonth() + 1);
    try {
      const s = await svc.entities.Subscription.get(subId);
      if (s && s.status !== 'active') await svc.entities.Subscription.update(subId, { status: 'active', started_date: paidAt, expires_date: expires.toISOString(), stripe_session_id: sessionId });
    } catch (e) { console.error(e); }
  }
}

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const sessionId = body.session_id;
    if (!sessionId || typeof sessionId !== 'string') return Response.json({ error: 'session_id_required' }, { status: 400 });

    const stripe = new Stripe(secrets.get('STRIPE_SECRET_KEY'));
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    const meta = session.metadata || {};
    if (meta.user_email && meta.user_email !== user.email) {
      return Response.json({ error: 'session_mismatch' }, { status: 403 });
    }
    const paid = session.payment_status === 'paid' || session.status === 'complete';
    if (paid) {
      await applyPaid(base44.asServiceRole, meta.payment_id, meta.subscription_id, session.id, meta.period);
    }
    return Response.json({ status: paid ? 'paid' : session.payment_status || session.status });
  } catch (error) {
    console.error('verifyCheckout error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}