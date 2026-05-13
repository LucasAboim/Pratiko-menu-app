<script setup lang="ts">
useSeoMeta({
  title: 'Pratiko',
  description: 'Digital menus with QR codes, AI recommendations, translations and restaurant dashboards.'
})
</script>

<template>
  <main class="min-h-dvh bg-white">
    <section class="mx-auto grid min-h-dvh max-w-7xl gap-10 px-5 py-6 md:grid-cols-[1fr_0.9fr] md:items-center md:px-8">
      <div class="max-w-2xl">
        <div class="mb-8 flex items-center gap-3 text-lg font-semibold text-zinc-950">
          <span class="grid size-10 place-items-center rounded-md bg-emerald-500 text-sm font-bold text-white">P</span>
          Pratiko
        </div>
        <h1 class="text-4xl font-semibold tracking-normal text-zinc-950 sm:text-6xl">
          Menus digitais para restaurantes modernos.
        </h1>
        <p class="mt-5 max-w-xl text-lg leading-8 text-zinc-600">
          Cria menus por QR code, gere pratos e bebidas, ativa traducoes e ajuda clientes com recomendacoes AI.
        </p>
        <div class="mt-8 flex flex-col gap-3 sm:flex-row">
          <UButton to="/register" size="xl" color="primary" icon="i-lucide-store">Criar restaurante</UButton>
          <UButton to="/login" size="xl" color="neutral" variant="outline" icon="i-lucide-log-in">Entrar</UButton>
        </div>
      </div>
      <div class="rounded-md border border-zinc-200 bg-zinc-50 p-4">
        <div class="mx-auto max-w-sm overflow-hidden rounded-md bg-white shadow-2xl shadow-zinc-200">
          <div class="bg-emerald-500 px-5 py-6 text-white">
            <p class="text-sm opacity-80">Subenshi Aveiro</p>
            <h2 class="mt-1 text-2xl font-semibold">Menu principal</h2>
          </div>
          <div class="space-y-3 p-4">
            <div v-for="item in ['Gyoza de legumes', 'Lasagna de cogumelos', 'Vinho verde da casa']" :key="item" class="rounded-md border border-zinc-100 p-3">
              <div class="flex items-center justify-between gap-3">
                <p class="font-medium text-zinc-950">{{ item }}</p>
                <UBadge color="neutral" variant="soft">AI</UBadge>
              </div>
              <p class="mt-1 text-sm text-zinc-500">Descricao curta, preco e recomendacoes no telemovel.</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  </main>
</template>

