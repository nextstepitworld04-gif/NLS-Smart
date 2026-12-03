import { createClient } from '@supabase/supabase-js'
import { assertSupabaseEnv, env } from './env.js'

let cachedAdminClient = null

export function getSupabaseAdmin() {
  if (!cachedAdminClient) {
    assertSupabaseEnv()
    cachedAdminClient = createClient(env.supabaseUrl, env.supabaseServiceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    })
  }
  return cachedAdminClient
}
