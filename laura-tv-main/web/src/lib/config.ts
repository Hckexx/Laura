/** Everything environment-specific lives here. Set these in Vercel (or a local .env). */
const env = import.meta.env as Record<string, string | undefined>

export const API_BASE_URL = (env.VITE_API_BASE_URL || 'https://ibrax-server.onrender.com/api/v1').replace(/\/+$/, '')
export const SUPABASE_URL = (env.VITE_SUPABASE_URL || '').replace(/\/+$/, '')
export const SUPABASE_ANON_KEY = env.VITE_SUPABASE_ANON_KEY || ''
export const COWATCH_URL = (env.VITE_COWATCH_URL || 'https://laura-cowatch.onrender.com').replace(/\/+$/, '')
export const hasSupabase = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY)

export const APP_NAME = 'LauraTV'
export const APP_VERSION = '1.12.0'
export const APP_VERSION_CODE = 1
