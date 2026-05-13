<script setup lang="ts">
import type { PublicMenuCategory, PublicMenuItem } from '~/types/domain'

const props = defineProps<{
  menuId: string
  premium: boolean
  language: string
  categories: PublicMenuCategory[]
}>()

const { formatPrice } = useMoney()
const starterItemId = ref('')
const mainItemId = ref('')
const message = ref('')
const loading = ref(false)
const recommendation = ref<any | null>(null)
const error = ref('')

const dishItems = computed(() =>
  props.categories
    .flatMap((category) => category.items)
    .filter((item) => item.item_type !== 'drink')
    .map((item) => ({ label: item.translated_name || item.name, value: item.id }))
)

async function recommend() {
  error.value = ''
  loading.value = true
  try {
    const response = await $fetch<{ recommendation: any }>('/api/ai/wine', {
      method: 'POST',
      body: {
        menuId: props.menuId,
        starterItemId: starterItemId.value || null,
        mainItemId: mainItemId.value || null,
        message: message.value,
        language: props.language
      }
    })
    recommendation.value = response.recommendation
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Could not create a pairing.'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <section class="space-y-4">
    <div class="rounded-md border border-zinc-200 bg-white p-4">
      <h3 class="text-sm font-semibold text-zinc-950">Wine and drink pairing</h3>
      <p class="mt-1 text-sm text-zinc-500">Pick what you ordered and get a recommendation from this menu only.</p>
    </div>

    <div v-if="!premium" class="rounded-md border border-zinc-200 bg-white p-4 text-sm text-zinc-600">
      Pairing recommendations are available on premium menus.
    </div>

    <form v-else class="space-y-3" @submit.prevent="recommend">
      <USelect v-model="starterItemId" :items="dishItems" placeholder="Starter or dish" />
      <USelect v-model="mainItemId" :items="dishItems" placeholder="Main dish" />
      <UTextarea v-model="message" :rows="3" placeholder="Optional: tell us what you are craving" />
      <UButton type="submit" icon="i-lucide-wine" color="primary" :loading="loading" block>Recommend</UButton>
    </form>

    <article v-if="recommendation" class="overflow-hidden rounded-md border border-zinc-200 bg-white">
      <img
        v-if="recommendation.drink?.image_url"
        :src="recommendation.drink.image_url"
        :alt="recommendation.drink.name"
        class="aspect-[4/3] w-full object-cover"
      />
      <div class="p-4">
        <p class="text-sm text-zinc-500">{{ recommendation.title }}</p>
        <h3 class="mt-1 text-lg font-semibold text-zinc-950">{{ recommendation.drink.name }}</h3>
        <p class="mt-1 text-sm text-zinc-500">{{ formatPrice(recommendation.drink.price) }}</p>
        <p class="mt-3 text-sm leading-6 text-zinc-700">{{ recommendation.reason }}</p>
      </div>
    </article>
    <p v-if="error" class="text-sm text-red-600">{{ error }}</p>
  </section>
</template>

