<script setup lang="ts">
import type { PublicMenuItem } from '~/types/domain'

const props = defineProps<{
  item: PublicMenuItem
}>()

const emit = defineEmits<{
  view: [id: string]
}>()

const { formatPrice } = useMoney()
const { like, hasLiked } = useLikeItem()
const likes = ref(props.item.likes_count)

const displayName = computed(() => props.item.translated_name || props.item.name)
const displayDescription = computed(() => props.item.translated_description || props.item.description)

async function onLike() {
  const next = await like(props.item.id)
  if (typeof next === 'number') {
    likes.value = next
  }
}
</script>

<template>
  <article class="menu-card-shadow overflow-hidden rounded-md border border-zinc-100 bg-white" @mouseenter="emit('view', item.id)">
    <div v-if="item.image_url" class="aspect-[4/3] w-full overflow-hidden bg-zinc-100">
      <img :src="item.image_url" :alt="displayName" class="h-full w-full object-cover" loading="lazy" />
    </div>
    <div class="p-4">
      <div class="flex items-start justify-between gap-3">
        <div class="min-w-0">
          <h3 class="text-base font-semibold leading-tight text-zinc-950">{{ displayName }}</h3>
          <p v-if="displayDescription" class="mt-1 line-clamp-3 text-sm leading-6 text-zinc-600">{{ displayDescription }}</p>
        </div>
        <p class="shrink-0 rounded-md bg-zinc-100 px-2 py-1 text-sm font-semibold text-zinc-950">
          {{ formatPrice(item.price) }}
        </p>
      </div>
      <div class="mt-4 flex items-center justify-between gap-3">
        <div class="flex min-w-0 flex-wrap gap-1">
          <UBadge v-if="item.spicy_level" color="error" variant="soft">Spicy {{ item.spicy_level }}/5</UBadge>
          <UBadge v-for="allergen in item.allergens" :key="allergen" color="neutral" variant="soft">{{ allergen }}</UBadge>
        </div>
        <UButton
          :icon="hasLiked(item.id) ? 'i-lucide-heart' : 'i-lucide-heart-plus'"
          :color="hasLiked(item.id) ? 'error' : 'neutral'"
          variant="ghost"
          size="sm"
          :aria-label="`Like ${displayName}`"
          @click="onLike"
        >
          {{ likes }}
        </UButton>
      </div>
    </div>
  </article>
</template>

