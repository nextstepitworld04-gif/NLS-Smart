import 'dotenv/config'

const configuredOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map(s => s.trim())
  .filter(Boolean)

const vercelOrigins = [
  process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '',
  process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : ''
].filter(Boolean)

export const env = {
  port: Number(process.env.PORT || 4000),
  corsOrigin: [...new Set([...configuredOrigins, ...vercelOrigins])],
  supabaseUrl: process.env.SUPABASE_URL || '',
  supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
  bootstrapAdminEmail: (process.env.BOOTSTRAP_ADMIN_EMAIL || '').trim().toLowerCase(),
  encryptionKey: (process.env.ENCRYPTION_KEY || '').trim(),
  encryptionKeyVersion: Math.max(1, Number.parseInt(process.env.ENCRYPTION_KEY_VERSION || '1', 10) || 1),
  encryptionKeyPrevious: (process.env.ENCRYPTION_KEY_PREVIOUS || '').trim(),
  hashKey: (process.env.HASH_KEY || '').trim(),
  upstashRedisRestUrl: (process.env.UPSTASH_REDIS_REST_URL || '').trim().replace(/\/+$/, ''),
  upstashRedisRestToken: (process.env.UPSTASH_REDIS_REST_TOKEN || '').trim()
}

export function assertSupabaseEnv() {
  if (!env.supabaseUrl || !env.supabaseServiceRoleKey) {
    throw new Error(
      'Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY. Copy backend/.env.example to backend/.env and fill in your Supabase credentials.'
    )
  }
}
