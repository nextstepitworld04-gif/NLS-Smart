import { Router } from 'express'
import { getSupabaseAdmin } from '../config/supabase.js'

const router = Router()

router.get('/', async (_req, res) => {
  try {
    const supabase = getSupabaseAdmin()
    const { error } = await supabase.from('centers').select('id').limit(1)
    if (error) {
      return res.status(503).json({ status: 'error' })
    }
    return res.json({ status: 'ok' })
  } catch {
    return res.status(503).json({ status: 'error' })
  }
})

export default router
