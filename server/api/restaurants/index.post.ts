import { assertWithinLimit, defaultTheme, getPlanLimits } from '~/server/utils/plans'
import { makeSlug, uniqueSlug } from '~/server/utils/slug'
import { parseBody, restaurantSchema } from '~/server/utils/validation'

export default defineEventHandler(async (event) => {
  const body = parseBody(restaurantSchema, await readBody(event))
  const { user, profile, admin } = await requireAuth(event)

  if (profile?.role !== 'admin') {
    const accountIds = await getOwnedAccountIds(user.id)
    if (!accountIds.includes(body.accountId)) {
      throw createError({ statusCode: 403, statusMessage: 'Account access denied' })
    }
  }

  const { data: subscription } = await admin
    .from('subscriptions')
    .select('status, current_period_end, manual_premium_until')
    .eq('restaurant_account_id', body.accountId)
    .maybeSingle()

  const premium = isSubscriptionPremium(subscription)
  const limits = getPlanLimits(premium)

  const { count, error: countError } = await admin
    .from('restaurants')
    .select('id', { count: 'exact', head: true })
    .eq('account_id', body.accountId)

  if (countError) {
    throw createError({ statusCode: 500, statusMessage: countError.message })
  }

  assertWithinLimit(count ?? 0, limits.restaurants, 'Free accounts can manage only one restaurant location')

  const { data: restaurant, error } = await admin
    .from('restaurants')
    .insert({
      account_id: body.accountId,
      name: body.name,
      slug: uniqueSlug(body.name),
      phone: body.phone,
      email: body.email,
      cuisine_type: body.cuisineType,
      location: body.location,
      is_premium: premium
    })
    .select('*')
    .single()

  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }

  const title = 'Menu principal'
  const { data: menu, error: menuError } = await admin
    .from('menus')
    .insert({
      restaurant_id: restaurant.id,
      title,
      slug: makeSlug(title),
      language_base: 'pt',
      theme: defaultTheme(),
      status: 'draft'
    })
    .select('*')
    .single()

  if (menuError) {
    throw createError({ statusCode: 500, statusMessage: menuError.message })
  }

  return { restaurant, menu }
})

