<script setup lang="ts">
defineProps<{
  label: string
  value: string | number
  icon: string
  hint?: string
}>()
</script>

<template>
  <UCard :ui="{ root: 'rounded-md', body: 'p-4 sm:p-5' }">
    <div class="flex items-start justify-between gap-4">
      <div>
        <p class="text-sm text-zinc-500">{{ label }}</p>
        <p class="mt-2 text-2xl font-semibold tracking-normal text-zinc-950">{{ value }}</p>
        <p v-if="hint" class="mt-1 text-xs text-zinc-500">{{ hint }}</p>
      </div>
      <span class="grid size-10 place-items-center rounded-md bg-emerald-50 text-emerald-700">
        <UIcon :name="icon" class="size-5" />
      </span>
    </div>
  </UCard>
</template>

