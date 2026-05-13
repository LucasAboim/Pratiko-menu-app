<script setup lang="ts">
defineProps<{
  icon: string
  title: string
  description: string
}>()
</script>

<template>
  <div class="rounded-md border border-dashed border-zinc-300 bg-white px-6 py-10 text-center">
    <UIcon :name="icon" class="mx-auto mb-3 size-8 text-zinc-400" />
    <h3 class="text-sm font-semibold text-zinc-950">{{ title }}</h3>
    <p class="mx-auto mt-1 max-w-md text-sm text-zinc-500">{{ description }}</p>
    <div class="mt-5">
      <slot />
    </div>
  </div>
</template>

