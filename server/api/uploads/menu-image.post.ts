import { nanoid } from 'nanoid'

export default defineEventHandler(async (event) => {
  const form = await readMultipartFormData(event)
  const restaurantId = form?.find((part) => part.name === 'restaurantId')?.data?.toString()
  const file = form?.find((part) => part.name === 'image')

  if (!restaurantId || !file?.data) {
    throw createError({ statusCode: 400, statusMessage: 'restaurantId and image are required' })
  }

  const { admin } = await requireRestaurantAccess(event, restaurantId)
  const optimized = await optimizeMenuImage({
    data: file.data,
    type: file.type,
    filename: file.filename
  })

  const objectPath = `${restaurantId}/${nanoid(14)}.${optimized.extension}`
  const { error } = await admin.storage.from('menu-images').upload(objectPath, optimized.buffer, {
    contentType: optimized.contentType,
    upsert: false
  })

  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }

  const { data } = admin.storage.from('menu-images').getPublicUrl(objectPath)
  return { url: data.publicUrl, path: objectPath }
})

