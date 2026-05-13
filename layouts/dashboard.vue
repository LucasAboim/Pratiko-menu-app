<script setup lang="ts">
const navigation = [
  { label: 'Overview', to: '/dashboard', icon: 'i-lucide-layout-dashboard' },
  { label: 'Billing', to: '/dashboard/billing', icon: 'i-lucide-credit-card' },
  { label: 'Admin', to: '/admin', icon: 'i-lucide-shield' }
]
</script>

<template>
  <div class="dashboard-grid min-h-dvh bg-zinc-50">
    <aside class="hidden border-r border-zinc-200 bg-white px-4 py-5 lg:block">
      <NuxtLink to="/dashboard" class="mb-8 flex items-center gap-3 px-2 text-lg font-semibold text-zinc-950">
        <span class="grid size-9 place-items-center rounded-md bg-emerald-500 text-sm font-bold text-white">P</span>
        Pratiko
      </NuxtLink>
      <nav class="space-y-1">
        <NuxtLink
          v-for="item in navigation"
          :key="item.to"
          :to="item.to"
          class="flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950"
          active-class="bg-zinc-900 text-white hover:bg-zinc-900 hover:text-white"
        >
          <UIcon :name="item.icon" class="size-4" />
          {{ item.label }}
        </NuxtLink>
      </nav>
    </aside>
    <main class="min-w-0">
      <header class="sticky top-0 z-20 border-b border-zinc-200 bg-white/85 px-4 py-3 backdrop-blur lg:hidden">
        <div class="flex items-center justify-between">
          <NuxtLink to="/dashboard" class="flex items-center gap-2 font-semibold text-zinc-950">
            <span class="grid size-8 place-items-center rounded-md bg-emerald-500 text-xs font-bold text-white">P</span>
            Pratiko
          </NuxtLink>
          <UDropdownMenu :items="[navigation]">
            <UButton icon="i-lucide-menu" color="neutral" variant="ghost" aria-label="Open navigation" />
          </UDropdownMenu>
        </div>
      </header>
      <slot />
    </main>
  </div>
</template>

