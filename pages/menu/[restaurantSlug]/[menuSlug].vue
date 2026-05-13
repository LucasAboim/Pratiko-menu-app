<script setup lang="ts">
import type { PublicMenuPayload, SupportedLanguage } from '~/types/domain'

definePageMeta({ layout: 'default' })

const route = useRoute()
const restaurantSlug = route.params.restaurantSlug as string
const menuSlug = route.params.menuSlug as string
const language = ref<SupportedLanguage>((route.query.lang?.toString() as SupportedLanguage) || 'pt')
const activeTab = ref<'menu' | 'assistant' | 'popular'>('menu')
const anonId = useAnonId()

const { data, pending, refresh } = await useFetch<PublicMenuPayload>(
  () => `/api/public/menu/${restaurantSlug}/${menuSlug}?lang=${language.value}`,
  {
    key: `public-menu-${restaurantSlug}-${menuSlug}`,
    watch: [language]
  }
)

watch(language, () => {
  const query = { ...route.query, lang: language.value }
  navigateTo({ query }, { replace: true })
})

const style = computed(() => {
  const theme = (data.value?.menu.theme || {}) as Record<string, unknown>
  return {
    '--menu-accent': String(theme.accent || '#10b981'),
    '--menu-bg': String(theme.background || '#fff7ed'),
    '--menu-text': String(theme.text || '#18181b')
  }
})

useSeoMeta({
  title: () => data.value ? `${data.value.restaurant.name} - ${data.value.menu.title}` : 'Menu',
  description: () => data.value ? `${data.value.restaurant.cuisine_type} menu in ${data.value.restaurant.location}` : 'Digital restaurant menu',
  ogTitle: () => data.value ? `${data.value.restaurant.name} menu` : 'Pratiko menu'
})

onMounted(async () => {
  if (!data.value?.menu.id) return
  await $fetch('/api/analytics/scan', {
    method: 'POST',
    body: {
      menuId: data.value.menu.id,
      anonId: anonId.value || null
    }
  }).catch(() => null)
})

async function trackView(itemId: string) {
  await $fetch('/api/analytics/item-view', {
    method: 'POST',
    body: {
      itemId,
      anonId: anonId.value || null
    }
  }).catch(() => null)
}
</script>

<template>
  <main class="customer-shell" :style="style">
    <div v-if="pending" class="grid min-h-dvh place-items-center">
      <UIcon name="i-lucide-loader-circle" class="size-8 animate-spin text-zinc-400" />
    </div>

    <div v-else-if="data" class="mx-auto min-h-dvh max-w-md pb-28 sm:border-x sm:border-zinc-200">
      <header class="sticky top-0 z-20 border-b border-white/60 bg-white/80 px-4 py-4 backdrop-blur">
        <div class="flex items-start justify-between gap-3">
          <div class="min-w-0">
            <p class="text-sm font-medium text-zinc-500">{{ data.restaurant.cuisine_type }} · {{ data.restaurant.location }}</p>
            <h1 class="truncate text-2xl font-semibold text-zinc-950">{{ data.restaurant.name }}</h1>
            <p class="mt-1 text-sm text-zinc-500">{{ data.menu.title }}</p>
          </div>
          <CustomerLanguageSwitcher v-model="language" />
        </div>
      </header>

      <section v-show="activeTab === 'menu'" class="px-4 py-5">
        <div class="mb-4 flex gap-2 overflow-x-auto pb-1">
          <a
            v-for="category in data.categories"
            :key="category.id"
            :href="`#category-${category.id}`"
            class="shrink-0 rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm font-medium text-zinc-700"
          >
            {{ category.name }}
          </a>
        </div>

        <section v-for="category in data.categories" :id="`category-${category.id}`" :key="category.id" class="mb-8 scroll-mt-28">
          <div class="mb-3 flex items-center justify-between">
            <h2 class="text-lg font-semibold text-zinc-950">{{ category.name }}</h2>
            <UBadge color="neutral" variant="soft">{{ category.items.length }}</UBadge>
          </div>
          <div class="space-y-4">
            <CustomerMenuItemCard
              v-for="item in category.items"
              :key="item.id"
              :item="item"
              @view="trackView"
            />
          </div>
        </section>
      </section>

      <section v-show="activeTab === 'assistant'" class="space-y-5 px-4 py-5">
        <CustomerAssistantPanel :menu-id="data.menu.id" :premium="data.restaurant.is_premium" :language="language" />
        <CustomerWineRecommender
          :menu-id="data.menu.id"
          :premium="data.restaurant.is_premium"
          :language="language"
          :categories="data.categories"
        />
      </section>

      <section v-show="activeTab === 'popular'" class="px-4 py-5">
        <h2 class="mb-4 text-lg font-semibold text-zinc-950">Most liked</h2>
        <div class="space-y-4">
          <CustomerMenuItemCard
            v-for="item in data.popular"
            :key="item.id"
            :item="item"
            @view="trackView"
          />
        </div>
      </section>

      <CustomerBottomNav :active="activeTab" @select="activeTab = $event" />
    </div>
  </main>
</template>
