import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import Stripe from 'npm:stripe@18.5.0';
import { secrets } from 'base44:runtime';

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const period = body.period === 'yearly' ? 'yearly' : 'monthly';
    const planCode = ['basic', 'standard', 'premium', 'pro'].includes(body.plan) ? body.plan : 'premium';

    const appUrl = req.headers.get('X-Base44-App-Url');
    if (!appUrl) return Response.json({ error: 'app_url_missing' }, { status: 500 });

    const { items } = await base44.entities.Plan.filter({ code: planCode, active: true }, { limit: 1 });
    const planRec = items[0];
    const amount = planRec ? Math.round(period === 'yearly' ? planRec.price_yearly : planRec.price_monthly) : 0;
    if (!amount || amount <= 0) return Response.json({ error: 'plan_price_invalid' }, { status: 400 });

    const { items: settings } = await base44.entities.Setting.list({ limit: 1 });
    const cfg = settings[0] || {};
    const priceId = (cfg.stripe_prices || {})[`${planCode}_${period}`];
    if (!priceId) return Response.json({ error: 'stripe_price_not_configured' }, { status: 400 });

    const now = new Date().toISOString();
    const payment = await base44.entities.Payment.create({
      user_email: user.email,
      user_name: user.full_name || user.email,
      plan: planCode,
      period,
      amount,
      currency: planRec?.currency || 'IDR',
      status: 'pending',
      invoice_no: 'INV-' + Date.now(),
      method: 'Stripe Checkout',
    });
    const sub = await base44.entities.Subscription.create({
      user_email: user.email,
      user_name: user.full_name || user.email,
      plan: planCode,
      period,
      status: 'pending',
    });

    const stripe = new Stripe(secrets.get('STRIPE_SECRET_KEY'));
    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      customer_email: user.email,
      line_items: [{ quantity: 1, price: priceId }],
      success_url: appUrl + '/profil?payment=success&session_id={CHECKOUT_SESSION_ID}',
      cancel_url: appUrl + '/profil?payment=cancelled',
      metadata: {
        base44_app_id: process.env.BASE44_APP_ID,
        payment_id: payment.id,
        subscription_id: sub.id,
        user_email: user.email,
        plan: planCode,
        period,
      },
      subscription_data: {
        metadata: {
          base44_app_id: process.env.BASE44_APP_ID,
          user_email: user.email,
          plan: planCode,
          period,
        },
      },
    });

    await base44.entities.Payment.update(payment.id, { stripe_session_id: session.id });
    await base44.entities.Subscription.update(sub.id, { stripe_session_id: session.id });

    return Response.json({ url: session.url, payment_id: payment.id, subscription_id: sub.id });
  } catch (error) {
    console.error('checkout error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}