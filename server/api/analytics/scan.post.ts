import { z } from 'zod'
import { parseBody, uuidSchema } from '~/server/utils/validation'

const schema = z.object({
  menuId: uuidSchema,
  anonId: z.string().min(16).max(128).optional().nullable()
})

export default defineEventHandler(async (event) => {
  assertRateLimit(event, { key: 'scan', limit: 40, windowMs: 60_000 })
  const body = parseBody(schema, await readBody(event))
  const admin = getSupabaseAdmin()
  const forwardedFor = getHeader(event, 'x-forwarded-for')?.split(',')[0]?.trim()

  const { error } = await admin.from('menu_scans').insert({
    menu_id: body.menuId,
    anon_id: body.anonId,
    user_agent: getHeader(event, 'user-agent'),
    ip_hash: forwardedFor ? await hashIp(forwardedFor) : null
  })

  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }

  return { ok: true }
})

async function hashIp(value: string) {
  const encoder = new TextEncoder()
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(value))
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
}

