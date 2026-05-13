import QRCode from 'qrcode'

export default defineEventHandler(async (event) => {
  const menuId = getRouterParam(event, 'id')
  if (!menuId) {
    throw createError({ statusCode: 400, statusMessage: 'Missing menu id' })
  }

  const { admin } = await requireMenuAccess(event, menuId)
  const { data: menu, error } = await admin
    .from('menus')
    .select('id, slug, restaurants!inner(id, slug, restaurant_accounts!inner(status))')
    .eq('id', menuId)
    .single()

  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }

  const menuRecord = menu as any
  const restaurant = Array.isArray(menuRecord.restaurants) ? menuRecord.restaurants[0] : menuRecord.restaurants
  const account = Array.isArray(restaurant.restaurant_accounts)
    ? restaurant.restaurant_accounts[0]
    : restaurant.restaurant_accounts

  if (account.status !== 'approved') {
    throw createError({ statusCode: 403, statusMessage: 'Restaurant must be approved before publishing menus' })
  }

  const config = useRuntimeConfig()
  const url = `${config.public.siteUrl}/menu/${restaurant.slug}/${menu.slug}`
  const qrCodeUrl = await QRCode.toDataURL(url, { margin: 1, width: 720 })

  const { data, error: updateError } = await admin
    .from('menus')
    .update({
      status: 'published',
      published_at: new Date().toISOString(),
      qr_code_url: qrCodeUrl
    })
    .eq('id', menuId)
    .select('*')
    .single()

  if (updateError) {
    throw createError({ statusCode: 500, statusMessage: updateError.message })
  }

  return { menu: data, url, qrCodeUrl }
})

