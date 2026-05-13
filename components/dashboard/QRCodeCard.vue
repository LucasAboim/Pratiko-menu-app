<script setup lang="ts">
defineProps<{
  qrCodeUrl?: string | null
  menuUrl?: string
}>()
</script>

<template>
  <UCard :ui="{ root: 'rounded-md', body: 'p-4' }">
    <div class="flex flex-col gap-4 sm:flex-row sm:items-center">
      <div class="grid size-36 place-items-center rounded-md border border-zinc-200 bg-white">
        <img v-if="qrCodeUrl" :src="qrCodeUrl" alt="Menu QR code" class="size-32" />
        <UIcon v-else name="i-lucide-qr-code" class="size-12 text-zinc-300" />
      </div>
      <div class="min-w-0 flex-1">
        <p class="text-sm font-medium text-zinc-950">QR code</p>
        <p class="mt-1 break-all text-sm text-zinc-500">{{ menuUrl || 'Publish the menu to generate its QR code.' }}</p>
        <div class="mt-4 flex flex-wrap gap-2">
          <UButton
            v-if="qrCodeUrl"
            :to="qrCodeUrl"
            target="_blank"
            icon="i-lucide-download"
            color="neutral"
            variant="subtle"
          >
            Open QR
          </UButton>
          <UButton v-if="menuUrl" :to="menuUrl" target="_blank" icon="i-lucide-external-link" color="neutral" variant="ghost">
            Open menu
          </UButton>
        </div>
      </div>
    </div>
  </UCard>
</template>

