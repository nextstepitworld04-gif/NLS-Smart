import { Router } from 'express'
import { canAction, canDelete, PERMISSIONS } from '../config/roles.js'
import { getSupabaseAdmin } from '../config/supabase.js'
import { requireAuth } from '../middleware/auth.js'
import { logActivity } from '../services/activityService.js'
import { restoreDeletedRecord } from '../services/deletedService.js'
import { getScopedSkillData } from '../services/scopeService.js'
import { applyTrainingCalculations } from '../utils/calculations.js'
import { cleanObject, generateId, pickFields } from '../utils/format.js'
import { isSafeId, isValidMark } from '../utils/validators.js'

const router = Router()
router.use(requireAuth)

const TRAINING_FIELDS = [
  'candidate_id', 'batch_id', 'status', 'drop_reason',
  'pre_marks', 'mid_marks', 'post_marks', 'certificate'
]

function filterFieldsByRole(payload, role) {
  const perms = PERMISSIONS[role] || {}
  const allowed = []
  if (perms.canManageBatches || perms.canTransferBatch) allowed.push('batch_id')
  if (perms.canManageBatches) allowed.push('certificate')
  if (perms.canEditMarks) allowed.push('pre_marks', 'mid_marks', 'post_marks')
  allowed.push('status', 'drop_reason', 'candidate_id')
  return pickFields(payload, allowed)
}

function validateTraining(payload, candidate, enrollment, batch) {
  if (!candidate) return 'Candidate not found in your scope.'
  if (!enrollment) return 'Training and batch assignment is only allowed for enrolled candidates.'
  if (payload.batch_id) {
    if (!batch || batch.deleted_at) return 'Selected batch was not found.'
    if (batch.center_id !== candidate.center_id) {
      return 'Batch must belong to the same center as the candidate.'
    }
  }
  if (payload.status === 'Dropped' && !String(payload.drop_reason || '').trim()) {
    return 'Please enter a reason when setting status to Dropped.'
  }
  if (!isValidMark(payload.pre_marks) || !isValidMark(payload.mid_marks) || !isValidMark(payload.post_marks)) {
    return 'Marks must be between 0 and 150.'
  }
  return null
}

router.get('/', async (req, res, next) => {
  try {
    const scoped = await getScopedSkillData(req.user)
    res.json({ data: scoped.trainings, error: null })
  } catch (err) {
    next(err)
  }
})

router.get('/:id', async (req, res, next) => {
  try {
    const scoped = await getScopedSkillData(req.user)
    const found =
      scoped.trainings.find(t => t.id === req.params.id || t.candidate_id === req.params.id) || null
    if (!found) return res.status(404).json({ data: null, error: 'Training record not found.' })
    res.json({ data: found, error: null })
  } catch (err) {
    next(err)
  }
})

async function upsertTraining({ candidateId, payload, user }) {
  const supabase = getSupabaseAdmin()
  const scoped = await getScopedSkillData(user)
  const candidate = scoped.candidates.find(c => c.id === candidateId)

  const { data: enrollment, error: enrErr } = await supabase
    .from('enrollments')
    .select('*')
    .eq('candidate_id', candidateId)
    .is('deleted_at', null)
    .maybeSingle()
  if (enrErr) throw enrErr

  const { data: existing, error: exErr } = await supabase
    .from('trainings')
    .select('*')
    .eq('candidate_id', candidateId)
    .is('deleted_at', null)
    .maybeSingle()
  if (exErr) throw exErr

  const filtered = filterFieldsByRole(payload, user.role)

  if (existing) {
    if (!canAction(user.role, 'edit', 'training')) {
      return { error: 'You do not have permission to edit training records.', status: 403 }
    }
    const merged = { ...existing, ...filtered, id: existing.id, candidate_id: existing.candidate_id }
    let batch = null
    if (merged.batch_id) {
      const { data: b, error: bErr } = await supabase
        .from('batches')
        .select('*')
        .eq('id', merged.batch_id)
        .is('deleted_at', null)
        .maybeSingle()
      if (bErr) throw bErr
      batch = b
    }
    const err = validateTraining(merged, candidate, enrollment, batch)
    if (err) return { error: err, status: 400 }

    const rec = applyTrainingCalculations(merged)
    const updateData = pickFields(rec, [
      ...TRAINING_FIELDS,
      'total_marks',
      'percentage',
      'grade'
    ])
    const { data: updated, error: updErr } = await supabase
      .from('trainings')
      .update(updateData)
      .eq('id', existing.id)
      .select('*')
      .single()
    if (updErr) throw updErr

    const transferred = filtered.batch_id && existing.batch_id && filtered.batch_id !== existing.batch_id
    await logActivity({
      user,
      action: 'edit',
      record_type: 'training',
      record_id: updated.id,
      fields: Object.keys(filtered),
      details: transferred
        ? `Transferred batch & updated training (${updated.status})`
        : `Updated training (${updated.status})`
    })
    return { data: updated, status: 200 }
  }

  if (!canAction(user.role, 'create', 'training')) {
    return { error: 'You do not have permission to assign training.', status: 403 }
  }
  let batch = null
  if (filtered.batch_id) {
    const { data: b, error: bErr } = await supabase
      .from('batches')
      .select('*')
      .eq('id', filtered.batch_id)
      .is('deleted_at', null)
      .maybeSingle()
    if (bErr) throw bErr
    batch = b
  }
  const err = validateTraining(filtered, candidate, enrollment, batch)
  if (err) return { error: err, status: 400 }

  const rec = applyTrainingCalculations({
    id: generateId(),
    status: 'Ongoing',
    certificate: 'No',
    ...filtered,
    candidate_id: candidateId,
    created_at: new Date().toISOString()
  })
  const { data: inserted, error: insErr } = await supabase
    .from('trainings')
    .insert(rec)
    .select('*')
    .single()
  if (insErr) throw insErr

  await logActivity({
    user,
    action: 'create',
    record_type: 'training',
    record_id: inserted.id,
    fields: Object.keys(filtered),
    details: `Assigned training (${inserted.status})`
  })
  return { data: inserted, status: 201 }
}

router.post('/', async (req, res, next) => {
  try {
    const clean = cleanObject(pickFields(req.body, TRAINING_FIELDS))
    if (!clean.candidate_id) {
      return res.status(400).json({ data: null, error: 'candidate_id is required.' })
    }
    const result = await upsertTraining({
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
      return res.status(400).json({ data: null, error: 'Invalid training ID.' })
    }
    const supabase = getSupabaseAdmin()
    const { data: existing, error: findErr } = await supabase
      .from('trainings')
      .select('*')
      .or(`id.eq.${req.params.id},candidate_id.eq.${req.params.id}`)
      .is('deleted_at', null)
      .maybeSingle()
    if (findErr) throw findErr
    if (!existing) return res.status(404).json({ data: null, error: 'Training record not found.' })

    const clean = cleanObject(pickFields(req.body, TRAINING_FIELDS))
    const result = await upsertTraining({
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
      return res.status(400).json({ data: null, error: 'Invalid training ID.' })
    }
    const supabase = getSupabaseAdmin()
    const { data: tr, error: findErr } = await supabase
      .from('trainings')
      .select('*')
      .or(`id.eq.${req.params.id},candidate_id.eq.${req.params.id}`)
      .is('deleted_at', null)
      .maybeSingle()
    if (findErr) throw findErr
    if (!tr) return res.status(404).json({ data: null, error: 'Training record not found.' })

    const { data: cand } = await supabase
      .from('candidates')
      .select('id, name, center_id')
      .eq('id', tr.candidate_id)
      .maybeSingle()

    if (!canDelete(req.user.role, 'training', { ...tr, center_id: cand?.center_id }, req.user)) {
      return res.status(403).json({ data: null, error: 'You do not have permission to delete this training record.' })
    }

    const { error: delErr } = await supabase
      .from('trainings')
      .update({ deleted_at: new Date().toISOString(), deleted_by: req.user.full_name || 'Admin User' })
      .eq('id', tr.id)
    if (delErr) throw delErr

    await logActivity({
      user: req.user,
      action: 'delete',
      record_type: 'training',
      record_id: tr.id,
      details: 'Deleted training record'
    })

    res.json({ data: { id: tr.id, name: cand?.name || tr.id }, error: null })
  } catch (err) {
    next(err)
  }
})

router.post('/:id/restore', async (req, res, next) => {
  try {
    const result = await restoreDeletedRecord('training', req.params.id, req.user)
    if (result.error) return res.status(result.status || 400).json({ data: null, error: result.error })
    res.json({ data: result.data, error: null })
  } catch (err) {
    next(err)
  }
})

export default router
