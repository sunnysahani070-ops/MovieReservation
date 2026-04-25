'use strict';

const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const pool   = require('../config/db');

// POST /api/payments/webhook   (raw body required)
async function stripeWebhook(req, res, next) {
  const sig = req.headers['stripe-signature'];
  let event;
  try {
    event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    return res.status(400).send(`Webhook error: ${err.message}`);
  }

  if (event.type === 'payment_intent.succeeded') {
    const intent = event.data.object;
    await pool.execute(
      'UPDATE reservations SET status = ? WHERE stripe_payment_id = ?',
      ['paid', intent.id]
    ).catch(console.error);
  } else if (event.type === 'payment_intent.payment_failed') {
    const intent = event.data.object;
    await pool.execute(
      'UPDATE reservations SET status = ? WHERE stripe_payment_id = ?',
      ['cancelled', intent.id]
    ).catch(console.error);
  }

  res.json({ received: true });
}

module.exports = { stripeWebhook };
