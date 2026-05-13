export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: { id: string; role: 'admin' | 'restaurant'; full_name: string | null; created_at: string }
        Insert: { id: string; role?: 'admin' | 'restaurant'; full_name?: string | null; created_at?: string }
        Update: { role?: 'admin' | 'restaurant'; full_name?: string | null }
      }
      restaurant_accounts: {
        Row: {
          id: string
          owner_profile_id: string
          status: 'pending' | 'approved' | 'rejected' | 'suspended'
          owner_name: string
          phone: string
          base_language: 'pt' | 'en'
          created_at: string
          reviewed_at: string | null
        }
        Insert: Partial<Database['public']['Tables']['restaurant_accounts']['Row']> & {
          owner_profile_id: string
          owner_name: string
          phone: string
        }
        Update: Partial<Database['public']['Tables']['restaurant_accounts']['Row']>
      }
      restaurants: {
        Row: {
          id: string
          account_id: string
          name: string
          slug: string
          phone: string | null
          email: string | null
          cuisine_type: string
          location: string
          is_premium: boolean
          created_at: string
        }
        Insert: Partial<Database['public']['Tables']['restaurants']['Row']> & {
          account_id: string
          name: string
          slug: string
          cuisine_type: string
          location: string
        }
        Update: Partial<Database['public']['Tables']['restaurants']['Row']>
      }
      menus: {
        Row: {
          id: string
          restaurant_id: string
          title: string
          slug: string
          language_base: 'pt' | 'en'
          theme: Json
          status: 'draft' | 'published'
          qr_code_url: string | null
          created_at: string
          published_at: string | null
        }
        Insert: Partial<Database['public']['Tables']['menus']['Row']> & {
          restaurant_id: string
          title: string
          slug: string
        }
        Update: Partial<Database['public']['Tables']['menus']['Row']>
      }
      categories: {
        Row: { id: string; menu_id: string; name: string; slug: string; sort_order: number; created_at: string }
        Insert: Partial<Database['public']['Tables']['categories']['Row']> & { menu_id: string; name: string; slug: string }
        Update: Partial<Database['public']['Tables']['categories']['Row']>
      }
      menu_items: {
        Row: {
          id: string
          menu_id: string
          category_id: string
          name: string
          description: string | null
          ai_info: string | null
          image_url: string | null
          price: number
          allergens: string[]
          spicy_level: number | null
          item_type: string
          sort_order: number
          likes_count: number
          is_available: boolean
          created_at: string
        }
        Insert: Partial<Database['public']['Tables']['menu_items']['Row']> & {
          menu_id: string
          category_id: string
          name: string
          price: number
        }
        Update: Partial<Database['public']['Tables']['menu_items']['Row']>
      }
      menu_item_translations: {
        Row: {
          id: string
          item_id: string
          language: 'pt' | 'en' | 'es' | 'fr'
          translated_name: string
          translated_description: string | null
          created_at: string
          updated_at: string
        }
        Insert: Partial<Database['public']['Tables']['menu_item_translations']['Row']> & {
          item_id: string
          language: 'pt' | 'en' | 'es' | 'fr'
          translated_name: string
        }
        Update: Partial<Database['public']['Tables']['menu_item_translations']['Row']>
      }
      likes: {
        Row: { id: string; menu_item_id: string; anon_id: string; created_at: string }
        Insert: { id?: string; menu_item_id: string; anon_id: string; created_at?: string }
        Update: never
      }
      subscriptions: {
        Row: {
          id: string
          restaurant_account_id: string
          stripe_customer_id: string | null
          stripe_subscription_id: string | null
          status: string
          current_period_end: string | null
          manual_premium_until: string | null
          created_at: string
          updated_at: string
        }
        Insert: Partial<Database['public']['Tables']['subscriptions']['Row']> & { restaurant_account_id: string }
        Update: Partial<Database['public']['Tables']['subscriptions']['Row']>
      }
      menu_scans: {
        Row: { id: string; menu_id: string; anon_id: string | null; user_agent: string | null; created_at: string }
        Insert: Partial<Database['public']['Tables']['menu_scans']['Row']> & { menu_id: string }
        Update: never
      }
      item_views: {
        Row: { id: string; menu_item_id: string; anon_id: string | null; created_at: string }
        Insert: Partial<Database['public']['Tables']['item_views']['Row']> & { menu_item_id: string }
        Update: never
      }
    }
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}

