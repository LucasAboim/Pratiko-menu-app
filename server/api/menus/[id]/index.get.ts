export default defineEventHandler(async (event) => {
  const menuId = getRouterParam(event, 'id')
  if (!menuId) {
    throw createError({ statusCode: 400, statusMessage: 'Missing menu id' })
  }

  const { admin } = await requireMenuAccess(event, menuId)
  const { data: menu, error: menuError } = await admin
    .from('menus')
    .select('*, restaurants(id, name, slug, is_premium, account_id)')
    .eq('id', menuId)
    .single()

  if (menuError) {
    throw createError({ statusCode: 500, statusMessage: menuError.message })
  }

  const { data: categories, error: categoryError } = await admin
    .from('categories')
    .select('*, menu_items(*)')
    .eq('menu_id', menuId)
    .order('sort_order', { ascending: true })
    .order('sort_order', { referencedTable: 'menu_items', ascending: true })

  if (categoryError) {
    throw createError({ statusCode: 500, statusMessage: categoryError.message })
  }

  return { menu, categories }
})

