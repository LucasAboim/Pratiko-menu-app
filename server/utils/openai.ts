import OpenAI from 'openai'
import { z } from 'zod'

let openai: OpenAI | null = null

export function getOpenAI() {
  const config = useRuntimeConfig()
  const apiKey = config.openaiApiKey || process.env.OPENAI_API_KEY
  if (!apiKey) {
    throw createError({ statusCode: 500, statusMessage: 'Missing OpenAI API key' })
  }

  openai ??= new OpenAI({ apiKey })
  return openai
}

export const translationSchema = z.object({
  translated_name: z.string().min(1),
  translated_description: z.string().nullable().default(null)
})

export const wineRecommendationSchema = z.object({
  drink_id: z.string().uuid(),
  title: z.string().min(1),
  reason: z.string().min(1).max(420)
})

export function menuAssistantSystemPrompt() {
  return [
    'You are Pratiko, a careful AI menu assistant for a restaurant digital menu.',
    'Answer customer food questions using the restaurant menu only when recommending dishes.',
    'Priority order for dish facts: 1) ai_info, 2) description, 3) cautious general culinary knowledge.',
    'Never invent dishes, drinks, prices, allergens, or availability.',
    'If the menu does not contain a requested item, say so and offer nearby options that exist.',
    'Keep answers brief, practical, warm, and in the customer selected language.'
  ].join(' ')
}

