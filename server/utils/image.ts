import sharp from 'sharp'

const allowedImageTypes = new Set(['image/jpeg', 'image/png', 'image/webp'])

export async function optimizeMenuImage(file: { data: Buffer; type?: string; filename?: string }) {
  if (!file.type || !allowedImageTypes.has(file.type)) {
    throw createError({ statusCode: 415, statusMessage: 'Only JPEG, PNG and WebP images are allowed' })
  }

  if (file.data.byteLength > 6 * 1024 * 1024) {
    throw createError({ statusCode: 413, statusMessage: 'Image must be smaller than 6MB before optimization' })
  }

  const optimized = await sharp(file.data)
    .rotate()
    .resize({
      width: 1280,
      height: 1280,
      fit: 'inside',
      withoutEnlargement: true
    })
    .webp({ quality: 78, effort: 5 })
    .toBuffer()

  return {
    buffer: optimized,
    contentType: 'image/webp',
    extension: 'webp'
  }
}

