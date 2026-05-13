export default defineEventHandler(async (event) => {
  const itemId = getRouterParam(event, 'id')
  if (!itemId) {
    throw createError({ statusCode: 400, statusMessage: 'Missing item id' })
  }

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

  const { error } = await admin.from('menu_items').delete().eq('id', itemId)
  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }

  return { ok: true }
})

