import { z } from 'zod'
import { parseBody } from '~/server/utils/validation'

const schema = z.object({
  enabled: z.boolean(),
  until: z.string().datetime().optional().nullable()
})

export default defineEventHandler(async (event) => {
  const restaurantId = getRouterParam(event, 'id')
  if (!restaurantId) {
    throw createError({ statusCode: 400, statusMessage: 'Missing restaurant id' })
  }

  const body = parseBody(schema, await readBody(event))
  const { admin } = await requireAdmin(event)

  const { data: restaurant, error: restaurantError } = await admin
    .from('restaurants')
    .select('id, account_id')
    .eq('id', restaurantId)
    .single()

  if (restaurantError) {
    throw createError({ statusCode: 404, statusMessage: 'Restaurant not found' })
  }

  await admin.from('subscriptions').upsert({
    restaurant_account_id: restaurant.account_id,
    status: body.enabled ? 'manual' : 'free',
    manual_premium_until: body.enabled
      ? body.until ?? new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString()
      : null
  })

  const premium = await refreshAccountPremium(restaurant.account_id)

  return { premium }
})

