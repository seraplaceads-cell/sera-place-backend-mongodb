/* eslint-disable @typescript-eslint/no-explicit-any */

import Stripe from 'stripe';
import Payment from './payment.model';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY as string);

export const handleWebhook = async (req: any, res: any) => {
  const sig = req.headers['stripe-signature'];
  const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!endpointSecret || !sig) {
    return res.status(400).send('Webhook configuration missing');
  }

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      sig,
      endpointSecret,
    );
  } catch (err) {
    return res.status(400).send('Webhook Error');
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as Stripe.Checkout.Session;

    const userId = session.metadata?.userId;
    const courseId = session.metadata?.courseId;

    if (!userId || !courseId || !session.amount_total) {
      return res.status(400).send('Invalid checkout session metadata');
    }

    try {
      await Payment.updateOne(
        { stripeSessionId: session.id },
        {
          $setOnInsert: {
            userId,
            courseId,
            amount: session.amount_total / 100,
            currency: session.currency,
            status: session.payment_status,
            stripeSessionId: session.id,
          },
        },
        { upsert: true },
      );
    } catch (error: any) {
      // Concurrent webhook retry হলে unique index duplicate আটকাবে।
      if (error.code !== 11000) {
        throw error;
      }
    }
  }

  return res.json({ received: true });
};