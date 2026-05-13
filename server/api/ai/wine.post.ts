import { parseBody, wineSchema } from '~/server/utils/validation'
import { wineRecommendationSchema } from '~/server/utils/openai'

export default defineEventHandler(async (event) => {
  assertRateLimit(event, { key: 'ai-wine', limit: 16, windowMs: 60_000 })
  const body = parseBody(wineSchema, await readBody(event))

  await requirePremiumRestaurant(body.menuId)
  const admin = getSupabaseAdmin()

  const [{ data: selectedItems, error: selectedError }, { data: drinks, error: drinksError }] = await Promise.all([
    admin
      .from('menu_items')
      .select('id, name, description, ai_info, item_type')
      .eq('menu_id', body.menuId)
      .in('id', [body.starterItemId, body.mainItemId].filter(Boolean) as string[]),
    admin
      .from('menu_items')
      .select('id, name, description, ai_info, image_url, price')
      .eq('menu_id', body.menuId)
      .eq('item_type', 'drink')
      .eq('is_available', true)
  ])

  if (selectedError) {
    throw createError({ statusCode: 500, statusMessage: selectedError.message })
  }

  if (drinksError) {
    throw createError({ statusCode: 500, statusMessage: drinksError.message })
  }

  if (!drinks?.length) {
    throw createError({ statusCode: 404, statusMessage: 'This menu has no drinks available for pairing' })
  }

  const response = await getOpenAI().responses.create({
    model: process.env.OPENAI_MODEL || 'gpt-4.1-mini',
    input: [
      {
        role: 'system',
        content:
          'Recommend exactly one drink from the provided drinks list. Return only JSON with drink_id, title, and reason. Never recommend a drink that is not in the list.'
      },
      {
        role: 'user',
        content: JSON.stringify({
          language: body.language,
          selected_dishes: selectedItems,
          customer_message: body.message,
          available_drinks: drinks.map((drink) => ({
            id: drink.id,
            name: drink.name,
            description: drink.description,
            ai_info: drink.ai_info,
            price: Number(drink.price)
          }))
        })
      }
    ],
    max_output_tokens: 350
  })

  const parsed = wineRecommendationSchema.parse(parseJson(response.output_text))
  const drink = drinks.find((candidate) => candidate.id === parsed.drink_id)

  if (!drink) {
    throw createError({ statusCode: 502, statusMessage: 'AI returned a drink outside the restaurant menu' })
  }

  return {
    recommendation: {
      ...parsed,
      drink: {
        id: drink.id,
        name: drink.name,
        description: drink.description,
        image_url: drink.image_url,
        price: Number(drink.price)
      }
    }
  }
})

function parseJson(text: string) {
  const trimmed = text.trim()
  try {
    return JSON.parse(trimmed)
  } catch {
    const match = trimmed.match(/\{[\s\S]*\}/)
    if (!match) {
      throw createError({ statusCode: 502, statusMessage: 'AI pairing returned invalid JSON' })
    }
    return JSON.parse(match[0])
  }
}

