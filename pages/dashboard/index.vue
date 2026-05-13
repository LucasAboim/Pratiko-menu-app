<script setup lang="ts">
definePageMeta({ middleware: 'auth', layout: 'dashboard' })
useSeoMeta({ title: 'Dashboard' })

const { request } = usePratikoApi()
const { data: restaurants, pending, refresh } = await useAsyncData('restaurants', () => request<any[]>('/api/restaurants'), {
  default: () => []
})

const totals = computed(() => {
  const list = restaurants.value ?? []
  return {
    restaurants: list.length,
    menus: list.reduce((sum, restaurant: any) => sum + (restaurant.menus?.length ?? 0), 0),
    published: list.reduce(
      (sum, restaurant: any) => sum + (restaurant.menus?.filter((menu: any) => menu.status === 'published').length ?? 0),
      0
    )
  }
})
</script>

<template>
  <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
    <div class="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 class="text-2xl font-semibold text-zinc-950">Restaurant dashboard</h1>
        <p class="mt-1 text-sm text-zinc-500">Manage locations, menus, QR codes and premium features.</p>
      </div>
      <UButton icon="i-lucide-refresh-cw" color="neutral" variant="outline" @click="() => refresh()">Refresh</UButton>
    </div>

    <div class="grid gap-4 md:grid-cols-3">
      <DashboardStatCard label="Restaurants" :value="totals.restaurants" icon="i-lucide-store" />
      <DashboardStatCard label="Menus" :value="totals.menus" icon="i-lucide-menu-square" />
      <DashboardStatCard label="Published" :value="totals.published" icon="i-lucide-qr-code" />
    </div>

    <div class="mt-6">
      <CommonEmptyState v-if="!pending && !restaurants?.length" icon="i-lucide-store" title="No restaurants yet" description="Create an account from registration or ask an admin to connect a restaurant." />
      <div v-else class="grid gap-4 lg:grid-cols-2">
        <UCard v-for="restaurant in restaurants" :key="restaurant.id" :ui="{ root: 'rounded-md', body: 'p-5' }">
          <div class="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <div class="flex items-center gap-2">
                <h2 class="text-lg font-semibold text-zinc-950">{{ restaurant.name }}</h2>
                <UBadge :color="restaurant.restaurant_accounts?.status === 'approved' ? 'success' : 'warning'" variant="soft">
                  {{ restaurant.restaurant_accounts?.status }}
                </UBadge>
                <UBadge v-if="restaurant.is_premium" color="primary" variant="soft">Premium</UBadge>
              </div>
              <p class="mt-1 text-sm text-zinc-500">{{ restaurant.cuisine_type }} · {{ restaurant.location }}</p>
            </div>
            <UButton :to="`/dashboard/restaurants/${restaurant.id}`" icon="i-lucide-arrow-right" color="neutral" variant="outline">
              Manage
            </UButton>
          </div>
          <div class="mt-5 grid gap-2 sm:grid-cols-2">
            <NuxtLink
              v-for="menu in restaurant.menus"
              :key="menu.id"
              :to="`/dashboard/restaurants/${restaurant.id}/menus/${menu.id}`"
              class="rounded-md border border-zinc-200 p-3 hover:border-zinc-400"
            >
              <div class="flex items-center justify-between gap-2">
                <span class="text-sm font-medium text-zinc-950">{{ menu.title }}</span>
                <DashboardMenuStatusBadge :status="menu.status" />
              </div>
            </NuxtLink>
          </div>
        </UCard>
      </div>
    </div>
  </div>
</template>
