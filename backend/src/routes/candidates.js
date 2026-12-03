import { Router } from 'express'
import { canAction, canDelete } from '../config/roles.js'
import { getSupabaseAdmin } from '../config/supabase.js'
import { requireAuth } from '../middleware/auth.js'
import { logActivity } from '../services/activityService.js'
import { restoreDeletedRecord } from '../services/deletedService.js'
import { getScopedSkillData } from '../services/scopeService.js'
import { cleanObject, generateId, pickFields } from '../utils/format.js'
import { isValidPhone } from '../utils/validators.js'

const router = Router()
router.use(requireAuth)

const CANDIDATE_FIELDS = [
  'center_id', 'mobilization_date', 'name', 'phone', 'whatsapp',
  'category', 'qualification', 'location', 'remarks', 'interest_type',
  'course_interest', 'source', 'referred_by', 'interested_join', 'remark2'
]

function validateCandidate(payload) {
  if (!String(payload.name || '').trim()) return 'Candidate Name is required.'
  if (!isValidPhone(payload.phone)) return 'Contact No. must be a 10-digit number.'
  if (payload.whatsapp && !isValidPhone(payload.whatsapp)) return 'WhatsApp No. must be a 10-digit number.'
  return null
}

function hydrateCandidates(scoped) {
  const enrMap = new Map(scoped.enrollments.map(e => [e.candidate_id, e]))
  const trMap = new Map(scoped.trainings.map(t => [t.candidate_id, t]))
  const plMap = new Map(scoped.placements.map(p => [p.candidate_id, p]))
  return scoped.candidates.map(c => ({
    ...c,
    enrollment: enrMap.get(c.id) || null,
    training: trMap.get(c.id) || null,
    placement: plMap.get(c.id) || null
  }))
}

router.get('/', async (req, res, next) => {
  try {
    const scoped = await getScopedSkillData(req.user)
    let rows = hydrateCandidates(scoped)
    if (req.query.q) {
      const q = String(req.query.q).toLowerCase()
      rows = rows.filter(c =>
        `${c.name || ''}${c.phone || ''}${c.enrollment?.enrollment_no || ''}`.toLowerCase().includes(q)
      )
    }
    if (req.query.center_id) {
      rows = rows.filter(c => c.center_id === req.query.center_id)
    }
    res.json({ data: rows, error: null })
  } catch (err) {
    next(err)
  }
})

router.get('/duplicate', async (req, res, next) => {
  try {
    const phone = String(req.query.phone || '').trim()
    const excludeId = req.query.excludeId || null
    if (!phone) return res.json({ data: null, error: null })

    const supabase = getSupabaseAdmin()
    let query = supabase
      .from('candidates')
      .select('id, name, phone, center_id')
      .is('deleted_at', null)
      .eq('phone', phone)
    if (excludeId) query = query.neq('id', excludeId)

    const { data, error } = await query.limit(1).maybeSingle()
    if (error) throw error
    res.json({ data: data || null, error: null })
  } catch (err) {
    next(err)
  }
})

router.get('/:id', async (req, res, next) => {
  try {
    const scoped = await getScopedSkillData(req.user)
    const rows = hydrateCandidates(scoped)
    const found = rows.find(c => c.id === req.params.id) || null
    if (!found) return res.status(404).json({ data: null, error: 'Candidate not found.' })
    res.json({ data: found, error: null })
  } catch (err) {
    next(err)
  }
})

router.post('/', async (req, res, next) => {
  try {
    if (!canAction(req.user.role, 'create', 'candidate')) {
      return res.status(403).json({ data: null, error: 'You do not have permission to create candidates.' })
    }
    const clean = cleanObject(pickFields(req.body, CANDIDATE_FIELDS))
    const err = validateCandidate(clean)
    if (err) return res.status(400).json({ data: null, error: err })

    const centerId = req.user.role === 'head' ? req.user.center_id : (clean.center_id || req.user.center_id)
    if (!centerId) return res.status(400).json({ data: null, error: 'Center is required.' })

    const supabase = getSupabaseAdmin()
    const { data: center, error: cErr } = await supabase
      .from('centers')
      .select('id, status')
      .eq('id', centerId)
      .is('deleted_at', null)
      .maybeSingle()
    if (cErr) throw cErr
    if (!center || center.status === 'Inactive') {
      return res.status(400).json({ data: null, error: 'Please select an Active center.' })
    }

    const rec = {
      id: generateId(),
      ...clean,
      center_id: centerId,
      created_at: new Date().toISOString()
    }
    const { data: inserted, error: insErr } = await supabase
      .from('candidates')
      .insert(rec)
      .select('*')
      .single()
    if (insErr) throw insErr

    await logActivity({
      user: req.user,
      action: 'create',
      record_type: 'candidate',
      record_id: inserted.id,
      record_name: inserted.name,
      details: 'Added mobilization record'
    })

    res.status(201).json({ data: inserted, error: null })
  } catch (err) {
    next(err)
  }
})

router.patch('/:id', async (req, res, next) => {
  try {
    if (!canAction(req.user.role, 'edit', 'candidate')) {
      return res.status(403).json({ data: null, error: 'You do not have permission to edit candidates.' })
    }
    const clean = cleanObject(pickFields(req.body, CANDIDATE_FIELDS))
    const scoped = await getScopedSkillData(req.user)
    const existing = scoped.candidates.find(c => c.id === req.params.id)
    if (!existing) {
      return res.status(404).json({ data: null, error: 'Candidate not found in your scope.' })
    }

    const merged = { ...existing, ...clean, id: existing.id }
    if (req.user.role === 'head') merged.center_id = req.user.center_id
    const err = validateCandidate(merged)
    if (err) return res.status(400).json({ data: null, error: err })

    const updatePayload = pickFields(merged, CANDIDATE_FIELDS)
    const supabase = getSupabaseAdmin()
    const { data: updated, error: updErr } = await supabase
      .from('candidates')
      .update(updatePayload)
      .eq('id', req.params.id)
      .is('deleted_at', null)
      .select('*')
      .single()
    if (updErr) throw updErr

    await logActivity({
      user: req.user,
      action: 'edit',
      record_type: 'candidate',
      record_id: updated.id,
      record_name: updated.name,
      details: 'Updated mobilization record'
    })

    res.json({ data: updated, error: null })
  } catch (err) {
    next(err)
  }
})

router.delete('/:id', async (req, res, next) => {
  try {
    const supabase = getSupabaseAdmin()
    const { data: cand, error: findErr } = await supabase
      .from('candidates')
      .select('*')
      .eq('id', req.params.id)
      .is('deleted_at', null)
      .maybeSingle()
    if (findErr) throw findErr
    if (!cand) return res.status(404).json({ data: null, error: 'Candidate not found.' })

    if (!canDelete(req.user.role, 'candidate', cand, req.user)) {
      return res.status(403).json({ data: null, error: 'You do not have permission to delete this candidate.' })
    }

    const now = new Date().toISOString()
    const group = generateId()
    const by = req.user.full_name || 'Admin User'

    const { error: delErr } = await supabase
      .from('candidates')
      .update({ deleted_at: now, deleted_by: by, cascade_group: group })
      .eq('id', req.params.id)
    if (delErr) throw delErr

    const removedStages = []
    for (const [label, table] of [
      ['enrollment', 'enrollments'],
      ['training', 'trainings'],
      ['placement', 'placements']
    ]) {
      const { data: updatedChildren, error: childErr } = await supabase
        .from(table)
        .update({ deleted_at: now, deleted_by: by, cascade_group: group })
        .eq('candidate_id', req.params.id)
        .is('deleted_at', null)
        .select('id')
      if (childErr) throw childErr
      if (updatedChildren && updatedChildren.length > 0) removedStages.push(label)
    }

    await logActivity({
      user: req.user,
      action: 'delete',
      record_type: 'candidate',
      record_id: cand.id,
      record_name: cand.name,
      details: `Soft-deleted candidate${removedStages.length ? ` (+ ${removedStages.join(', ')})` : ''}`
    })

    res.json({ data: { id: cand.id, name: cand.name, removedStages }, error: null })
  } catch (err) {
    next(err)
  }
})

router.post('/:id/restore', async (req, res, next) => {
  try {
    const result = await restoreDeletedRecord('candidate', req.params.id, req.user)
    if (result.error) return res.status(result.status || 400).json({ data: null, error: result.error })
    res.json({ data: result.data, error: null })
  } catch (err) {
    next(err)
  }
})

export default router
