import Stripe from 'stripe'

export function getStripe() {
  const config = useRuntimeConfig()
  const apiKey = config.stripeSecretKey || process.env.STRIPE_SECRET_KEY
  if (!apiKey) {
    throw createError({ statusCode: 500, statusMessage: 'Missing Stripe secret key' })
  }

  return new Stripe(apiKey, {
    apiVersion: '2026-04-22.dahlia'
  })
}

export function getPremiumPriceId() {
  const config = useRuntimeConfig()
  const priceId = config.stripePremiumPriceId || process.env.STRIPE_PREMIUM_PRICE_ID
  if (!priceId) {
    throw createError({ statusCode: 500, statusMessage: 'Missing Stripe premium price id' })
  }
  return priceId
}
