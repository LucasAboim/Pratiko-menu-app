import { itemUpdateSchema, parseBody } from '~/server/utils/validation'

export default defineEventHandler(async (event) => {
  const itemId = getRouterParam(event, 'id')
  if (!itemId) {
    throw createError({ statusCode: 400, statusMessage: 'Missing item id' })
  }

  const body = parseBody(itemUpdateSchema, await readBody(event))
  const admin = getSupabaseAdmin()
  const { data: item, error: itemError } = await admin
    .from('menu_items')
    .select('id, menu_id')
    .eq('id', itemId)
    .single()

  if (itemError) {
    throw createError({ statusCode: 404, statusMessage: 'Item not found' })
  }

  await requireMenuAccess(event, item.menu_id)

  const update: Record<string, unknown> = {}
  if (body.categoryId) update.category_id = body.categoryId
  if (body.name) update.name = body.name
  if (body.description !== undefined) update.description = body.description
  if (body.aiInfo !== undefined) update.ai_info = body.aiInfo
  if (body.imageUrl !== undefined) update.image_url = body.imageUrl
  if (body.price !== undefined) update.price = body.price
  if (body.allergens) update.allergens = body.allergens
  if (body.spicyLevel !== undefined) update.spicy_level = body.spicyLevel
  if (body.itemType) update.item_type = body.itemType
  if (body.sortOrder !== undefined) update.sort_order = body.sortOrder
  if (body.isAvailable !== undefined) update.is_available = body.isAvailable

  const { data, error } = await admin.from('menu_items').update(update).eq('id', itemId).select('*').single()
  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }

  return data
})

