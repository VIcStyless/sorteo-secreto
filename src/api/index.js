import { createSupabaseApi } from './supabase.js'
import { createLocalApi } from './local.js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY

// Con Supabase configurado la app es multi-dispositivo; si no, modo demo local.
export const api = url && key ? createSupabaseApi(url, key) : createLocalApi()
export const isDemo = api.mode === 'demo'
