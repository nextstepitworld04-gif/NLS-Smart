import { Router } from 'express'
import { canAction, canDelete, PERMISSIONS } from '../config/roles.js'
import { getSupabaseAdmin } from '../config/supabase.js'
import { requireAuth } from '../middleware/auth.js'
import { sensitiveLimiter } from '../middleware/rateLimit.js'
import { logActivity } from '../services/activityService.js'
import { restoreDeletedRecord } from '../services/deletedService.js'
import { getScopedSkillData } from '../services/scopeService.js'
import { applyEnrollmentCalculations } from '../utils/calculations.js'
import { decryptSensitive, encryptSensitive, hashSensitive, stripEncryptedColumns } from '../utils/crypto.js'
import { cleanObject, generateId, pickFields } from '../utils/format.js'
import {
  digitsOnly,
  isMaskedAadhar,
  isMaskedPan,
  isSafeId,
  isValidAadhar,
  isValidPan,
  isValidPhone,
  maskAadhar,
  maskPan
} from '../utils/validators.js'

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

function maskEnrollment(row) {
  if (!row) return null
  const rawAadhar = decryptSensitive(row.aadhaar_enc, row.aadhar, row.id_key_version)
  const rawPan = decryptSensitive(row.pan_enc, row.pan, row.id_key_version)
  return stripEncryptedColumns({
    ...row,
    aadhar: maskAadhar(rawAadhar),
    pan: maskPan(rawPan)
  })
}

router.get('/', async (req, res, next) => {
  try {
    if (PERMISSIONS[req.user.role]?.hideSensitiveIds) {
      return res.status(403).json({ data: null, error: 'You do not have permission to view enrollment identity records.' })
    }
    const scoped = await getScopedSkillData(req.user)
    res.json({ data: scoped.enrollments, error: null })
  } catch (err) {
    next(err)
  }
})

async function findEnrollmentDuplicate(user, aadharRaw, excludeCandidateId) {
  const cleanAadhar = digitsOnly(aadharRaw)
  if (!cleanAadhar || isMaskedAadhar(aadharRaw)) return null
  const supabase = getSupabaseAdmin()
  const targetHash = hashSensitive(cleanAadhar, 'aadhaar')

  let query = supabase
    .from('enrollments')
    .select('id, candidate_id, enrollment_no')
    .is('deleted_at', null)
    .eq('aadhaar_hash', targetHash)
  if (excludeCandidateId && isSafeId(excludeCandidateId)) query = query.neq('candidate_id', excludeCandidateId)

  let { data: hits, error } = await query
  if (error) throw error

  // Fallback for legacy un-backfilled plaintext rows
  if (!hits || !hits.length) {
    let legacyQuery = supabase
      .from('enrollments')
      .select('id, candidate_id, enrollment_no')
      .is('deleted_at', null)
      .is('aadhaar_hash', null)
      .eq('aadhar', cleanAadhar)
    if (excludeCandidateId && isSafeId(excludeCandidateId)) legacyQuery = legacyQuery.neq('candidate_id', excludeCandidateId)
    const legacyRes = await legacyQuery
    if (legacyRes.error) throw legacyRes.error
    hits = legacyRes.data || []
  }

  if (!hits.length) return null

  const hit = hits[0]
  const { data: cand } = await supabase
    .from('candidates')
    .select('name, center_id')
    .eq('id', hit.candidate_id)
    .maybeSingle()

  if (user?.role === 'head' && user.center_id && cand?.center_id !== user.center_id) {
    return {
      otherCenter: true,
      message: 'A record with this identifier already exists in another center'
    }
  }
  return {
    id: hit.id,
    candidate_id: hit.candidate_id,
    candidate_name: cand?.name || hit.enrollment_no,
    sameCenter: true
  }
}

router.get('/duplicate', (req, res) => {
  res.status(410).json({ data: null, error: 'Gone. Use POST /api/enrollments/duplicate instead.' })
})

router.post('/duplicate', async (req, res, next) => {
  try {
    if (
      PERMISSIONS[req.user.role]?.hideSensitiveIds ||
      (!canAction(req.user.role, 'create', 'enrollment') && !canAction(req.user.role, 'edit', 'enrollment'))
    ) {
      return res.status(403).json({ data: null, error: 'Forbidden.' })
    }
    const data = await findEnrollmentDuplicate(req.user, req.body?.aadhar, req.body?.excludeCandidateId || null)
    res.json({ data, error: null })
  } catch (err) {
    next(err)
  }
})

router.get('/:id/sensitive', sensitiveLimiter, async (req, res, next) => {
  try {
    if (!['admin', 'head'].includes(req.user.role)) {
      return res.status(403).json({ data: null, error: 'You do not have permission to view sensitive fields.' })
    }
    if (!isSafeId(req.params.id)) {
      return res.status(400).json({ data: null, error: 'Invalid enrollment ID.' })
    }
    const supabase = getSupabaseAdmin()
    const { data: enr, error } = await supabase
      .from('enrollments')
      .select('id, candidate_id, aadhar, aadhaar_enc, pan, pan_enc, id_key_version')
      .or(`id.eq.${req.params.id},candidate_id.eq.${req.params.id}`)
      .is('deleted_at', null)
      .maybeSingle()
    if (error) throw error
    if (!enr) return res.status(404).json({ data: null, error: 'Enrollment not found.' })

    if (req.user.role === 'head') {
      const { data: cand } = await supabase
        .from('candidates')
        .select('center_id')
        .eq('id', enr.candidate_id)
        .maybeSingle()
      if (!cand || cand.center_id !== req.user.center_id) {
        return res.status(403).json({ data: null, error: 'Forbidden.' })
      }
    }

    await logActivity({
      user: req.user,
      action: 'view',
      record_type: 'enrollment',
      record_id: enr.id,
      details: 'Viewed sensitive fields'
    })

    res.json({
      data: {
        id: enr.id,
        candidate_id: enr.candidate_id,
        aadhar: decryptSensitive(enr.aadhaar_enc, enr.aadhar, enr.id_key_version),
        pan: decryptSensitive(enr.pan_enc, enr.pan, enr.id_key_version)
      },
      error: null
    })
  } catch (err) {
    next(err)
  }
})

router.get('/:id', async (req, res, next) => {
  try {
    if (PERMISSIONS[req.user.role]?.hideSensitiveIds) {
      return res.status(403).json({ data: null, error: 'You do not have permission to view enrollment identity records.' })
    }
    if (!isSafeId(req.params.id)) {
      return res.status(400).json({ data: null, error: 'Invalid enrollment ID.' })
    }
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
    const existingAadhar = decryptSensitive(existing.aadhaar_enc, existing.aadhar, existing.id_key_version)
    const existingPan = decryptSensitive(existing.pan_enc, existing.pan, existing.id_key_version)
    const nextPayload = { ...payload }
    const aadharUnchangedOrMasked = nextPayload.aadhar === undefined || isMaskedAadhar(nextPayload.aadhar)
    const panUnchangedOrMasked = nextPayload.pan === undefined || isMaskedPan(nextPayload.pan)
    if (aadharUnchangedOrMasked) delete nextPayload.aadhar
    if (panUnchangedOrMasked) delete nextPayload.pan

    const merged = {
      ...existing,
      aadhar: existingAadhar,
      pan: existingPan,
      ...nextPayload,
      id: existing.id,
      candidate_id: candidateId
    }
    const err = validateEnrollment(merged, candidate)
    if (err) return { error: err, status: 400 }

    const rec = applyEnrollmentCalculations(merged)
    const dbPatch = pickFields(rec, [...ENROLLMENT_FIELDS, 'age', 'age_category'])

    if (!aadharUnchangedOrMasked) {
      const aEnc = encryptSensitive(rec.aadhar, 'aadhaar')
      dbPatch.aadhar = null
      dbPatch.aadhaar_enc = aEnc.encrypted
      dbPatch.aadhaar_hash = aEnc.hash
      dbPatch.id_key_version = aEnc.keyVersion
    } else {
      delete dbPatch.aadhar
    }
    if (!panUnchangedOrMasked) {
      const pEnc = rec.pan ? encryptSensitive(rec.pan, 'pan') : { encrypted: null, hash: null, keyVersion: dbPatch.id_key_version }
      dbPatch.pan = null
      dbPatch.pan_enc = pEnc.encrypted
      dbPatch.pan_hash = pEnc.hash
      if (pEnc.keyVersion) dbPatch.id_key_version = pEnc.keyVersion
    } else {
      delete dbPatch.pan
    }

    const { data: updated, error: updErr } = await supabase
      .from('enrollments')
      .update(dbPatch)
      .eq('id', existing.id)
      .select('*')
      .single()
    if (updErr) throw updErr

    await logActivity({
      user,
      action: 'edit',
      record_type: 'enrollment',
      record_id: updated.id,
      fields: Object.keys(nextPayload),
      details: `Updated enrollment (${updated.enrollment_no})`
    })
    return { data: maskEnrollment(updated), status: 200 }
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
  const aEnc = encryptSensitive(rec.aadhar, 'aadhaar')
  const pEnc = rec.pan ? encryptSensitive(rec.pan, 'pan') : { encrypted: null, hash: null }
  const dbRecord = {
    ...rec,
    aadhar: null,
    pan: null,
    aadhaar_enc: aEnc.encrypted,
    aadhaar_hash: aEnc.hash,
    pan_enc: pEnc.encrypted,
    pan_hash: pEnc.hash,
    id_key_version: aEnc.keyVersion
  }

  const { data: inserted, error: insErr } = await supabase
    .from('enrollments')
    .insert(dbRecord)
    .select('*')
    .single()
  if (insErr) throw insErr

  await logActivity({
    user,
    action: 'create',
    record_type: 'enrollment',
    record_id: inserted.id,
    fields: Object.keys(payload),
    details: `Enrolled (${inserted.enrollment_no})`
  })
  return { data: maskEnrollment(inserted), status: 201 }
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
    if (!isSafeId(req.params.id)) {
      return res.status(400).json({ data: null, error: 'Invalid enrollment ID.' })
    }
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
    if (!isSafeId(req.params.id)) {
      return res.status(400).json({ data: null, error: 'Invalid enrollment ID.' })
    }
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
    res.json({ data: maskEnrollment(result.data), error: null })
  } catch (err) {
    next(err)
  }
})

export default router
