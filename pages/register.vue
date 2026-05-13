<script setup lang="ts">
const supabase = useSupabaseClient()
const loading = ref(false)
const error = ref('')

const form = reactive({
  email: '',
  password: '',
  restaurantName: '',
  ownerName: '',
  phone: '',
  cuisineType: '',
  location: '',
  baseLanguage: 'pt'
})

useSeoMeta({ title: 'Criar conta' })

async function register() {
  loading.value = true
  error.value = ''
  try {
    await $fetch('/api/auth/register', {
      method: 'POST',
      body: form
    })

    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: form.email,
      password: form.password
    })

    if (signInError) throw signInError
    await navigateTo('/dashboard')
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Could not create account'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <main class="min-h-dvh px-5 py-8">
    <div class="mx-auto max-w-3xl">
      <NuxtLink to="/" class="mb-8 flex items-center gap-3 text-lg font-semibold text-zinc-950">
        <span class="grid size-9 place-items-center rounded-md bg-emerald-500 text-sm font-bold text-white">P</span>
        Pratiko
      </NuxtLink>
      <UCard :ui="{ root: 'rounded-md', body: 'p-6 sm:p-8' }">
        <h1 class="text-2xl font-semibold text-zinc-950">Criar restaurante</h1>
        <p class="mt-2 text-sm text-zinc-500">A candidatura fica pendente ate aprovacao manual da equipa Pratiko.</p>
        <form class="mt-6 grid gap-4 sm:grid-cols-2" @submit.prevent="register">
          <UFormField label="Restaurant name">
            <UInput v-model="form.restaurantName" required />
          </UFormField>
          <UFormField label="Owner name">
            <UInput v-model="form.ownerName" required />
          </UFormField>
          <UFormField label="Email">
            <UInput v-model="form.email" type="email" required />
          </UFormField>
          <UFormField label="Password">
            <UInput v-model="form.password" type="password" minlength="8" required />
          </UFormField>
          <UFormField label="Phone">
            <UInput v-model="form.phone" required />
          </UFormField>
          <UFormField label="Cuisine type">
            <UInput v-model="form.cuisineType" placeholder="Japanese, Italian, Portuguese..." required />
          </UFormField>
          <UFormField label="Location" class="sm:col-span-2">
            <UInput v-model="form.location" required />
          </UFormField>
          <UFormField label="Base language">
            <USelect v-model="form.baseLanguage" :items="[{ label: 'Portuguese', value: 'pt' }, { label: 'English', value: 'en' }]" />
          </UFormField>
          <div class="flex items-end sm:col-span-2">
            <UButton type="submit" color="primary" size="lg" :loading="loading" block>Criar candidatura</UButton>
          </div>
        </form>
        <p v-if="error" class="mt-4 text-sm text-red-600">{{ error }}</p>
      </UCard>
    </div>
  </main>
</template>

