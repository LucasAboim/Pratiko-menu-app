<script setup lang="ts">
definePageMeta({ middleware: 'admin', layout: 'dashboard' })
useSeoMeta({ title: 'Admin' })

const { request } = usePratikoApi()
const { data: restaurants, refresh } = await useAsyncData('admin-restaurants', () => request<any[]>('/api/admin/restaurants'), {
  default: () => []
})

const loading = ref('')

async function setStatus(id: string, status: 'approved' | 'rejected' | 'suspended') {
  loading.value = `${id}-${status}`
  try {
    await request(`/api/admin/restaurants/${id}/status`, {
      method: 'PATCH',
      body: { status }
    })
    await refresh()
  } finally {
    loading.value = ''
  }
}

async function enablePremium(id: string, enabled: boolean) {
  loading.value = `${id}-premium`
  try {
    await request(`/api/admin/restaurants/${id}/premium`, {
      method: 'PATCH',
      body: { enabled }
    })
    await refresh()
  } finally {
    loading.value = ''
  }
}
</script>

<template>
  <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
    <h1 class="text-2xl font-semibold text-zinc-950">Platform admin</h1>
    <p class="mt-1 text-sm text-zinc-500">Review restaurants, control access and manage premium overrides.</p>

    <div class="mt-6 space-y-4">
      <UCard v-for="restaurant in restaurants" :key="restaurant.id" :ui="{ root: 'rounded-md', body: 'p-5' }">
        <div class="flex flex-col gap-5 xl:flex-row xl:items-start xl:justify-between">
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2">
              <h2 class="text-lg font-semibold text-zinc-950">{{ restaurant.name }}</h2>
              <UBadge :color="restaurant.restaurant_accounts.status === 'approved' ? 'success' : 'warning'" variant="soft">
                {{ restaurant.restaurant_accounts.status }}
              </UBadge>
              <UBadge v-if="restaurant.is_premium" color="primary" variant="soft">Premium</UBadge>
            </div>
            <p class="mt-1 text-sm text-zinc-500">{{ restaurant.cuisine_type }} · {{ restaurant.location }}</p>
            <p class="mt-2 text-sm text-zinc-500">
              Owner: {{ restaurant.restaurant_accounts.owner_name }} · Signup:
              {{ new Date(restaurant.restaurant_accounts.created_at).toLocaleDateString('pt-PT') }}
            </p>
          </div>
          <div class="flex flex-wrap gap-2">
            <UButton size="sm" color="success" icon="i-lucide-check" :loading="loading === `${restaurant.id}-approved`" @click="setStatus(restaurant.id, 'approved')">Approve</UButton>
            <UButton size="sm" color="warning" icon="i-lucide-x" :loading="loading === `${restaurant.id}-rejected`" @click="setStatus(restaurant.id, 'rejected')">Reject</UButton>
            <UButton size="sm" color="error" icon="i-lucide-ban" :loading="loading === `${restaurant.id}-suspended`" @click="setStatus(restaurant.id, 'suspended')">Suspend</UButton>
            <UButton size="sm" color="primary" variant="outline" icon="i-lucide-star" :loading="loading === `${restaurant.id}-premium`" @click="enablePremium(restaurant.id, !restaurant.is_premium)">
              {{ restaurant.is_premium ? 'Disable premium' : 'Enable premium' }}
            </UButton>
            <UButton size="sm" color="neutral" variant="ghost" :to="`/dashboard/restaurants/${restaurant.id}`" icon="i-lucide-log-in">Access</UButton>
          </div>
        </div>
      </UCard>
    </div>
  </div>
</template>

