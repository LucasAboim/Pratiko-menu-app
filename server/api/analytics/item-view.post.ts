import { z } from 'zod'
import { parseBody, uuidSchema } from '~/server/utils/validation'

const schema = z.object({
  itemId: uuidSchema,
  anonId: z.string().min(16).max(128).optional().nullable()
})

export default defineEventHandler(async (event) => {
  assertRateLimit(event, { key: 'item-view', limit: 120, windowMs: 60_000 })
  const body = parseBody(schema, await readBody(event))
  const admin = getSupabaseAdmin()

  const { error } = await admin.from('item_views').insert({
    menu_item_id: body.itemId,
    anon_id: body.anonId
  })

  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }

  return { ok: true }
})

