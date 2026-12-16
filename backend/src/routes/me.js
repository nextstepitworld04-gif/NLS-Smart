import { Router } from 'express'
import { getSupabaseAdmin } from '../config/supabase.js'
import { requireAuth } from '../middleware/auth.js'
import { logActivity } from '../services/activityService.js'
import { sanitizeText } from '../utils/validators.js'

const router = Router()
router.use(requireAuth)

router.post('/accept-terms', async (req, res, next) => {
  try {
    const rawVersion = sanitizeText(req.body?.version || '')
    const termsVer = sanitizeText(req.body?.terms_version || '')
    const privacyVer = sanitizeText(req.body?.privacy_version || '')
    const acceptedVersion =
      rawVersion || (termsVer && privacyVer ? `terms:${termsVer}|privacy:${privacyVer}` : '')

    if (!acceptedVersion || acceptedVersion.length > 80) {
      return res.status(400).json({ data: null, error: 'Valid terms and privacy version is required.' })
    }

    const supabase = getSupabaseAdmin()
    const acceptedAt = new Date().toISOString()
    const { data: updated, error } = await supabase
      .from('users')
      .update({
        accepted_terms_version: acceptedVersion,
        accepted_terms_at: acceptedAt
      })
      .eq('id', req.user.id)
      .select('*')
      .single()

    if (error) throw error

    await logActivity({
      user: req.user,
      action: 'edit',
      record_type: 'user',
      record_id: req.user.id,
      fields: ['accepted_terms_version', 'accepted_terms_at'],
      details: `Accepted terms and privacy policy (${acceptedVersion})`
    })

    res.json({ data: { user: updated }, error: null })
  } catch (err) {
    next(err)
  }
})

export default router
