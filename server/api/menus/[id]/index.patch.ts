import { makeSlug } from '~/server/utils/slug'
import { menuUpdateSchema, parseBody } from '~/server/utils/validation'

export default defineEventHandler(async (event) => {
  const menuId = getRouterParam(event, 'id')
  if (!menuId) {
    throw createError({ statusCode: 400, statusMessage: 'Missing menu id' })
  }

  const body = parseBody(menuUpdateSchema, await readBody(event))
  const { admin } = await requireMenuAccess(event, menuId)

  const update: Record<string, unknown> = {}
  if (body.title) update.title = body.title
  if (body.slug) update.slug = makeSlug(body.slug)
  if (body.languageBase) update.language_base = body.languageBase
  if (body.theme) update.theme = body.theme
  if (body.status) update.status = body.status

  const { data, error } = await admin.from('menus').update(update).eq('id', menuId).select('*').single()
  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }

  return data
})

