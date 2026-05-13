import type { Database } from '~/types/database'

type SubscriptionRow = Database['public']['Tables']['subscriptions']['Row']

export function isSubscriptionPremium(subscription?: Pick<SubscriptionRow, 'status' | 'current_period_end' | 'manual_premium_until'> | null) {
  if (!subscription) {
    return false
  }

  const manualUntil = subscription.manual_premium_until ? new Date(subscription.manual_premium_until).getTime() : 0
  if (manualUntil > Date.now()) {
    return true
  }

  if (!['active', 'trialing'].includes(subscription.status)) {
    return false
  }

  if (!subscription.current_period_end) {
    return true
  }

  return new Date(subscription.current_period_end).getTime() > Date.now()
}

export async function refreshAccountPremium(accountId: string) {
  const admin = getSupabaseAdmin()
  const { data: subscription, error } = await admin
    .from('subscriptions')
    .select('status, current_period_end, manual_premium_until')
    .eq('restaurant_account_id', accountId)
    .maybeSingle()

  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }

  const premium = isSubscriptionPremium(subscription)
  const { error: updateError } = await admin
    .from('restaurants')
    .update({ is_premium: premium })
    .eq('account_id', accountId)

  if (updateError) {
    throw createError({ statusCode: 500, statusMessage: updateError.message })
  }

  return premium
}

export async function requirePremiumRestaurant(menuId: string) {
  const admin = getSupabaseAdmin()
  const { data, error } = await admin
    .from('menus')
    .select('id, title, restaurants!inner(id, name, is_premium, restaurant_accounts!inner(status))')
    .eq('id', menuId)
    .maybeSingle()

  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }

  const restaurant = Array.isArray(data?.restaurants) ? data?.restaurants[0] : data?.restaurants
  const account = Array.isArray(restaurant?.restaurant_accounts)
    ? restaurant?.restaurant_accounts[0]
    : restaurant?.restaurant_accounts

  if (!data || !restaurant || account?.status !== 'approved') {
    throw createError({ statusCode: 404, statusMessage: 'Menu not available' })
  }

  if (!restaurant.is_premium) {
    throw createError({ statusCode: 402, statusMessage: 'AI features require a premium subscription' })
  }

  return { menu: data, restaurant }
}

