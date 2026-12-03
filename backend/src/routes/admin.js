import { Router } from 'express'
import { getSupabaseAdmin } from '../config/supabase.js'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { seedDatabase } from '../scripts/seedData.js'

const router = Router()
router.use(requireAuth, requireRole('admin'))

router.post('/reset-demo', async (_req, res, next) => {
  try {
    const supabase = getSupabaseAdmin()
    const result = await seedDatabase(supabase, { preserveExistingAdmins: true })
    res.json({ data: result, error: null })
  } catch (err) {
    next(err)
  }
})

export default router
