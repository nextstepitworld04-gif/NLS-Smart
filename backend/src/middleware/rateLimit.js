import { env } from '../config/env.js'

/**
 * Pluggable rate-limit store.
 * Uses Upstash Redis REST API when UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN
 * are configured (recommended for production / Vercel Serverless), and falls back to
 * an in-memory Map store only when those variables are unset (local development).
 */
export function createMemoryRateStore() {
  const hits = new Map()
  let lastPrune = Date.now()

  return {
    name: 'memory',
    async increment(key, windowMs) {
      const now = Date.now()
      if (now - lastPrune > windowMs && hits.size > 0) {
        for (const [k, entry] of hits.entries()) {
          if (entry.resetAt <= now) hits.delete(k)
        }
        lastPrune = now
      }
      let entry = hits.get(key)
      if (!entry || entry.resetAt <= now) {
        entry = { count: 0, resetAt: now + windowMs }
      }
      entry.count += 1
      hits.set(key, entry)
      return { count: entry.count, resetAt: entry.resetAt }
    }
  }
}

export function createUpstashRateStore({ url, token, fallbackStore }) {
  const endpoint = `${url}/pipeline`
  const headers = {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json'
  }

  return {
    name: 'upstash-redis',
    async increment(key, windowMs) {
      const now = Date.now()
      const res = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify([
          ['INCR', key],
          ['PTTL', key]
        ])
      })
      if (!res.ok) {
        throw new Error(`Upstash rate limit HTTP ${res.status}`)
      }
      const data = await res.json()
      const count = Number(data?.[0]?.result || 1)
      let ttlMs = Number(data?.[1]?.result ?? -1)
      if (ttlMs <= 0) {
        ttlMs = windowMs
        await fetch(endpoint, {
          method: 'POST',
          headers,
          body: JSON.stringify([['PEXPIRE', key, windowMs]])
        })
      }
      return { count, resetAt: now + ttlMs }
    },
    fallbackStore
  }
}

const memoryFallbackStore = createMemoryRateStore()
const useUpstash = Boolean(env.upstashRedisRestUrl && env.upstashRedisRestToken)
const defaultStore = useUpstash
  ? createUpstashRateStore({
      url: env.upstashRedisRestUrl,
      token: env.upstashRedisRestToken,
      fallbackStore: memoryFallbackStore
    })
  : memoryFallbackStore

if (!useUpstash && process.env.NODE_ENV === 'production') {
  console.warn('[RateLimit] UPSTASH_REDIS_REST_URL/TOKEN not set; using per-instance memory store.')
}

export function createRateLimiter({
  windowMs = 60_000,
  max = 120,
  message = 'Too many requests. Please try again later.',
  keyFn = null,
  prefix = 'rl',
  store = defaultStore
} = {}) {
  return async (req, res, next) => {
    try {
      const rawKey = keyFn ? keyFn(req) : (req.ip || req.socket?.remoteAddress || 'unknown')
      const key = `${prefix}:${rawKey}`
      let result
      try {
        result = await store.increment(key, windowMs)
      } catch (storeErr) {
        console.error('[RateLimit Store Error]', storeErr.message)
        if (store.fallbackStore) {
          result = await store.fallbackStore.increment(key, windowMs)
        } else {
          return next()
        }
      }

      const now = Date.now()
      const remaining = Math.max(0, max - result.count)
      const resetSec = Math.max(1, Math.ceil((result.resetAt - now) / 1000))
      res.setHeader('RateLimit-Limit', String(max))
      res.setHeader('RateLimit-Remaining', String(remaining))
      res.setHeader('RateLimit-Reset', String(resetSec))

      if (result.count > max) {
        res.setHeader('Retry-After', String(resetSec))
        return res.status(429).json({ data: null, error: message })
      }
      next()
    } catch (err) {
      next(err)
    }
  }
}

export const sensitiveLimiter = createRateLimiter({
  windowMs: 60_000,
  max: 30,
  prefix: 'rl:sensitive',
  keyFn: req => `user:${req.user?.id || req.ip}`,
  message: 'Too many sensitive record lookups. Please wait a minute.'
})
