export default defineEventHandler(async (event) => {
  const { user, profile, admin } = await requireAuth(event)

  let query = admin
    .from('restaurants')
    .select('*, restaurant_accounts!inner(id, owner_profile_id, status, created_at), menus(id, title, status, slug)')
    .order('created_at', { ascending: false })

  if (profile?.role !== 'admin') {
    const accountIds = await getOwnedAccountIds(user.id)
    if (accountIds.length === 0) {
      return []
    }
    query = query.in('account_id', accountIds)
  }

  const { data, error } = await query
  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }

  return data
})

