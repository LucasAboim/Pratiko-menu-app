export default defineEventHandler(async (event) => {
  const restaurantId = getQuery(event).restaurantId?.toString()
  if (!restaurantId) {
    throw createError({ statusCode: 400, statusMessage: 'restaurantId is required' })
  }

  const { admin } = await requireRestaurantAccess(event, restaurantId)

  const { data: menus, error: menusError } = await admin
    .from('menus')
    .select('id, title')
    .eq('restaurant_id', restaurantId)

  if (menusError) {
    throw createError({ statusCode: 500, statusMessage: menusError.message })
  }

  const menuIds = menus.map((menu) => menu.id)
  if (menuIds.length === 0) {
    return { scans: 0, views: 0, likes: 0, popularItems: [] }
  }

  const [{ count: scans }, { data: items, error: itemsError }] = await Promise.all([
    admin.from('menu_scans').select('id', { count: 'exact', head: true }).in('menu_id', menuIds),
    admin
      .from('menu_items')
      .select('id, name, likes_count, image_url, menu_id')
      .in('menu_id', menuIds)
      .order('likes_count', { ascending: false })
      .limit(8)
  ])

  if (itemsError) {
    throw createError({ statusCode: 500, statusMessage: itemsError.message })
  }

  const likes = (items ?? []).reduce((sum, item) => sum + item.likes_count, 0)

  return {
    scans: scans ?? 0,
    likes,
    popularItems: items ?? []
  }
})

