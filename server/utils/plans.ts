import { PLAN_LIMITS, type PlanCode } from '~/types/domain'

export function getPlanFromPremium(isPremium: boolean): PlanCode {
  return isPremium ? 'premium' : 'free'
}

export function getPlanLimits(isPremium: boolean) {
  return PLAN_LIMITS[getPlanFromPremium(isPremium)]
}

export function assertWithinLimit(currentCount: number, limit: number | null, message: string) {
  if (limit !== null && currentCount >= limit) {
    throw createError({ statusCode: 402, statusMessage: message })
  }
}

export function defaultTheme() {
  return {
    accent: '#10b981',
    background: '#fff7ed',
    text: '#18181b',
    radius: '8'
  }
}

export const defaultCategories = [
  { name: 'Starters', slug: 'starters', item_type: 'starter' },
  { name: 'Main dishes', slug: 'main-dishes', item_type: 'main' },
  { name: 'Drinks', slug: 'drinks', item_type: 'drink' },
  { name: 'Desserts', slug: 'desserts', item_type: 'dessert' }
]

