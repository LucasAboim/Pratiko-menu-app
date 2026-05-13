import type { PublicMenuCategory, PublicMenuItem, SupportedLanguage } from '~/types/domain'

export default defineEventHandler(async (event) => {
  const restaurantSlug = getRouterParam(event, 'restaurantSlug')
  const menuSlug = getRouterParam(event, 'menuSlug')
  const language = (getQuery(event).lang?.toString() || 'pt') as SupportedLanguage

  if (!restaurantSlug || !menuSlug) {
    throw createError({ statusCode: 400, statusMessage: 'Missing menu URL' })
  }

  const admin = getSupabaseAdmin()

  const { data: restaurantData, error: restaurantError } = await admin
    .from('restaurants')
    .select('id, name, slug, cuisine_type, location, is_premium, restaurant_accounts!inner(status)')
    .eq('slug', restaurantSlug)
    .maybeSingle()

  if (restaurantError) {
    throw createError({ statusCode: 500, statusMessage: restaurantError.message })
  }

  const restaurant = restaurantData as any
  const account = Array.isArray(restaurant?.restaurant_accounts)
    ? restaurant?.restaurant_accounts[0]
    : restaurant?.restaurant_accounts

  if (!restaurant || account?.status !== 'approved') {
    throw createError({ statusCode: 404, statusMessage: 'Menu not found' })
  }

  const { data: menu, error: menuError } = await admin
    .from('menus')
    .select('id, title, slug, language_base, theme, status')
    .eq('restaurant_id', restaurant.id)
    .eq('slug', menuSlug)
    .eq('status', 'published')
    .maybeSingle()

  if (menuError) {
    throw createError({ statusCode: 500, statusMessage: menuError.message })
  }

  if (!menu) {
    throw createError({ statusCode: 404, statusMessage: 'Menu not found' })
  }

  const [{ data: categories, error: categoryError }, { data: items, error: itemError }] = await Promise.all([
    admin.from('categories').select('*').eq('menu_id', menu.id).order('sort_order', { ascending: true }),
    admin
      .from('menu_items')
      .select('id, menu_id, category_id, name, description, image_url, price, allergens, spicy_level, item_type, sort_order, likes_count, is_available')
      .eq('menu_id', menu.id)
      .eq('is_available', true)
      .order('sort_order', { ascending: true })
  ])

  if (categoryError) {
    throw createError({ statusCode: 500, statusMessage: categoryError.message })
  }

  if (itemError) {
    throw createError({ statusCode: 500, statusMessage: itemError.message })
  }

  const translationsByItem = new Map<string, { translated_name: string; translated_description: string | null }>()

  if (restaurant.is_premium && language !== menu.language_base) {
    const { data: translations, error: translationError } = await admin
      .from('menu_item_translations')
      .select('item_id, translated_name, translated_description')
      .eq('language', language)
      .in('item_id', (items ?? []).map((item) => item.id))

    if (translationError) {
      throw createError({ statusCode: 500, statusMessage: translationError.message })
    }

    for (const translation of translations ?? []) {
      translationsByItem.set(translation.item_id, translation)
    }
  }

  const normalizedItems = (items ?? []).map((item) => {
    const translation = translationsByItem.get(item.id)
    return {
      ...item,
      price: Number(item.price),
      translated_name: translation?.translated_name,
      translated_description: translation?.translated_description
    } satisfies PublicMenuItem
  })

  const itemsByCategory = normalizedItems.reduce<Record<string, PublicMenuItem[]>>((acc, item) => {
    const categoryItems = acc[item.category_id] ?? []
    categoryItems.push(item)
    acc[item.category_id] = categoryItems
    return acc
  }, {})

  const payloadCategories = (categories ?? []).map((category) => ({
    id: category.id,
    name: category.name,
    sort_order: category.sort_order,
    items: itemsByCategory[category.id] ?? []
  })) satisfies PublicMenuCategory[]

  return {
    restaurant: {
      id: restaurant.id,
      name: restaurant.name,
      slug: restaurant.slug,
      cuisine_type: restaurant.cuisine_type,
      location: restaurant.location,
      is_premium: restaurant.is_premium
    },
    menu: {
      id: menu.id,
      title: menu.title,
      slug: menu.slug,
      language_base: menu.language_base,
      theme: menu.theme
    },
    categories: payloadCategories,
    popular: [...normalizedItems].sort((a, b) => b.likes_count - a.likes_count).slice(0, 10)
  }
})
