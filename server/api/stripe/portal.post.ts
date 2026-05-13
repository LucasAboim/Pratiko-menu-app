import { z } from 'zod'
import { parseBody, uuidSchema } from '~/server/utils/validation'
import { getStripe } from '~/server/utils/stripe'

const schema = z.object({
  accountId: uuidSchema
})

export default defineEventHandler(async (event) => {
  const body = parseBody(schema, await readBody(event))
  const { user, profile, admin } = await requireAuth(event)

  if (profile?.role !== 'admin') {
    const accountIds = await getOwnedAccountIds(user.id)
    if (!accountIds.includes(body.accountId)) {
      throw createError({ statusCode: 403, statusMessage: 'Account access denied' })
    }
  }

  const { data: subscription, error } = await admin
    .from('subscriptions')
    .select('stripe_customer_id')
    .eq('restaurant_account_id', body.accountId)
    .maybeSingle()

  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }

  if (!subscription?.stripe_customer_id) {
    throw createError({ statusCode: 404, statusMessage: 'No Stripe customer found' })
  }

  const config = useRuntimeConfig()
  const session = await getStripe().billingPortal.sessions.create({
    customer: subscription.stripe_customer_id,
    return_url: `${config.public.siteUrl}/dashboard/billing`
  })

  return { url: session.url }
})

