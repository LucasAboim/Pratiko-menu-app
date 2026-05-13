<script setup lang="ts">
const supabase = useSupabaseClient()
const email = ref('')
const password = ref('')
const loading = ref(false)
const error = ref('')

useSeoMeta({ title: 'Login' })

async function login() {
  loading.value = true
  error.value = ''
  const { error: signInError } = await supabase.auth.signInWithPassword({
    email: email.value,
    password: password.value
  })
  loading.value = false

  if (signInError) {
    error.value = signInError.message
    return
  }

  await navigateTo('/dashboard')
}
</script>

<template>
  <main class="grid min-h-dvh place-items-center px-5 py-10">
    <UCard class="w-full max-w-md" :ui="{ root: 'rounded-md', body: 'p-6' }">
      <div class="mb-6">
        <NuxtLink to="/" class="flex items-center gap-3 text-lg font-semibold text-zinc-950">
          <span class="grid size-9 place-items-center rounded-md bg-emerald-500 text-sm font-bold text-white">P</span>
          Pratiko
        </NuxtLink>
        <h1 class="mt-8 text-2xl font-semibold text-zinc-950">Entrar</h1>
      </div>
      <form class="space-y-4" @submit.prevent="login">
        <UFormField label="Email">
          <UInput v-model="email" type="email" autocomplete="email" required />
        </UFormField>
        <UFormField label="Password">
          <UInput v-model="password" type="password" autocomplete="current-password" required />
        </UFormField>
        <UButton type="submit" color="primary" block :loading="loading">Entrar</UButton>
      </form>
      <p v-if="error" class="mt-4 text-sm text-red-600">{{ error }}</p>
      <p class="mt-6 text-sm text-zinc-500">
        Novo no Pratiko?
        <NuxtLink to="/register" class="font-medium text-emerald-700">Criar conta</NuxtLink>
      </p>
    </UCard>
  </main>
</template>

