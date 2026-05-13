import { z } from 'zod'
import { parseBody } from '~/server/utils/validation'
import { sendRestaurantStatusEmail } from '~/server/utils/resend'

const schema = z.object({
  status: z.enum(['approved', 'rejected', 'suspended']),
  reason: z.string().max(500).optional().nullable()
})

export default defineEventHandler(async (event) => {
  const restaurantId = getRouterParam(event, 'id')
  if (!restaurantId) {
    throw createError({ statusCode: 400, statusMessage: 'Missing restaurant id' })
  }

  const body = parseBody(schema, await readBody(event))
  const { user, admin } = await requireAdmin(event)

  const { data: restaurant, error: restaurantError } = await admin
    .from('restaurants')
    .select('id, name, email, account_id, restaurant_accounts!inner(id, status)')
    .eq('id', restaurantId)
    .single()

  if (restaurantError) {
    throw createError({ statusCode: 404, statusMessage: 'Restaurant not found' })
  }

  const { data: account, error } = await admin
    .from('restaurant_accounts')
    .update({
      status: body.status,
      rejection_reason: body.reason,
      reviewed_at: new Date().toISOString(),
      reviewed_by: user.id
    })
    .eq('id', restaurant.account_id)
    .select('*')
    .single()

  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }

  let emailSent = false
  if (restaurant.email) {
    try {
      await sendRestaurantStatusEmail({
        to: restaurant.email,
        restaurantName: restaurant.name,
        status: body.status,
        reason: body.reason
      })
      emailSent = true
    } catch (mailError) {
      console.error('Resend status email failed', mailError)
    }
  }

  return { account, emailSent }
})

