import QRCode from 'qrcode'

export default defineEventHandler(async (event) => {
  const menuId = getRouterParam(event, 'id')
  if (!menuId) {
    throw createError({ statusCode: 400, statusMessage: 'Missing menu id' })
  }

  const { admin } = await requireMenuAccess(event, menuId)
  const { data: menu, error } = await admin
    .from('menus')
    .select('id, slug, qr_code_url, restaurants!inner(slug)')
    .eq('id', menuId)
    .single()

  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }

  const menuRecord = menu as any
  const restaurant = Array.isArray(menuRecord.restaurants) ? menuRecord.restaurants[0] : menuRecord.restaurants
  const config = useRuntimeConfig()
  const url = `${config.public.siteUrl}/menu/${restaurant.slug}/${menu.slug}`
  const qrCodeUrl = menu.qr_code_url || (await QRCode.toDataURL(url, { margin: 1, width: 720 }))

  if (!menu.qr_code_url) {
    await admin.from('menus').update({ qr_code_url: qrCodeUrl }).eq('id', menuId)
  }

  return { url, qrCodeUrl }
})

