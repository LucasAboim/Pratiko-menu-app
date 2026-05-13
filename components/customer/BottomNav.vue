<script setup lang="ts">
defineProps<{
  active: 'menu' | 'assistant' | 'popular'
}>()

const emit = defineEmits<{
  select: [value: 'menu' | 'assistant' | 'popular']
}>()

const items = [
  { value: 'menu', label: 'Menu', icon: 'i-lucide-utensils' },
  { value: 'assistant', label: 'AI', icon: 'i-lucide-sparkles' },
  { value: 'popular', label: 'Popular', icon: 'i-lucide-heart' }
] as const
</script>

<template>
  <nav class="fixed inset-x-0 bottom-0 z-30 border-t border-zinc-200 bg-white/95 px-3 pt-2 backdrop-blur mobile-safe-bottom sm:left-1/2 sm:max-w-md sm:-translate-x-1/2 sm:rounded-t-md sm:border-x">
    <div class="grid grid-cols-3 gap-1">
      <button
        v-for="item in items"
        :key="item.value"
        class="flex h-12 flex-col items-center justify-center gap-0.5 rounded-md text-xs font-medium"
        :class="active === item.value ? 'bg-zinc-950 text-white' : 'text-zinc-500'"
        type="button"
        @click="emit('select', item.value)"
      >
        <UIcon :name="item.icon" class="size-4" />
        {{ item.label }}
      </button>
    </div>
  </nav>
</template>

