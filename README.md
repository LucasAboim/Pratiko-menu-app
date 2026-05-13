# Pratiko

Pratiko is a Nuxt 3 SaaS platform for restaurant digital menus with QR codes, Supabase Auth/Postgres/Storage, Stripe subscriptions, Resend emails, and OpenAI-powered menu assistance.

## Stack

- Nuxt 3 + Nuxt UI
- Supabase Auth, Postgres RLS and Storage
- Stripe Checkout subscriptions
- OpenAI Responses API for assistant, translations and pairings
- Resend transactional emails
- Nitro server routes for protected APIs

## Setup

1. Fill `.env` / `.env.local` with the private keys that cannot be fetched through connectors.
2. Supabase project `Pratiko` has been created as project ref `jecqrolnhplcrjtybcwd`.
3. Supabase migrations have been applied:
   - `initial_pratiko_schema`
   - `harden_security_advisors`
   - `optimize_rls_policies`
4. Stripe product and Premium price have been created. `STRIPE_PREMIUM_PRICE_ID` is already set locally.
5. Configure the Stripe webhook endpoint at `/api/stripe/webhook`.
6. Run the app:

```bash
npm install
npm run dev
```

Private env vars still required before live server flows work:
- `SUPABASE_SERVICE_ROLE_KEY`
- `STRIPE_SECRET_KEY`
- `STRIPE_WEBHOOK_SECRET`
- production `NUXT_PUBLIC_SITE_URL`

## Plans

Free:
- 1 restaurant
- 1 menu
- 3 starters, 6 mains, 9 drinks, 4 desserts
- No AI or translations

Premium:
- Multiple restaurants
- 4 menus per restaurant
- Unlimited categories/items
- AI assistant, wine pairings, AI translations and custom themes

## Important Routes

- `/register` restaurant signup, status starts as `pending`
- `/dashboard` restaurant owner workspace
- `/admin` platform owner dashboard
- `/menu/:restaurantSlug/:menuSlug` mobile-first customer menu
