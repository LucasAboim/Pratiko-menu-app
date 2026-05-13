import type { H3Event } from 'h3'

const buckets = new Map<string, { count: number; resetAt: number }>()

export function assertRateLimit(event: H3Event, options: { key: string; limit: number; windowMs: number }) {
  const forwardedFor = getHeader(event, 'x-forwarded-for')?.split(',')[0]?.trim()
  const ip = forwardedFor || event.node.req.socket.remoteAddress || 'unknown'
  const key = `${options.key}:${ip}`
  const now = Date.now()
  const bucket = buckets.get(key)

  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + options.windowMs })
    return
  }

  if (bucket.count >= options.limit) {
    throw createError({ statusCode: 429, statusMessage: 'Too many requests. Please try again shortly.' })
  }

  bucket.count += 1
}

