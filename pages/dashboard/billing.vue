<script setup lang="ts">
definePageMeta({ middleware: 'auth', layout: 'dashboard' })
useSeoMeta({ title: 'Billing' })

const { request } = usePratikoApi()
const { data: restaurants } = await useAsyncData('billing-restaurants', () => request<any[]>('/api/restaurants'), {
  default: () => []
})

const accounts = computed(() => {
  const map = new Map<string, any>()
  for (const restaurant of restaurants.value ?? []) {
    const account = restaurant.restaurant_accounts
    if (!account?.id) continue
    if (!map.has(account.id)) {
      map.set(account.id, {
        ...account,
        restaurants: []
      })
    }
    map.get(account.id).restaurants.push(restaurant)
  }
  return [...map.values()]
})

const loadingAccount = ref('')

async function startCheckout(accountId: string) {
  loadingAccount.value = accountId
  try {
    const result = await request<{ url: string }>('/api/stripe/checkout', {
      method: 'POST',
      body: { accountId }
    })
    if (result.url) window.location.href = result.url
  } finally {
    loadingAccount.value = ''
  }
}
</script>

<template>
  <div class="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
    <h1 class="text-2xl font-semibold text-zinc-950">Subscription</h1>
    <p class="mt-1 text-sm text-zinc-500">Free includes one menu and limited items. Premium unlocks AI, translations and multiple locations.</p>

    <div class="mt-6 grid gap-4 lg:grid-cols-2">
      <UCard :ui="{ root: 'rounded-md', body: 'p-5' }">
        <h2 class="text-lg font-semibold text-zinc-950">Free</h2>
        <p class="mt-2 text-sm text-zinc-500">1 restaurant, 1 menu, starter/main/drink/dessert limits, no AI.</p>
        <p class="mt-5 text-3xl font-semibold text-zinc-950">€0</p>
      </UCard>
      <UCard :ui="{ root: 'rounded-md border-emerald-300', body: 'p-5' }">
        <h2 class="text-lg font-semibold text-zinc-950">Premium</h2>
        <p class="mt-2 text-sm text-zinc-500">Multiple restaurants, 4 menus per restaurant, unlimited items, AI assistant and translations.</p>
        <p class="mt-5 text-3xl font-semibold text-zinc-950">€10<span class="text-sm font-normal text-zinc-500">/month</span></p>
      </UCard>
    </div>

    <div class="mt-8 space-y-3">
      <UCard v-for="account in accounts" :key="account.id" :ui="{ root: 'rounded-md', body: 'p-5' }">
        <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p class="text-sm text-zinc-500">Account</p>
            <h3 class="font-semibold text-zinc-950">{{ account.owner_name }}</h3>
            <p class="mt-1 text-sm text-zinc-500">{{ account.restaurants.map((restaurant: any) => restaurant.name).join(', ') }}</p>
          </div>
          <UButton color="primary" icon="i-lucide-credit-card" :loading="loadingAccount === account.id" @click="startCheckout(account.id)">
            Upgrade to Premium
          </UButton>
        </div>
      </UCard>
    </div>
  </div>
</template>

