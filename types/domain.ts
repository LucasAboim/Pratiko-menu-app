export type UserRole = 'admin' | 'restaurant'
export type RestaurantStatus = 'pending' | 'approved' | 'rejected' | 'suspended'
export type MenuStatus = 'draft' | 'published'
export type SupportedLanguage = 'pt' | 'en' | 'es' | 'fr'

export type PlanCode = 'free' | 'premium'

export interface PlanLimits {
  restaurants: number | null
  menusPerRestaurant: number
  starters: number | null
  mains: number | null
  drinks: number | null
  desserts: number | null
  ai: boolean
  translations: boolean
  customThemes: boolean
}

export const SUPPORTED_LANGUAGES: Array<{ label: string; value: SupportedLanguage }> = [
  { label: 'Portugues', value: 'pt' },
  { label: 'English', value: 'en' },
  { label: 'Espanol', value: 'es' },
  { label: 'Francais', value: 'fr' }
]

export const PLAN_LIMITS: Record<PlanCode, PlanLimits> = {
  free: {
    restaurants: 1,
    menusPerRestaurant: 1,
    starters: 3,
    mains: 6,
    drinks: 9,
    desserts: 4,
    ai: false,
    translations: false,
    customThemes: false
  },
  premium: {
    restaurants: null,
    menusPerRestaurant: 4,
    starters: null,
    mains: null,
    drinks: null,
    desserts: null,
    ai: true,
    translations: true,
    customThemes: true
  }
}

export interface PublicMenuItem {
  id: string
  category_id: string
  name: string
  description: string | null
  price: number
  image_url: string | null
  allergens: string[]
  spicy_level: number | null
  likes_count: number
  item_type: string
  translated_name?: string | null
  translated_description?: string | null
}

export interface PublicMenuCategory {
  id: string
  name: string
  sort_order: number
  items: PublicMenuItem[]
}

export interface PublicMenuPayload {
  restaurant: {
    id: string
    name: string
    slug: string
    cuisine_type: string
    location: string
    is_premium: boolean
  }
  menu: {
    id: string
    title: string
    slug: string
    language_base: SupportedLanguage
    theme: Record<string, unknown>
  }
  categories: PublicMenuCategory[]
  popular: PublicMenuItem[]
}

