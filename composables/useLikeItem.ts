export function useLikeItem() {
  const anonId = useAnonId()
  const likedIds = useState<Set<string>>('pratiko-liked-items', () => new Set())

  onMounted(() => {
    const raw = localStorage.getItem('pratiko_liked_items')
    if (raw) {
      likedIds.value = new Set(JSON.parse(raw) as string[])
    }
  })

  async function like(itemId: string) {
    if (!anonId.value) {
      return null
    }

    const result = await $fetch<{ likesCount: number | null }>('/api/likes', {
      method: 'POST',
      body: { itemId, anonId: anonId.value }
    })

    likedIds.value = new Set([...likedIds.value, itemId])
    localStorage.setItem('pratiko_liked_items', JSON.stringify([...likedIds.value]))
    return result.likesCount
  }

  function hasLiked(itemId: string) {
    return likedIds.value.has(itemId)
  }

  return { like, hasLiked }
}

