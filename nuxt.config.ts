export default defineNuxtConfig({
  compatibilityDate: '2026-05-13',
  devtools: { enabled: true },
  ssr: true,
  modules: ['@nuxt/ui', '@nuxtjs/supabase', '@vueuse/nuxt', '@nuxt/image'],
  css: ['~/assets/css/main.css'],
  app: {
    head: {
      titleTemplate: '%s · Pratiko',
      htmlAttrs: { lang: 'pt' },
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
        { name: 'theme-color', content: '#111827' },
        {
          name: 'description',
          content: 'Pratiko ajuda restaurantes a criar menus digitais com QR codes, AI, traducoes e recomendacoes.'
        }
      ],
      link: [{ rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' }]
    }
  },
  runtimeConfig: {
    supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
    stripeSecretKey: process.env.STRIPE_SECRET_KEY,
    stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET,
    stripePremiumPriceId: process.env.STRIPE_PREMIUM_PRICE_ID,
    openaiApiKey: process.env.OPENAI_API_KEY,
    resendApiKey: process.env.RESEND_API_KEY,
    resendFromEmail: process.env.RESEND_FROM_EMAIL || 'Pratiko <hello@pratiko.app>',
    public: {
      siteName: 'Pratiko',
      siteUrl: process.env.NUXT_PUBLIC_SITE_URL || 'http://localhost:3000',
      supabaseUrl: process.env.NUXT_PUBLIC_SUPABASE_URL,
      supabaseKey: process.env.NUXT_PUBLIC_SUPABASE_KEY || process.env.NUXT_PUBLIC_SUPABASE_ANON_KEY,
      stripePublishableKey: process.env.NUXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
    }
  },
  supabase: {
    url: process.env.NUXT_PUBLIC_SUPABASE_URL,
    key: process.env.NUXT_PUBLIC_SUPABASE_KEY || process.env.NUXT_PUBLIC_SUPABASE_ANON_KEY,
    redirect: false,
    types: '~/types/database.types.ts',
    cookieOptions: {
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production'
    }
  },
  image: {
    quality: 78,
    format: ['webp']
  },
  nitro: {
    experimental: {
      openAPI: true
    },
    routeRules: {
      '/menu/**': { swr: 120 },
      '/api/public/**': { swr: 60 },
      '/api/ai/**': { cors: false }
    }
  },
  typescript: {
    typeCheck: true,
    strict: true
  }
})
