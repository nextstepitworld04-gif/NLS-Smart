import { Router } from 'express'
import { canAction, canDelete } from '../config/roles.js'
import { getSupabaseAdmin } from '../config/supabase.js'
import { requireAuth } from '../middleware/auth.js'
import { logActivity } from '../services/activityService.js'
import { restoreDeletedRecord } from '../services/deletedService.js'
import { getScopedSkillData } from '../services/scopeService.js'
import { applyPlacementCalculations } from '../utils/calculations.js'
import { cleanObject, generateId, pickFields } from '../utils/format.js'
import { safeUrl } from '../utils/importNormalizer.js'
import { isSafeId } from '../utils/validators.js'

const router = Router()
router.use(requireAuth)

const PLACEMENT_FIELDS = [
  'candidate_id', 'status', 'company', 'designation', 'joining_date', 'salary',
  'fu1_date', 'fu1_remarks', 'fu2_date', 'fu2_remarks', 'fu3_date', 'fu3_remarks',
  'evidence_proof', 'evidence_link'
]

function validatePlacement(payload, training) {
  if (!training || training.status !== 'Completed') {
    return 'Placement can only be recorded after Training Status is Completed.'
  }
  if (payload.salary != null && Number(payload.salary) < 0) {
    return 'Salary cannot be negative.'
  }
  if (payload.evidence_link) {
    const cleanUrl = safeUrl(payload.evidence_link)
    if (!cleanUrl) return 'Evidence Link must be a valid http:// or https:// URL.'
    payload.evidence_link = cleanUrl
  }
  return null
}

router.get('/', async (req, res, next) => {
  try {
    const scoped = await getScopedSkillData(req.user)
    res.json({ data: scoped.placements, error: null })
  } catch (err) {
    next(err)
  }
})

router.get('/:id', async (req, res, next) => {
  try {
    const scoped = await getScopedSkillData(req.user)
    const found =
      scoped.placements.find(p => p.id === req.params.id || p.candidate_id === req.params.id) || null
    if (!found) return res.status(404).json({ data: null, error: 'Placement record not found.' })
    res.json({ data: found, error: null })
  } catch (err) {
    next(err)
  }
})

async function upsertPlacement({ candidateId, payload, user }) {
  const supabase = getSupabaseAdmin()
  const scoped = await getScopedSkillData(user)
  const candidate = scoped.candidates.find(c => c.id === candidateId)
  const training = scoped.trainings.find(t => t.candidate_id === candidateId)

  const { data: existing, error: exErr } = await supabase
    .from('placements')
    .select('*')
    .eq('candidate_id', candidateId)
    .is('deleted_at', null)
    .maybeSingle()
  if (exErr) throw exErr

  if (existing) {
    if (!canAction(user.role, 'edit', 'placement')) {
      return { error: 'You do not have permission to edit placement records.', status: 403 }
    }
    const merged = { ...existing, ...payload, id: existing.id, candidate_id: existing.candidate_id }
    const err = validatePlacement(merged, training)
    if (err) return { error: err, status: 400 }

    const rec = applyPlacementCalculations(merged)
    const { data: updated, error: updErr } = await supabase
      .from('placements')
      .update(pickFields(rec, [...PLACEMENT_FIELDS, 'joining_month']))
      .eq('id', existing.id)
      .select('*')
      .single()
    if (updErr) throw updErr

    await logActivity({
      user,
      action: 'edit',
      record_type: 'placement',
      record_id: updated.id,
      fields: Object.keys(payload),
      details: `Updated placement (${updated.status})`
    })
    return { data: updated, status: 200 }
  }

  if (!canAction(user.role, 'create', 'placement')) {
    return { error: 'You do not have permission to record placements.', status: 403 }
  }
  const err = validatePlacement(payload, training)
  if (err) return { error: err, status: 400 }

  const rec = applyPlacementCalculations({
    id: generateId(),
    status: 'Placed',
    ...payload,
    candidate_id: candidateId,
    created_at: new Date().toISOString()
  })
  const { data: inserted, error: insErr } = await supabase
    .from('placements')
    .insert(rec)
    .select('*')
    .single()
  if (insErr) throw insErr

  await logActivity({
    user,
    action: 'create',
    record_type: 'placement',
    record_id: inserted.id,
    fields: Object.keys(payload),
    details: `Recorded placement (${inserted.status})`
  })
  return { data: inserted, status: 201 }
}

router.post('/', async (req, res, next) => {
  try {
    const clean = cleanObject(pickFields(req.body, PLACEMENT_FIELDS))
    if (!clean.candidate_id) {
      return res.status(400).json({ data: null, error: 'candidate_id is required.' })
    }
    const result = await upsertPlacement({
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
      return res.status(400).json({ data: null, error: 'Invalid placement ID.' })
    }
    const supabase = getSupabaseAdmin()
    const { data: existing, error: findErr } = await supabase
      .from('placements')
      .select('*')
      .or(`id.eq.${req.params.id},candidate_id.eq.${req.params.id}`)
      .is('deleted_at', null)
      .maybeSingle()
    if (findErr) throw findErr
    if (!existing) return res.status(404).json({ data: null, error: 'Placement record not found.' })

    const clean = cleanObject(pickFields(req.body, PLACEMENT_FIELDS))
    const result = await upsertPlacement({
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
      return res.status(400).json({ data: null, error: 'Invalid placement ID.' })
    }
    const supabase = getSupabaseAdmin()
    const { data: pl, error: findErr } = await supabase
      .from('placements')
      .select('*')
      .or(`id.eq.${req.params.id},candidate_id.eq.${req.params.id}`)
      .is('deleted_at', null)
      .maybeSingle()
    if (findErr) throw findErr
    if (!pl) return res.status(404).json({ data: null, error: 'Placement record not found.' })

    if (!canDelete(req.user.role, 'placement', pl, req.user)) {
      return res.status(403).json({ data: null, error: 'Only Admin can delete placement records.' })
    }

    const { data: cand } = await supabase
      .from('candidates')
      .select('id, name')
      .eq('id', pl.candidate_id)
      .maybeSingle()

    const { error: delErr } = await supabase
      .from('placements')
      .update({ deleted_at: new Date().toISOString(), deleted_by: req.user.full_name || 'Admin User' })
      .eq('id', pl.id)
    if (delErr) throw delErr

    await logActivity({
      user: req.user,
      action: 'delete',
      record_type: 'placement',
      record_id: pl.id,
      details: 'Deleted placement record'
    })

    res.json({ data: { id: pl.id, name: cand?.name || pl.company || 'Placement' }, error: null })
  } catch (err) {
    next(err)
  }
})

router.post('/:id/restore', async (req, res, next) => {
  try {
    const result = await restoreDeletedRecord('placement', req.params.id, req.user)
    if (result.error) return res.status(result.status || 400).json({ data: null, error: result.error })
    res.json({ data: result.data, error: null })
  } catch (err) {
    next(err)
  }
})

export default router
