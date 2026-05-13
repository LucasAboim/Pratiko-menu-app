export default defineEventHandler(async (event) => {
  const categoryId = getRouterParam(event, 'id')
  if (!categoryId) {
    throw createError({ statusCode: 400, statusMessage: 'Missing category id' })
  }

  const admin = getSupabaseAdmin()
  const { data: category, error: categoryError } = await admin
    .from('categories')
    .select('id, menu_id')
    .eq('id', categoryId)
    .single()

  if (categoryError) {
    throw createError({ statusCode: 404, statusMessage: 'Category not found' })
  }

  await requireMenuAccess(event, category.menu_id)

  const { error } = await admin.from('categories').delete().eq('id', categoryId)
  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }

  return { ok: true }
})

