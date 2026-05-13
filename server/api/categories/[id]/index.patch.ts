import { categoryUpdateSchema, parseBody } from '~/server/utils/validation'
import { makeSlug } from '~/server/utils/slug'

export default defineEventHandler(async (event) => {
  const categoryId = getRouterParam(event, 'id')
  if (!categoryId) {
    throw createError({ statusCode: 400, statusMessage: 'Missing category id' })
  }

  const body = parseBody(categoryUpdateSchema, await readBody(event))
  const admin = getSupabaseAdmin()
  const { data: category, error: categoryError } = await admin
    .from('categories')
    .select('id, menu_id')
    .eq('id', categoryId)
    .single()

  if (categoryError) {
    throw createError({ statusCode: 404, statusMessage: 'Category not found' })
  }

  await requireMenuAccess(event, category.menu_id)

  const update: Record<string, unknown> = {}
  if (body.name) {
    update.name = body.name
    update.slug = makeSlug(body.name)
  }
  if (body.sortOrder !== undefined) update.sort_order = body.sortOrder

  const { data, error } = await admin.from('categories').update(update).eq('id', categoryId).select('*').single()
  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }
  return data
})

