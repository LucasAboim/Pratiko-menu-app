import slugify from 'slugify'

export function makeSlug(value: string) {
  return slugify(value, {
    lower: true,
    strict: true,
    trim: true,
    locale: 'pt'
  })
}

export function uniqueSlug(value: string) {
  return `${makeSlug(value)}-${Math.random().toString(36).slice(2, 7)}`
}

