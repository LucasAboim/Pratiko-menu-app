<script setup lang="ts">
import { SUPPORTED_LANGUAGES, type SupportedLanguage } from '~/types/domain'

const model = defineModel<SupportedLanguage>({ required: true })
</script>

<template>
  <label class="inline-flex items-center gap-2 rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm font-medium text-zinc-700">
    <UIcon name="i-lucide-languages" class="size-4 text-zinc-400" />
    <select v-model="model" class="bg-transparent outline-none">
      <option v-for="language in SUPPORTED_LANGUAGES" :key="language.value" :value="language.value">
        {{ language.label }}
      </option>
    </select>
  </label>
</template>

