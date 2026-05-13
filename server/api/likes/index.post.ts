import { likeSchema, parseBody } from '~/server/utils/validation'

export default defineEventHandler(async (event) => {
  assertRateLimit(event, { key: 'likes', limit: 30, windowMs: 60_000 })

  const body = parseBody(likeSchema, await readBody(event))
  const admin = getSupabaseAdmin()

  const { data: item, error: itemError } = await admin
    .from('menu_items')
    .select('id, menu_id, is_available')
    .eq('id', body.itemId)
    .maybeSingle()

  if (itemError) {
    throw createError({ statusCode: 500, statusMessage: itemError.message })
  }

  if (!item?.is_available) {
    throw createError({ statusCode: 404, statusMessage: 'Item not found' })
  }

  const { data: menu, error: menuError } = await admin
    .from('menus')
    .select('id, status, restaurants!inner(restaurant_accounts!inner(status))')
    .eq('id', item.menu_id)
    .maybeSingle()

  if (menuError) {
    throw createError({ statusCode: 500, statusMessage: menuError.message })
  }

  const menuRecord = menu as any
  const restaurant = Array.isArray(menuRecord?.restaurants) ? menuRecord.restaurants[0] : menuRecord?.restaurants
  const account = Array.isArray(restaurant?.restaurant_accounts)
    ? restaurant.restaurant_accounts[0]
    : restaurant?.restaurant_accounts

  if (!menu || menu.status !== 'published' || account?.status !== 'approved') {
    throw createError({ statusCode: 404, statusMessage: 'Item not available' })
  }

  const { error } = await admin.from('likes').insert({
    menu_item_id: body.itemId,
    anon_id: body.anonId
  })

  if (error && error.code !== '23505') {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }

  const { data: updated } = await admin.from('menu_items').select('likes_count').eq('id', body.itemId).single()

  return {
    liked: true,
    alreadyLiked: error?.code === '23505',
    likesCount: updated?.likes_count ?? null
  }
})

