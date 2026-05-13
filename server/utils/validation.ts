import { z } from 'zod'

export const uuidSchema = z.string().uuid()

export const languageSchema = z.enum(['pt', 'en', 'es', 'fr'])

export const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(128),
  restaurantName: z.string().trim().min(2).max(120),
  ownerName: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(6).max(40),
  cuisineType: z.string().trim().min(2).max(80),
  location: z.string().trim().min(2).max(160),
  baseLanguage: z.enum(['pt', 'en']).default('pt')
})

export const restaurantSchema = z.object({
  accountId: uuidSchema,
  name: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(6).max(40).optional().nullable(),
  email: z.string().email().optional().nullable(),
  cuisineType: z.string().trim().min(2).max(80),
  location: z.string().trim().min(2).max(160)
})

export const menuCreateSchema = z.object({
  restaurantId: uuidSchema,
  title: z.string().trim().min(2).max(100),
  languageBase: z.enum(['pt', 'en']).default('pt')
})

export const menuUpdateSchema = z.object({
  title: z.string().trim().min(2).max(100).optional(),
  slug: z.string().trim().min(2).max(100).optional(),
  languageBase: z.enum(['pt', 'en']).optional(),
  theme: z.record(z.string(), z.unknown()).optional(),
  status: z.enum(['draft', 'published']).optional()
})

export const categoryCreateSchema = z.object({
  menuId: uuidSchema,
  name: z.string().trim().min(2).max(80),
  sortOrder: z.number().int().min(0).default(0)
})

export const categoryUpdateSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  sortOrder: z.number().int().min(0).optional()
})

export const itemCreateSchema = z.object({
  menuId: uuidSchema,
  categoryId: uuidSchema,
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(900).optional().nullable(),
  aiInfo: z.string().trim().max(1600).optional().nullable(),
  imageUrl: z.string().url().optional().nullable(),
  price: z.number().min(0).max(100000),
  allergens: z.array(z.string().trim().min(1).max(40)).default([]),
  spicyLevel: z.number().int().min(0).max(5).optional().nullable(),
  itemType: z.enum(['starter', 'main', 'drink', 'dessert', 'other']).default('other'),
  sortOrder: z.number().int().min(0).default(0),
  isAvailable: z.boolean().default(true)
})

export const itemUpdateSchema = itemCreateSchema.partial().omit({ menuId: true }).extend({
  categoryId: uuidSchema.optional()
})

export const likeSchema = z.object({
  itemId: uuidSchema,
  anonId: z.string().trim().min(16).max(128)
})

export const aiChatSchema = z.object({
  menuId: uuidSchema,
  message: z.string().trim().min(2).max(700),
  language: languageSchema.default('pt')
})

export const aiTranslateSchema = z.object({
  itemId: uuidSchema,
  language: languageSchema
})

export const wineSchema = z.object({
  menuId: uuidSchema,
  starterItemId: uuidSchema.optional().nullable(),
  mainItemId: uuidSchema.optional().nullable(),
  message: z.string().trim().max(500).optional().nullable(),
  language: languageSchema.default('pt')
})

export function parseBody<T extends z.ZodTypeAny>(schema: T, body: unknown): z.infer<T> {
  const parsed = schema.safeParse(body)
  if (!parsed.success) {
    throw createError({
      statusCode: 422,
      statusMessage: parsed.error.issues.map((issue) => issue.message).join(', ')
    })
  }
  return parsed.data
}
