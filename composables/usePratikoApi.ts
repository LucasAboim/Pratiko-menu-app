export function usePratikoApi() {
  const supabase = useSupabaseClient()

  async function request<T>(url: string, options: Parameters<typeof $fetch<T>>[1] = {}) {
    const { data } = await supabase.auth.getSession()
    const headers = new Headers(options.headers as HeadersInit | undefined)

    if (data.session?.access_token) {
      headers.set('Authorization', `Bearer ${data.session.access_token}`)
    }

    return $fetch<T>(url, {
      ...options,
      headers
    })
  }

  return { request }
}

