import { aiChatSchema, parseBody } from '~/server/utils/validation'
import { menuAssistantSystemPrompt } from '~/server/utils/openai'

export default defineEventHandler(async (event) => {
  assertRateLimit(event, { key: 'ai-chat', limit: 12, windowMs: 60_000 })

  const body = parseBody(aiChatSchema, await readBody(event))
  await requirePremiumRestaurant(body.menuId)

  const admin = getSupabaseAdmin()
  const { data: items, error } = await admin
    .from('menu_items')
    .select('id, name, description, ai_info, price, allergens, spicy_level, item_type, is_available')
    .eq('menu_id', body.menuId)
    .eq('is_available', true)
    .order('sort_order', { ascending: true })

  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }

  const menuContext = (items ?? []).map((item) => ({
    id: item.id,
    name: item.name,
    type: item.item_type,
    price: Number(item.price),
    ai_info: item.ai_info,
    description: item.description,
    allergens: item.allergens,
    spicy_level: item.spicy_level
  }))

  const response = await getOpenAI().responses.create({
    model: process.env.OPENAI_MODEL || 'gpt-4.1-mini',
    input: [
      { role: 'system', content: menuAssistantSystemPrompt() },
      {
        role: 'user',
        content: [
          `Customer language: ${body.language}.`,
          `Restaurant menu JSON: ${JSON.stringify(menuContext)}.`,
          `Customer question: ${body.message}`
        ].join('\n')
      }
    ],
    max_output_tokens: 600
  })

  return {
    answer: response.output_text,
    itemCount: menuContext.length
  }
})

