import { categoryCreateSchema, parseBody } from '~/server/utils/validation'
import { makeSlug } from '~/server/utils/slug'

export default defineEventHandler(async (event) => {
  const body = parseBody(categoryCreateSchema, await readBody(event))
  const { admin } = await requireMenuAccess(event, body.menuId)

  const { data, error } = await admin
    .from('categories')
    .insert({
      menu_id: body.menuId,
      name: body.name,
      slug: makeSlug(body.name),
      sort_order: body.sortOrder
    })
    .select('*')
    .single()

  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }

  return data
})

