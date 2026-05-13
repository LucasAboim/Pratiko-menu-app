import { z } from 'zod'
import { parseBody, uuidSchema } from '~/server/utils/validation'
import { getPremiumPriceId, getStripe } from '~/server/utils/stripe'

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

  const { data: account, error: accountError } = await admin
    .from('restaurant_accounts')
    .select('id, owner_name')
    .eq('id', body.accountId)
    .single()

  if (accountError) {
    throw createError({ statusCode: 404, statusMessage: 'Account not found' })
  }

  const { data: subscription } = await admin
    .from('subscriptions')
    .select('*')
    .eq('restaurant_account_id', body.accountId)
    .maybeSingle()

  const stripe = getStripe()
  let customerId = subscription?.stripe_customer_id

  if (!customerId) {
    const customer = await stripe.customers.create({
      email: user.email,
      name: account.owner_name,
      metadata: {
        restaurant_account_id: body.accountId,
        profile_id: user.id
      }
    })
    customerId = customer.id

    await admin.from('subscriptions').upsert({
      restaurant_account_id: body.accountId,
      stripe_customer_id: customerId,
      status: subscription?.status ?? 'free'
    })
  }

  const config = useRuntimeConfig()
  const session = await stripe.checkout.sessions.create({
    mode: 'subscription',
    customer: customerId,
    line_items: [{ price: getPremiumPriceId(), quantity: 1 }],
    success_url: `${config.public.siteUrl}/dashboard/billing?success=1`,
    cancel_url: `${config.public.siteUrl}/dashboard/billing?cancelled=1`,
    client_reference_id: body.accountId,
    metadata: {
      restaurant_account_id: body.accountId
    },
    subscription_data: {
      metadata: {
        restaurant_account_id: body.accountId
      }
    }
  })

  return { url: session.url }
})

