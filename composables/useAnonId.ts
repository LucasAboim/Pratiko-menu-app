import { nanoid } from 'nanoid'

export function useAnonId() {
  const anonId = useState<string>('pratiko-anon-id', () => '')

  onMounted(() => {
    const key = 'pratiko_anon_id'
    const existing = localStorage.getItem(key)
    if (existing) {
      anonId.value = existing
      return
    }

    const created = nanoid(28)
    localStorage.setItem(key, created)
    anonId.value = created
  })

  return anonId
}

