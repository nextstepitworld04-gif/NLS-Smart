import { Router } from 'express'
import { canAction, canDelete, PERMISSIONS } from '../config/roles.js'
import { getSupabaseAdmin } from '../config/supabase.js'
import { requireAuth } from '../middleware/auth.js'
import { logActivity } from '../services/activityService.js'
import { restoreDeletedRecord } from '../services/deletedService.js'
import { getScopedSkillData } from '../services/scopeService.js'
import { applyEnrollmentCalculations } from '../utils/calculations.js'
import { cleanObject, generateId, pickFields } from '../utils/format.js'
import { isValidAadhar, isValidPan, isValidPhone } from '../utils/validators.js'

const router = Router()
router.use(requireAuth)

const ENROLLMENT_FIELDS = [
  'candidate_id', 'enrollment_no', 'funder_id', 'gender', 'address',
  'location', 'phone', 'whatsapp', 'email', 'aadhar', 'pan',
  'qualification', 'specialization', 'dob', 'annual_income', 'guardian_occupation'
]

function validateEnrollment(payload, candidate) {
  if (!candidate) return 'Candidate record not found.'
  if (candidate.interested_join !== 'Yes') {
    return 'Enrollment is only allowed for candidates marked "Interested to Join = Yes".'
  }
  if (!String(payload.address || '').trim()) return 'Address is required.'
  if (!payload.dob) return 'Date of Birth is required.'
  if (!isValidAadhar(payload.aadhar)) return 'Aadhar No. must be exactly 12 digits.'
  if (payload.pan && !isValidPan(payload.pan)) return 'PAN No. must match format ABCDE1234F.'
  if (payload.phone && !isValidPhone(payload.phone)) return 'Contact No. must be a 10-digit number.'
  if (payload.whatsapp && !isValidPhone(payload.whatsapp)) return 'WhatsApp No. must be a 10-digit number.'
  return null
}

router.get('/', async (req, res, next) => {
  try {
    const scoped = await getScopedSkillData(req.user)
    res.json({ data: scoped.enrollments, error: null })
  } catch (err) {
    next(err)
  }
})

router.get('/duplicate', async (req, res, next) => {
  try {
    if (PERMISSIONS[req.user.role]?.hideSensitiveIds) {
      return res.status(403).json({ data: null, error: 'Forbidden.' })
    }
    const aadhar = String(req.query.aadhar || '').trim()
    const excludeCandidateId = req.query.excludeCandidateId || null
    if (!aadhar) return res.json({ data: null, error: null })

    const supabase = getSupabaseAdmin()
    let query = supabase
      .from('enrollments')
      .select('*')
      .is('deleted_at', null)
      .eq('aadhar', aadhar)
    if (excludeCandidateId) query = query.neq('candidate_id', excludeCandidateId)

    const { data: hit, error } = await query.limit(1).maybeSingle()
    if (error) throw error
    if (!hit) return res.json({ data: null, error: null })

    const { data: cand } = await supabase
      .from('candidates')
      .select('name')
      .eq('id', hit.candidate_id)
      .maybeSingle()

    res.json({ data: { ...hit, candidate_name: cand?.name || hit.enrollment_no }, error: null })
  } catch (err) {
    next(err)
  }
})

router.get('/:id', async (req, res, next) => {
  try {
    const scoped = await getScopedSkillData(req.user)
    const found =
      scoped.enrollments.find(e => e.id === req.params.id || e.candidate_id === req.params.id) || null
    if (!found) return res.status(404).json({ data: null, error: 'Enrollment not found.' })
    res.json({ data: found, error: null })
  } catch (err) {
    next(err)
  }
})

async function upsertEnrollment({ candidateId, payload, user }) {
  const supabase = getSupabaseAdmin()
  const scoped = await getScopedSkillData(user)
  const candidate = scoped.candidates.find(c => c.id === candidateId)

  const { data: existing, error: exErr } = await supabase
    .from('enrollments')
    .select('*')
    .eq('candidate_id', candidateId)
    .is('deleted_at', null)
    .maybeSingle()
  if (exErr) throw exErr

  if (existing) {
    if (!canAction(user.role, 'edit', 'enrollment')) {
      return { error: 'You do not have permission to edit enrollments.', status: 403 }
    }
    const merged = { ...existing, ...payload, id: existing.id, candidate_id: candidateId }
    const err = validateEnrollment(merged, candidate)
    if (err) return { error: err, status: 400 }

    const rec = applyEnrollmentCalculations(merged)
    const { data: updated, error: updErr } = await supabase
      .from('enrollments')
      .update(pickFields(rec, [...ENROLLMENT_FIELDS, 'age', 'age_category']))
      .eq('id', existing.id)
      .select('*')
      .single()
    if (updErr) throw updErr

    await logActivity({
      user,
      action: 'edit',
      record_type: 'enrollment',
      record_id: updated.id,
      record_name: candidate.name,
      details: `Updated enrollment (${updated.enrollment_no})`
    })
    return { data: updated, status: 200 }
  }

  if (!canAction(user.role, 'create', 'enrollment')) {
    return { error: 'You do not have permission to create enrollments.', status: 403 }
  }
  const err = validateEnrollment(payload, candidate)
  if (err) return { error: err, status: 400 }

  const { count, error: cntErr } = await supabase
    .from('enrollments')
    .select('id', { count: 'exact', head: true })
  if (cntErr) throw cntErr

  const rec = applyEnrollmentCalculations(
    { id: generateId(), ...payload, candidate_id: candidateId, created_at: new Date().toISOString() },
    count || 0
  )
  const { data: inserted, error: insErr } = await supabase
    .from('enrollments')
    .insert(rec)
    .select('*')
    .single()
  if (insErr) throw insErr

  await logActivity({
    user,
    action: 'create',
    record_type: 'enrollment',
    record_id: inserted.id,
    record_name: candidate.name,
    details: `Enrolled (${inserted.enrollment_no})`
  })
  return { data: inserted, status: 201 }
}

router.post('/', async (req, res, next) => {
  try {
    const clean = cleanObject(pickFields(req.body, ENROLLMENT_FIELDS))
    if (!clean.candidate_id) {
      return res.status(400).json({ data: null, error: 'candidate_id is required.' })
    }
    const result = await upsertEnrollment({
      candidateId: clean.candidate_id,
      payload: clean,
      user: req.user
    })
    if (result.error) return res.status(result.status).json({ data: null, error: result.error })
    res.status(result.status).json({ data: result.data, error: null })
  } catch (err) {
    next(err)
  }
})

router.patch('/:id', async (req, res, next) => {
  try {
    if (!canAction(req.user.role, 'edit', 'enrollment')) {
      return res.status(403).json({ data: null, error: 'You do not have permission to edit enrollments.' })
    }
    const supabase = getSupabaseAdmin()
    const { data: existing, error: findErr } = await supabase
      .from('enrollments')
      .select('*')
      .or(`id.eq.${req.params.id},candidate_id.eq.${req.params.id}`)
      .is('deleted_at', null)
      .maybeSingle()
    if (findErr) throw findErr
    if (!existing) return res.status(404).json({ data: null, error: 'Enrollment not found.' })

    const clean = cleanObject(pickFields(req.body, ENROLLMENT_FIELDS))
    const result = await upsertEnrollment({
      candidateId: existing.candidate_id,
      payload: clean,
      user: req.user
    })
    if (result.error) return res.status(result.status).json({ data: null, error: result.error })
    res.json({ data: result.data, error: null })
  } catch (err) {
    next(err)
  }
})

router.delete('/:id', async (req, res, next) => {
  try {
    const supabase = getSupabaseAdmin()
    const { data: enr, error: findErr } = await supabase
      .from('enrollments')
      .select('*')
      .or(`id.eq.${req.params.id},candidate_id.eq.${req.params.id}`)
      .is('deleted_at', null)
      .maybeSingle()
    if (findErr) throw findErr
    if (!enr) return res.status(404).json({ data: null, error: 'Enrollment not found.' })

    const { data: cand } = await supabase
      .from('candidates')
      .select('id, name, center_id')
      .eq('id', enr.candidate_id)
      .maybeSingle()

    if (!canDelete(req.user.role, 'enrollment', { ...enr, center_id: cand?.center_id }, req.user)) {
      return res.status(403).json({ data: null, error: 'You do not have permission to delete this enrollment.' })
    }

    const { error: delErr } = await supabase
      .from('enrollments')
      .update({ deleted_at: new Date().toISOString(), deleted_by: req.user.full_name || 'Admin User' })
      .eq('id', enr.id)
    if (delErr) throw delErr

    await logActivity({
      user: req.user,
      action: 'delete',
      record_type: 'enrollment',
      record_id: enr.id,
      record_name: cand?.name || enr.enrollment_no,
      details: 'Deleted enrollment record'
    })

    res.json({ data: { id: enr.id, name: cand?.name || enr.enrollment_no }, error: null })
  } catch (err) {
    next(err)
  }
})

router.post('/:id/restore', async (req, res, next) => {
  try {
    const result = await restoreDeletedRecord('enrollment', req.params.id, req.user)
    if (result.error) return res.status(result.status || 400).json({ data: null, error: result.error })
    res.json({ data: result.data, error: null })
  } catch (err) {
    next(err)
  }
})

export default router
