import { makeSlug } from '~/server/utils/slug'
import { parseBody } from '~/server/utils/validation'
import { z } from 'zod'

const schema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().min(6).max(40).nullable().optional(),
  email: z.string().email().nullable().optional(),
  cuisineType: z.string().trim().min(2).max(80).optional(),
  location: z.string().trim().min(2).max(160).optional()
})

export default defineEventHandler(async (event) => {
  const restaurantId = getRouterParam(event, 'id')
  if (!restaurantId) {
    throw createError({ statusCode: 400, statusMessage: 'Missing restaurant id' })
  }

  const body = parseBody(schema, await readBody(event))
  const { admin } = await requireRestaurantAccess(event, restaurantId)

  const update: Record<string, unknown> = {}
  if (body.name) {
    update.name = body.name
    update.slug = makeSlug(body.name)
  }
  if (body.phone !== undefined) update.phone = body.phone
  if (body.email !== undefined) update.email = body.email
  if (body.cuisineType) update.cuisine_type = body.cuisineType
  if (body.location) update.location = body.location

  const { data, error } = await admin
    .from('restaurants')
    .update(update)
    .eq('id', restaurantId)
    .select('*')
    .single()

  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }

  return data
})

