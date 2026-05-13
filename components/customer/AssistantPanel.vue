<script setup lang="ts">
const props = defineProps<{
  menuId: string
  premium: boolean
  language: string
}>()

const question = ref('')
const answer = ref('')
const loading = ref(false)
const error = ref('')

async function ask() {
  if (!question.value.trim()) return
  error.value = ''
  loading.value = true
  try {
    const response = await $fetch<{ answer: string }>('/api/ai/chat', {
      method: 'POST',
      body: {
        menuId: props.menuId,
        message: question.value,
        language: props.language
      }
    })
    answer.value = response.answer
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'AI assistant is unavailable.'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <section class="space-y-4">
    <div class="rounded-md border border-emerald-100 bg-emerald-50 p-4">
      <div class="flex items-center gap-2 text-sm font-semibold text-emerald-950">
        <UIcon name="i-lucide-sparkles" class="size-4" />
        AI Assistant
      </div>
      <p class="mt-1 text-sm leading-6 text-emerald-900">
        Ask about flavors, ingredients, preparation, allergens or pairings.
      </p>
    </div>

    <div v-if="!premium" class="rounded-md border border-zinc-200 bg-white p-4 text-sm text-zinc-600">
      This restaurant has not enabled AI features yet.
    </div>

    <form v-else class="space-y-3" @submit.prevent="ask">
      <UTextarea v-model="question" :rows="4" placeholder="What should I order if I like fresh seafood?" />
      <UButton type="submit" icon="i-lucide-send" color="primary" :loading="loading" block>Ask assistant</UButton>
    </form>

    <div v-if="answer" class="rounded-md border border-zinc-200 bg-white p-4 text-sm leading-6 text-zinc-700">
      {{ answer }}
    </div>
    <p v-if="error" class="text-sm text-red-600">{{ error }}</p>
  </section>
</template>

