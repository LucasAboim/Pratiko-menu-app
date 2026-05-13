import { aiTranslateSchema, parseBody } from '~/server/utils/validation'
import { translationSchema } from '~/server/utils/openai'

export default defineEventHandler(async (event) => {
  assertRateLimit(event, { key: 'ai-translate', limit: 40, windowMs: 60_000 })
  const body = parseBody(aiTranslateSchema, await readBody(event))

  const admin = getSupabaseAdmin()
  const { data: item, error: itemError } = await admin
    .from('menu_items')
    .select('id, menu_id, name, description, menus!inner(language_base)')
    .eq('id', body.itemId)
    .single()

  if (itemError) {
    throw createError({ statusCode: 404, statusMessage: 'Item not found' })
  }

  await requireMenuAccess(event, item.menu_id)
  await requirePremiumRestaurant(item.menu_id)

  const { data: cached, error: cachedError } = await admin
    .from('menu_item_translations')
    .select('*')
    .eq('item_id', body.itemId)
    .eq('language', body.language)
    .maybeSingle()

  if (cachedError) {
    throw createError({ statusCode: 500, statusMessage: cachedError.message })
  }

  if (cached) {
    return { translation: cached, cached: true }
  }

  const response = await getOpenAI().responses.create({
    model: process.env.OPENAI_MODEL || 'gpt-4.1-mini',
    input: [
      {
        role: 'system',
        content:
          'Translate restaurant menu text. Return only JSON with translated_name and translated_description. Preserve dish names if they are brand names. Do not add new ingredients.'
      },
      {
        role: 'user',
        content: JSON.stringify({
          target_language: body.language,
          name: item.name,
          description: item.description
        })
      }
    ],
    max_output_tokens: 350
  })

  const parsed = translationSchema.parse(parseJson(response.output_text))
  const { data, error } = await admin
    .from('menu_item_translations')
    .upsert({
      item_id: body.itemId,
      language: body.language,
      translated_name: parsed.translated_name,
      translated_description: parsed.translated_description,
      model: process.env.OPENAI_MODEL || 'gpt-4.1-mini'
    })
    .select('*')
    .single()

  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }

  return { translation: data, cached: false }
})

function parseJson(text: string) {
  const trimmed = text.trim()
  try {
    return JSON.parse(trimmed)
  } catch {
    const match = trimmed.match(/\{[\s\S]*\}/)
    if (!match) {
      throw createError({ statusCode: 502, statusMessage: 'AI translation returned invalid JSON' })
    }
    return JSON.parse(match[0])
  }
}

