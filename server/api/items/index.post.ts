import { assertWithinLimit, getPlanLimits } from '~/server/utils/plans'
import { itemCreateSchema, parseBody } from '~/server/utils/validation'

const limitByType = {
  starter: 'starters',
  main: 'mains',
  drink: 'drinks',
  dessert: 'desserts',
  other: null
} as const

export default defineEventHandler(async (event) => {
  const body = parseBody(itemCreateSchema, await readBody(event))
  const { admin } = await requireMenuAccess(event, body.menuId)

  const { data: menu, error: menuError } = await admin
    .from('menus')
    .select('id, restaurants!inner(is_premium)')
    .eq('id', body.menuId)
    .single()

  if (menuError) {
    throw createError({ statusCode: 500, statusMessage: menuError.message })
  }

  const menuRecord = menu as any
  const restaurant = Array.isArray(menuRecord.restaurants) ? menuRecord.restaurants[0] : menuRecord.restaurants
  const limits = getPlanLimits(Boolean(restaurant.is_premium))
  const limitKey = limitByType[body.itemType]

  if (limitKey) {
    const { count, error: countError } = await admin
      .from('menu_items')
      .select('id', { count: 'exact', head: true })
      .eq('menu_id', body.menuId)
      .eq('item_type', body.itemType)

    if (countError) {
      throw createError({ statusCode: 500, statusMessage: countError.message })
    }

    assertWithinLimit(count ?? 0, limits[limitKey], `Free plan limit reached for ${body.itemType} items`)
  }

  const { data, error } = await admin
    .from('menu_items')
    .insert({
      menu_id: body.menuId,
      category_id: body.categoryId,
      name: body.name,
      description: body.description,
      ai_info: body.aiInfo,
      image_url: body.imageUrl,
      price: body.price,
      allergens: body.allergens,
      spicy_level: body.spicyLevel,
      item_type: body.itemType,
      sort_order: body.sortOrder,
      is_available: body.isAvailable
    })
    .select('*')
    .single()

  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }

  return data
})

