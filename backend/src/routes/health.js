import { Router } from 'express'
import { getSupabaseAdmin } from '../config/supabase.js'

const router = Router()

router.get('/', async (_req, res) => {
  try {
    const supabase = getSupabaseAdmin()
    const { error } = await supabase.from('centers').select('id').limit(1)
    if (error) {
      return res.status(503).json({ status: 'degraded', db: 'error', error: error.message })
    }
    return res.json({ status: 'ok', db: 'connected', timestamp: new Date().toISOString() })
  } catch (err) {
    return res.status(503).json({ status: 'degraded', db: 'unconfigured', error: err.message })
  }
})

export default router
