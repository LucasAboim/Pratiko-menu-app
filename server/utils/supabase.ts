import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { H3Event } from 'h3'

type AppSupabaseClient = SupabaseClient<any>

function getSupabaseUrl() {
  const config = useRuntimeConfig()
  return config.public.supabaseUrl || process.env.SUPABASE_URL || process.env.NUXT_PUBLIC_SUPABASE_URL
}

function getSupabaseAnonKey() {
  const config = useRuntimeConfig()
  return config.public.supabaseKey || process.env.SUPABASE_ANON_KEY || process.env.NUXT_PUBLIC_SUPABASE_ANON_KEY
}

function requireSupabaseUrl() {
  const url = getSupabaseUrl()
  if (!url) {
    throw createError({ statusCode: 500, statusMessage: 'Missing Supabase URL configuration' })
  }
  return url
}

export function getSupabaseAdmin(): AppSupabaseClient {
  const config = useRuntimeConfig()
  const key = config.supabaseServiceRoleKey || process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!key) {
    throw createError({ statusCode: 500, statusMessage: 'Missing Supabase service role key' })
  }

  return createClient<any>(requireSupabaseUrl(), key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false
    }
  })
}

export function getSupabaseForToken(accessToken?: string): AppSupabaseClient {
  const anonKey = getSupabaseAnonKey()
  if (!anonKey) {
    throw createError({ statusCode: 500, statusMessage: 'Missing Supabase anon key configuration' })
  }

  return createClient<any>(requireSupabaseUrl(), anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false
    },
    global: accessToken
      ? {
          headers: {
            Authorization: `Bearer ${accessToken}`
          }
        }
      : undefined
  })
}

export function getBearerToken(event: H3Event) {
  const authorization = getHeader(event, 'authorization')
  if (!authorization?.startsWith('Bearer ')) {
    return null
  }
  return authorization.slice('Bearer '.length).trim()
}

export async function requireAuth(event: H3Event) {
  const token = getBearerToken(event)
  if (!token) {
    throw createError({ statusCode: 401, statusMessage: 'Authentication required' })
  }

  const supabase = getSupabaseForToken(token)
  const { data, error } = await supabase.auth.getUser(token)

  if (error || !data.user) {
    throw createError({ statusCode: 401, statusMessage: 'Invalid session' })
  }

  const admin = getSupabaseAdmin()
  const { data: profile, error: profileError } = await admin
    .from('profiles')
    .select('id, role, full_name, created_at')
    .eq('id', data.user.id)
    .maybeSingle()

  if (profileError) {
    throw createError({ statusCode: 500, statusMessage: profileError.message })
  }

  return { user: data.user, profile, supabase, admin, token }
}

export async function requireAdmin(event: H3Event) {
  const context = await requireAuth(event)
  if (context.profile?.role !== 'admin') {
    throw createError({ statusCode: 403, statusMessage: 'Admin access required' })
  }
  return context
}

export async function getOwnedAccountIds(ownerProfileId: string) {
  const admin = getSupabaseAdmin()
  const { data, error } = await admin
    .from('restaurant_accounts')
    .select('id')
    .eq('owner_profile_id', ownerProfileId)

  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }

  return data.map((account) => account.id)
}

export async function requireRestaurantAccess(event: H3Event, restaurantId: string) {
  const context = await requireAuth(event)
  if (context.profile?.role === 'admin') {
    return context
  }

  const { data, error } = await context.admin
    .from('restaurants')
    .select('id, account_id, restaurant_accounts!inner(owner_profile_id)')
    .eq('id', restaurantId)
    .maybeSingle()

  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }

  const record = data as any
  const ownerId = Array.isArray(record?.restaurant_accounts)
    ? record?.restaurant_accounts[0]?.owner_profile_id
    : record?.restaurant_accounts?.owner_profile_id

  if (!data || ownerId !== context.user.id) {
    throw createError({ statusCode: 403, statusMessage: 'Restaurant access denied' })
  }

  return context
}

export async function requireMenuAccess(event: H3Event, menuId: string) {
  const context = await requireAuth(event)
  if (context.profile?.role === 'admin') {
    return context
  }

  const { data, error } = await context.admin
    .from('menus')
    .select('id, restaurants!inner(restaurant_accounts!inner(owner_profile_id))')
    .eq('id', menuId)
    .maybeSingle()

  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }

  const restaurants = Array.isArray(data?.restaurants) ? data?.restaurants[0] : data?.restaurants
  const account = Array.isArray(restaurants?.restaurant_accounts)
    ? restaurants?.restaurant_accounts[0]
    : restaurants?.restaurant_accounts

  if (!data || account?.owner_profile_id !== context.user.id) {
    throw createError({ statusCode: 403, statusMessage: 'Menu access denied' })
  }

  return context
}
