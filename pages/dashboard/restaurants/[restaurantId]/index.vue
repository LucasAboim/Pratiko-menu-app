<script setup lang="ts">
definePageMeta({ middleware: 'auth', layout: 'dashboard' })

const route = useRoute()
const restaurantId = route.params.restaurantId as string
const { request } = usePratikoApi()

const [{ data: menus, refresh: refreshMenus }, { data: analytics }] = await Promise.all([
  useAsyncData(`menus-${restaurantId}`, () => request<any[]>(`/api/menus?restaurantId=${restaurantId}`), { default: () => [] }),
  useAsyncData(`analytics-${restaurantId}`, () => request<any>(`/api/analytics/dashboard?restaurantId=${restaurantId}`), {
    default: () => ({ scans: 0, likes: 0, popularItems: [] })
  })
])

const title = ref('')
const creating = ref(false)

useSeoMeta({ title: 'Restaurant' })

async function createMenu() {
  if (!title.value.trim()) return
  creating.value = true
  try {
    await request('/api/menus', {
      method: 'POST',
      body: {
        restaurantId,
        title: title.value,
        languageBase: 'pt'
      }
    })
    title.value = ''
    await refreshMenus()
  } finally {
    creating.value = false
  }
}
</script>

<template>
  <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
    <div class="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 class="text-2xl font-semibold text-zinc-950">Restaurant workspace</h1>
        <p class="mt-1 text-sm text-zinc-500">Menus, QR codes and live customer analytics.</p>
      </div>
      <UButton to="/dashboard" icon="i-lucide-arrow-left" color="neutral" variant="outline">Back</UButton>
    </div>

    <div class="grid gap-4 md:grid-cols-3">
      <DashboardStatCard label="QR scans" :value="analytics.scans" icon="i-lucide-qr-code" />
      <DashboardStatCard label="Likes" :value="analytics.likes" icon="i-lucide-heart" />
      <DashboardStatCard label="Menus" :value="menus.length" icon="i-lucide-book-open" />
    </div>

    <div class="mt-8 grid gap-6 lg:grid-cols-[1fr_22rem]">
      <section class="space-y-4">
        <h2 class="text-lg font-semibold text-zinc-950">Menus</h2>
        <UCard v-for="menu in menus" :key="menu.id" :ui="{ root: 'rounded-md', body: 'p-5' }">
          <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div class="flex items-center gap-2">
                <h3 class="font-semibold text-zinc-950">{{ menu.title }}</h3>
                <DashboardMenuStatusBadge :status="menu.status" />
              </div>
              <p class="mt-1 text-sm text-zinc-500">{{ menu.categories?.length ?? 0 }} categories · {{ menu.menu_items?.length ?? 0 }} items</p>
            </div>
            <UButton :to="`/dashboard/restaurants/${restaurantId}/menus/${menu.id}`" icon="i-lucide-pencil" color="neutral" variant="outline">
              Edit
            </UButton>
          </div>
        </UCard>
      </section>

      <aside class="space-y-4">
        <UCard :ui="{ root: 'rounded-md', body: 'p-5' }">
          <h2 class="font-semibold text-zinc-950">New menu</h2>
          <form class="mt-4 space-y-3" @submit.prevent="createMenu">
            <UInput v-model="title" placeholder="Lunch menu" />
            <UButton type="submit" color="primary" icon="i-lucide-plus" :loading="creating" block>Create</UButton>
          </form>
        </UCard>

        <UCard :ui="{ root: 'rounded-md', body: 'p-5' }">
          <h2 class="font-semibold text-zinc-950">Popular dishes</h2>
          <div class="mt-4 space-y-3">
            <div v-for="item in analytics.popularItems" :key="item.id" class="flex items-center justify-between gap-3 text-sm">
              <span class="truncate text-zinc-700">{{ item.name }}</span>
              <UBadge color="neutral" variant="soft">{{ item.likes_count }}</UBadge>
            </div>
          </div>
        </UCard>
      </aside>
    </div>
  </div>
</template>

