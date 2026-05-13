<script setup lang="ts">
definePageMeta({ middleware: 'auth', layout: 'dashboard' })

const route = useRoute()
const config = useRuntimeConfig()
const restaurantId = route.params.restaurantId as string
const menuId = route.params.menuId as string
const { request } = usePratikoApi()

const { data, refresh } = await useAsyncData(`menu-editor-${menuId}`, () => request<any>(`/api/menus/${menuId}`), {
  default: () => ({ menu: null, categories: [] })
})

useSeoMeta({ title: 'Menu editor' })

const menuForm = reactive({
  title: '',
  accent: '#10b981',
  background: '#fff7ed',
  text: '#18181b'
})

watchEffect(() => {
  if (data.value.menu) {
    menuForm.title = data.value.menu.title
    menuForm.accent = data.value.menu.theme?.accent || '#10b981'
    menuForm.background = data.value.menu.theme?.background || '#fff7ed'
    menuForm.text = data.value.menu.theme?.text || '#18181b'
  }
})

const categoryName = ref('')
const savingMenu = ref(false)
const publishing = ref(false)
const creatingCategory = ref(false)
const creatingItem = ref(false)
const translationLanguage = ref('en')

const itemForm = reactive({
  categoryId: '',
  name: '',
  description: '',
  aiInfo: '',
  price: 0,
  itemType: 'other',
  allergens: '',
  spicyLevel: 0,
  imageUrl: ''
})

const categoryOptions = computed(() =>
  (data.value.categories ?? []).map((category: any) => ({ label: category.name, value: category.id }))
)

watch(categoryOptions, (items) => {
  if (!itemForm.categoryId && items[0]) itemForm.categoryId = items[0].value
}, { immediate: true })

const menuUrl = computed(() => {
  const restaurantSlug = data.value.menu?.restaurants?.slug
  const menuSlug = data.value.menu?.slug
  return restaurantSlug && menuSlug ? `${config.public.siteUrl}/menu/${restaurantSlug}/${menuSlug}` : ''
})

async function saveMenu() {
  savingMenu.value = true
  try {
    await request(`/api/menus/${menuId}`, {
      method: 'PATCH',
      body: {
        title: menuForm.title,
        theme: {
          accent: menuForm.accent,
          background: menuForm.background,
          text: menuForm.text,
          radius: '8'
        }
      }
    })
    await refresh()
  } finally {
    savingMenu.value = false
  }
}

async function publishMenu() {
  publishing.value = true
  try {
    await request(`/api/menus/${menuId}/publish`, { method: 'POST' })
    await refresh()
  } finally {
    publishing.value = false
  }
}

async function createCategory() {
  if (!categoryName.value.trim()) return
  creatingCategory.value = true
  try {
    await request('/api/categories', {
      method: 'POST',
      body: {
        menuId,
        name: categoryName.value,
        sortOrder: data.value.categories.length
      }
    })
    categoryName.value = ''
    await refresh()
  } finally {
    creatingCategory.value = false
  }
}

async function createItem() {
  creatingItem.value = true
  try {
    await request('/api/items', {
      method: 'POST',
      body: {
        menuId,
        categoryId: itemForm.categoryId,
        name: itemForm.name,
        description: itemForm.description || null,
        aiInfo: itemForm.aiInfo || null,
        price: Number(itemForm.price),
        allergens: itemForm.allergens.split(',').map((item) => item.trim()).filter(Boolean),
        spicyLevel: Number(itemForm.spicyLevel) || 0,
        itemType: itemForm.itemType,
        imageUrl: itemForm.imageUrl || null,
        sortOrder: 0,
        isAvailable: true
      }
    })
    Object.assign(itemForm, {
      name: '',
      description: '',
      aiInfo: '',
      price: 0,
      allergens: '',
      spicyLevel: 0,
      imageUrl: ''
    })
    await refresh()
  } finally {
    creatingItem.value = false
  }
}

async function uploadImage(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return

  const formData = new FormData()
  formData.append('restaurantId', restaurantId)
  formData.append('image', file)
  const uploaded = await request<{ url: string }>('/api/uploads/menu-image', {
    method: 'POST',
    body: formData
  })
  itemForm.imageUrl = uploaded.url
}

async function generateTranslations() {
  const items = (data.value.categories ?? []).flatMap((category: any) => category.menu_items ?? [])
  await Promise.all(
    items.map((item: any) =>
      request('/api/ai/translate', {
        method: 'POST',
        body: { itemId: item.id, language: translationLanguage.value }
      })
    )
  )
  await refresh()
}
</script>

<template>
  <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
    <div class="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 class="text-2xl font-semibold text-zinc-950">{{ data.menu?.title || 'Menu editor' }}</h1>
        <p class="mt-1 text-sm text-zinc-500">Edit dishes, AI context, translations, theme and QR code.</p>
      </div>
      <div class="flex flex-wrap gap-2">
        <UButton :to="`/dashboard/restaurants/${restaurantId}`" icon="i-lucide-arrow-left" color="neutral" variant="outline">Back</UButton>
        <UButton color="primary" icon="i-lucide-radio" :loading="publishing" @click="publishMenu">Publish</UButton>
      </div>
    </div>

    <div class="grid gap-6 xl:grid-cols-[1fr_24rem]">
      <section class="space-y-6">
        <UCard :ui="{ root: 'rounded-md', body: 'p-5' }">
          <div class="grid gap-4 md:grid-cols-2">
            <UFormField label="Menu title">
              <UInput v-model="menuForm.title" />
            </UFormField>
            <UFormField label="Accent color">
              <div class="flex gap-2">
                <input v-model="menuForm.accent" type="color" class="h-10 w-14 rounded-md border border-zinc-200 bg-white" />
                <UInput v-model="menuForm.accent" />
              </div>
            </UFormField>
            <UFormField label="Background">
              <UInput v-model="menuForm.background" />
            </UFormField>
            <UFormField label="Text">
              <UInput v-model="menuForm.text" />
            </UFormField>
          </div>
          <div class="mt-4 flex justify-end">
            <UButton color="primary" icon="i-lucide-save" :loading="savingMenu" @click="saveMenu">Save theme</UButton>
          </div>
        </UCard>

        <UCard :ui="{ root: 'rounded-md', body: 'p-5' }">
          <h2 class="font-semibold text-zinc-950">Categories and items</h2>
          <div class="mt-5 space-y-5">
            <section v-for="category in data.categories" :key="category.id" class="rounded-md border border-zinc-200 bg-white p-4">
              <div class="mb-3 flex items-center justify-between gap-3">
                <h3 class="font-medium text-zinc-950">{{ category.name }}</h3>
                <UBadge color="neutral" variant="soft">{{ category.menu_items?.length ?? 0 }}</UBadge>
              </div>
              <div class="space-y-3">
                <div v-for="item in category.menu_items" :key="item.id" class="flex flex-col gap-3 rounded-md bg-zinc-50 p-3 sm:flex-row sm:items-center sm:justify-between">
                  <div class="min-w-0">
                    <p class="font-medium text-zinc-950">{{ item.name }}</p>
                    <p class="line-clamp-1 text-sm text-zinc-500">{{ item.description }}</p>
                  </div>
                  <div class="flex items-center gap-2">
                    <UBadge color="neutral" variant="soft">€{{ Number(item.price).toFixed(2) }}</UBadge>
                    <UBadge color="primary" variant="soft">{{ item.item_type }}</UBadge>
                  </div>
                </div>
              </div>
            </section>
          </div>
        </UCard>
      </section>

      <aside class="space-y-5">
        <DashboardQRCodeCard :qr-code-url="data.menu?.qr_code_url" :menu-url="menuUrl" />

        <UCard :ui="{ root: 'rounded-md', body: 'p-5' }">
          <h2 class="font-semibold text-zinc-950">New category</h2>
          <form class="mt-4 space-y-3" @submit.prevent="createCategory">
            <UInput v-model="categoryName" placeholder="Brunch specials" />
            <UButton type="submit" color="neutral" icon="i-lucide-plus" :loading="creatingCategory" block>Add category</UButton>
          </form>
        </UCard>

        <UCard :ui="{ root: 'rounded-md', body: 'p-5' }">
          <h2 class="font-semibold text-zinc-950">New item</h2>
          <form class="mt-4 space-y-3" @submit.prevent="createItem">
            <USelect v-model="itemForm.categoryId" :items="categoryOptions" placeholder="Category" />
            <UInput v-model="itemForm.name" placeholder="Dish name" required />
            <UTextarea v-model="itemForm.description" :rows="3" placeholder="Customer description" />
            <UTextarea v-model="itemForm.aiInfo" :rows="3" placeholder="Hidden AI info: ingredients, preparation, flavor notes" />
            <div class="grid grid-cols-2 gap-3">
              <UInput v-model.number="itemForm.price" type="number" step="0.01" min="0" placeholder="Price" />
              <USelect
                v-model="itemForm.itemType"
                :items="[
                  { label: 'Starter', value: 'starter' },
                  { label: 'Main', value: 'main' },
                  { label: 'Drink', value: 'drink' },
                  { label: 'Dessert', value: 'dessert' },
                  { label: 'Other', value: 'other' }
                ]"
              />
            </div>
            <UInput v-model="itemForm.allergens" placeholder="Allergens separated by comma" />
            <UInput v-model.number="itemForm.spicyLevel" type="number" min="0" max="5" placeholder="Spicy level 0-5" />
            <input type="file" accept="image/png,image/jpeg,image/webp" class="block w-full text-sm text-zinc-600" @change="uploadImage" />
            <UButton type="submit" color="primary" icon="i-lucide-plus" :loading="creatingItem" block>Add item</UButton>
          </form>
        </UCard>

        <UCard :ui="{ root: 'rounded-md', body: 'p-5' }">
          <h2 class="font-semibold text-zinc-950">AI translations</h2>
          <div class="mt-4 flex gap-2">
            <USelect
              v-model="translationLanguage"
              :items="[
                { label: 'English', value: 'en' },
                { label: 'Spanish', value: 'es' },
                { label: 'French', value: 'fr' },
                { label: 'Portuguese', value: 'pt' }
              ]"
              class="flex-1"
            />
            <UButton icon="i-lucide-languages" color="neutral" variant="outline" @click="generateTranslations">Generate</UButton>
          </div>
        </UCard>
      </aside>
    </div>
  </div>
</template>

