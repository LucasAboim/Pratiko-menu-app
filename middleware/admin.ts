export default defineNuxtRouteMiddleware(async () => {
  const user = useSupabaseUser()
  if (!user.value) {
    return navigateTo('/login')
  }

  const supabase = useSupabaseClient() as any
  const { data } = await supabase.from('profiles').select('role').eq('id', user.value.id).maybeSingle()

  if (data?.role !== 'admin') {
    return navigateTo('/dashboard')
  }
})
