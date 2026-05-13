import type Stripe from 'stripe'
import { getStripe } from '~/server/utils/stripe'

export default defineEventHandler(async (event) => {
  const stripe = getStripe()
  const config = useRuntimeConfig()
  const signature = getHeader(event, 'stripe-signature')
  const rawBody = await readRawBody(event)

  if (!signature || !rawBody) {
    throw createError({ statusCode: 400, statusMessage: 'Missing Stripe signature or body' })
  }

  let stripeEvent: Stripe.Event
  try {
    stripeEvent = stripe.webhooks.constructEvent(rawBody, signature, config.stripeWebhookSecret || '')
  } catch (error) {
    throw createError({
      statusCode: 400,
      statusMessage: error instanceof Error ? error.message : 'Invalid Stripe webhook'
    })
  }

  const admin = getSupabaseAdmin()

  if (stripeEvent.type === 'checkout.session.completed') {
    const session = stripeEvent.data.object as Stripe.Checkout.Session
    const accountId = session.metadata?.restaurant_account_id || session.client_reference_id

    if (accountId) {
      await admin.from('subscriptions').upsert({
        restaurant_account_id: accountId,
        stripe_customer_id: typeof session.customer === 'string' ? session.customer : session.customer?.id ?? null,
        stripe_subscription_id:
          typeof session.subscription === 'string' ? session.subscription : session.subscription?.id ?? null,
        status: 'active'
      })
      await refreshAccountPremium(accountId)
    }
  }

  if (
    stripeEvent.type === 'customer.subscription.created' ||
    stripeEvent.type === 'customer.subscription.updated' ||
    stripeEvent.type === 'customer.subscription.deleted'
  ) {
    const subscription = stripeEvent.data.object as any
    const accountId = subscription.metadata.restaurant_account_id
    if (accountId) {
      await admin.from('subscriptions').upsert({
        restaurant_account_id: accountId,
        stripe_customer_id: typeof subscription.customer === 'string' ? subscription.customer : subscription.customer.id,
        stripe_subscription_id: subscription.id,
        status: subscription.status,
        current_period_end: getSubscriptionPeriodEnd(subscription)
      })
      await refreshAccountPremium(accountId)
    }
  }

  if (stripeEvent.type === 'invoice.paid') {
    const invoice = stripeEvent.data.object as any
    const subscriptionId = typeof invoice.subscription === 'string' ? invoice.subscription : invoice.subscription?.id
    if (subscriptionId) {
      const subscription = (await stripe.subscriptions.retrieve(subscriptionId)) as any
      const accountId = subscription.metadata.restaurant_account_id
      if (accountId) {
        await admin.from('subscriptions').upsert({
          restaurant_account_id: accountId,
          stripe_customer_id: typeof subscription.customer === 'string' ? subscription.customer : subscription.customer.id,
          stripe_subscription_id: subscription.id,
          status: subscription.status,
          current_period_end: getSubscriptionPeriodEnd(subscription)
        })
        await refreshAccountPremium(accountId)
      }
    }
  }

  return { received: true }
})

function getSubscriptionPeriodEnd(subscription: any) {
  const periodEnd = subscription.current_period_end || subscription.items?.data?.[0]?.current_period_end
  return periodEnd ? new Date(periodEnd * 1000).toISOString() : null
}
