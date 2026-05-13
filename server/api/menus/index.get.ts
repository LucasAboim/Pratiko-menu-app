export default defineEventHandler(async (event) => {
  const restaurantId = getQuery(event).restaurantId?.toString()
  if (!restaurantId) {
    throw createError({ statusCode: 400, statusMessage: 'restaurantId is required' })
  }

  const { admin } = await requireRestaurantAccess(event, restaurantId)
  const { data, error } = await admin
    .from('menus')
    .select('*, categories(id, name, sort_order), menu_items(id, name, price, likes_count, item_type)')
    .eq('restaurant_id', restaurantId)
    .order('created_at', { ascending: true })

  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }

  return data
})

