<script setup lang="ts">
defineProps<{ status: 'draft' | 'published' | string }>()
</script>

<template>
  <UBadge :color="status === 'published' ? 'success' : 'warning'" variant="soft">
    {{ status === 'published' ? 'Published' : 'Draft' }}
  </UBadge>
</template>

