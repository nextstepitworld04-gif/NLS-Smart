import { Router } from 'express'
import { getSupabaseAdmin } from '../config/supabase.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()
router.use(requireAuth)

router.get('/', async (req, res, next) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ data: [], error: 'Only Admin can view activity logs.' })
    }
    const supabase = getSupabaseAdmin()
    let query = supabase
      .from('activity_logs')
      .select('*')
      .order('timestamp', { ascending: false })
      .limit(250)

    if (req.query.user_id) query = query.eq('user_id', req.query.user_id)
    if (req.query.action) query = query.eq('action', req.query.action)

    const { data, error } = await query
    if (error) throw error
    res.json({ data: data || [], error: null })
  } catch (err) {
    next(err)
  }
})

export default router
