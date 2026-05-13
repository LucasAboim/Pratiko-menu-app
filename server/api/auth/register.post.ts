import { defaultTheme } from '~/server/utils/plans'
import { makeSlug, uniqueSlug } from '~/server/utils/slug'
import { parseBody, registerSchema } from '~/server/utils/validation'

const localizedCategories = {
  pt: [
    { name: 'Entradas', slug: 'entradas', item_type: 'starter' },
    { name: 'Pratos principais', slug: 'pratos-principais', item_type: 'main' },
    { name: 'Bebidas', slug: 'bebidas', item_type: 'drink' },
    { name: 'Sobremesas', slug: 'sobremesas', item_type: 'dessert' }
  ],
  en: [
    { name: 'Starters', slug: 'starters', item_type: 'starter' },
    { name: 'Main dishes', slug: 'main-dishes', item_type: 'main' },
    { name: 'Drinks', slug: 'drinks', item_type: 'drink' },
    { name: 'Desserts', slug: 'desserts', item_type: 'dessert' }
  ]
} as const

export default defineEventHandler(async (event) => {
  const body = parseBody(registerSchema, await readBody(event))
  const admin = getSupabaseAdmin()

  const { data: created, error: createUserError } = await admin.auth.admin.createUser({
    email: body.email,
    password: body.password,
    email_confirm: true,
    user_metadata: {
      full_name: body.ownerName,
      restaurant_name: body.restaurantName
    },
    app_metadata: {
      role: 'restaurant'
    }
  })

  if (createUserError || !created.user) {
    throw createError({
      statusCode: createUserError?.status || 500,
      statusMessage: createUserError?.message || 'Could not create user'
    })
  }

  await admin.from('profiles').upsert({
    id: created.user.id,
    role: 'restaurant',
    full_name: body.ownerName
  })

  const { data: account, error: accountError } = await admin
    .from('restaurant_accounts')
    .insert({
      owner_profile_id: created.user.id,
      owner_name: body.ownerName,
      phone: body.phone,
      base_language: body.baseLanguage,
      status: 'pending'
    })
    .select('*')
    .single()

  if (accountError) {
    throw createError({ statusCode: 500, statusMessage: accountError.message })
  }

  const { data: restaurant, error: restaurantError } = await admin
    .from('restaurants')
    .insert({
      account_id: account.id,
      name: body.restaurantName,
      slug: uniqueSlug(body.restaurantName),
      phone: body.phone,
      email: body.email,
      cuisine_type: body.cuisineType,
      location: body.location,
      is_premium: false
    })
    .select('*')
    .single()

  if (restaurantError) {
    throw createError({ statusCode: 500, statusMessage: restaurantError.message })
  }

  const menuTitle = body.baseLanguage === 'pt' ? 'Menu principal' : 'Main menu'
  const { data: menu, error: menuError } = await admin
    .from('menus')
    .insert({
      restaurant_id: restaurant.id,
      title: menuTitle,
      slug: makeSlug(menuTitle),
      language_base: body.baseLanguage,
      theme: defaultTheme(),
      status: 'draft'
    })
    .select('*')
    .single()

  if (menuError) {
    throw createError({ statusCode: 500, statusMessage: menuError.message })
  }

  const categories = localizedCategories[body.baseLanguage].map((category, index) => ({
    menu_id: menu.id,
    name: category.name,
    slug: category.slug,
    sort_order: index
  }))

  const { error: categoriesError } = await admin.from('categories').insert(categories)

  if (categoriesError) {
    throw createError({ statusCode: 500, statusMessage: categoriesError.message })
  }

  await admin.from('subscriptions').insert({
    restaurant_account_id: account.id,
    status: 'free'
  })

  return {
    userId: created.user.id,
    account,
    restaurant,
    menu,
    message: 'Restaurant submitted for review'
  }
})
