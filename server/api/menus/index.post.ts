import { assertWithinLimit, defaultTheme, getPlanLimits } from '~/server/utils/plans'
import { makeSlug } from '~/server/utils/slug'
import { menuCreateSchema, parseBody } from '~/server/utils/validation'

export default defineEventHandler(async (event) => {
  const body = parseBody(menuCreateSchema, await readBody(event))
  const { admin } = await requireRestaurantAccess(event, body.restaurantId)

  const { data: restaurant, error: restaurantError } = await admin
    .from('restaurants')
    .select('id, is_premium')
    .eq('id', body.restaurantId)
    .single()

  if (restaurantError) {
    throw createError({ statusCode: 500, statusMessage: restaurantError.message })
  }

  const limits = getPlanLimits(restaurant.is_premium)
  const { count, error: countError } = await admin
    .from('menus')
    .select('id', { count: 'exact', head: true })
    .eq('restaurant_id', body.restaurantId)

  if (countError) {
    throw createError({ statusCode: 500, statusMessage: countError.message })
  }

  assertWithinLimit(count ?? 0, limits.menusPerRestaurant, 'This plan has reached its menu limit')

  const { data, error } = await admin
    .from('menus')
    .insert({
      restaurant_id: body.restaurantId,
      title: body.title,
      slug: makeSlug(body.title),
      language_base: body.languageBase,
      theme: defaultTheme(),
      status: 'draft'
    })
    .select('*')
    .single()

  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }

  return data
})

