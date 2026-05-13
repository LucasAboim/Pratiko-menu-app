export function useAuthProfile() {
  const user = useSupabaseUser()
  const supabase = useSupabaseClient() as any

  const profile = useState<any | null>('pratiko-profile', () => null)

  async function loadProfile() {
    if (!user.value) {
      profile.value = null
      return null
    }

    const { data } = await supabase.from('profiles').select('*').eq('id', user.value.id).maybeSingle()
    profile.value = data
    return data
  }

  watch(user, () => {
    void loadProfile()
  }, { immediate: true })

  return { user, profile, loadProfile }
}
