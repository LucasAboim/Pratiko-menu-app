export default defineEventHandler(async (event) => {
  const { admin } = await requireAdmin(event)

  const { data, error } = await admin
    .from('restaurants')
    .select(
      '*, restaurant_accounts!inner(id, owner_profile_id, status, owner_name, phone, created_at, reviewed_at), menus(id, title, status), subscriptions(*)'
    )
    .order('created_at', { ascending: false })

  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }

  return data
})

