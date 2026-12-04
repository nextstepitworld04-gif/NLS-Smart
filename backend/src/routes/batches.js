import { Router } from 'express'
import { canAction, canDelete } from '../config/roles.js'
import { getSupabaseAdmin } from '../config/supabase.js'
import { requireAuth } from '../middleware/auth.js'
import { logActivity } from '../services/activityService.js'
import { restoreDeletedRecord } from '../services/deletedService.js'
import { getScopedSkillData } from '../services/scopeService.js'
import { applyBatchCalculations } from '../utils/calculations.js'
import { cleanObject, generateId, pickFields } from '../utils/format.js'

const router = Router()
router.use(requireAuth)

const BATCH_FIELDS = [
  'batch_no', 'course_id', 'center_id', 'trainer_id', 'start_date', 'end_date', 'status'
]

router.get('/', async (req, res, next) => {
  try {
    const supabase = getSupabaseAdmin()
    let query = supabase
      .from('batches')
      .select('*')
      .is('deleted_at', null)
      .order('created_at', { ascending: false })

    if (req.user.role === 'head') {
      query = query.eq('center_id', req.user.center_id)
    } else if (req.user.role === 'trainer') {
      query = query.eq('trainer_id', req.user.id)
    }

    const { data, error } = await query
    if (error) throw error
    res.json({ data: data || [], error: null })
  } catch (err) {
    next(err)
  }
})

router.get('/:id', async (req, res, next) => {
  try {
    const scoped = await getScopedSkillData(req.user)
    const found = scoped.batches.find(b => b.id === req.params.id) || null
    if (!found) return res.status(404).json({ data: null, error: 'Batch not found.' })
    res.json({ data: found, error: null })
  } catch (err) {
    next(err)
  }
})

router.post('/', async (req, res, next) => {
  try {
    if (!canAction(req.user.role, 'create', 'batch')) {
      return res.status(403).json({ data: null, error: 'You do not have permission to create batches.' })
    }
    const clean = cleanObject(pickFields(req.body, BATCH_FIELDS))
    if (!String(clean.batch_no || '').trim()) {
      return res.status(400).json({ data: null, error: 'Batch No is required.' })
    }
    if (!clean.course_id) return res.status(400).json({ data: null, error: 'Course is required.' })
    if (clean.start_date && clean.end_date && clean.end_date < clean.start_date) {
      return res.status(400).json({ data: null, error: 'End Date must be on or after Start Date.' })
    }

    const centerId = req.user.role === 'head' ? req.user.center_id : (clean.center_id || req.user.center_id)
    if (!centerId) return res.status(400).json({ data: null, error: 'Center is required.' })

    const supabase = getSupabaseAdmin()
    const [{ data: center, error: cErr }, { data: course, error: coErr }] = await Promise.all([
      supabase.from('centers').select('id, status').eq('id', centerId).is('deleted_at', null).maybeSingle(),
      supabase.from('courses').select('id, status').eq('id', clean.course_id).is('deleted_at', null).maybeSingle()
    ])
    if (cErr) throw cErr
    if (coErr) throw coErr
    if (!center || center.status === 'Inactive') {
      return res.status(400).json({ data: null, error: 'Please select an Active center.' })
    }
    if (!course || course.status === 'Inactive') {
      return res.status(400).json({ data: null, error: 'Please select an Active course.' })
    }

    const rec = applyBatchCalculations({
      id: generateId(),
      status: 'Planned',
      ...clean,
      center_id: centerId,
      created_at: new Date().toISOString()
    })

    const { data: inserted, error: insErr } = await supabase
      .from('batches')
      .insert(rec)
      .select('*')
      .single()
    if (insErr) throw insErr

    await logActivity({
      user: req.user,
      action: 'create',
      record_type: 'batch',
      record_id: inserted.id,
      record_name: `Batch ${inserted.batch_no}`,
      details: `Created batch (${inserted.status})`
    })

    res.status(201).json({ data: inserted, error: null })
  } catch (err) {
    next(err)
  }
})

router.patch('/:id', async (req, res, next) => {
  try {
    if (!canAction(req.user.role, 'edit', 'batch')) {
      return res.status(403).json({ data: null, error: 'You do not have permission to edit batches.' })
    }
    const clean = cleanObject(pickFields(req.body, BATCH_FIELDS))
    const scoped = await getScopedSkillData(req.user)
    const existing = scoped.batches.find(b => b.id === req.params.id)
    if (!existing) {
      return res.status(404).json({ data: null, error: 'Batch not found in your scope.' })
    }

    const merged = { ...existing, ...clean, id: existing.id }
    if (req.user.role === 'head') merged.center_id = req.user.center_id
    if (!String(merged.batch_no || '').trim()) {
      return res.status(400).json({ data: null, error: 'Batch No is required.' })
    }
    if (merged.start_date && merged.end_date && merged.end_date < merged.start_date) {
      return res.status(400).json({ data: null, error: 'End Date must be on or after Start Date.' })
    }

    const rec = applyBatchCalculations(merged)
    const supabase = getSupabaseAdmin()
    const { data: updated, error: updErr } = await supabase
      .from('batches')
      .update(pickFields(rec, [...BATCH_FIELDS, 'start_month', 'end_month']))
      .eq('id', req.params.id)
      .is('deleted_at', null)
      .select('*')
      .single()
    if (updErr) throw updErr

    await logActivity({
      user: req.user,
      action: 'edit',
      record_type: 'batch',
      record_id: updated.id,
      record_name: `Batch ${updated.batch_no}`,
      details: `Updated batch (${updated.status})`
    })

    res.json({ data: updated, error: null })
  } catch (err) {
    next(err)
  }
})

router.delete('/:id', async (req, res, next) => {
  try {
    const supabase = getSupabaseAdmin()
    const { data: batch, error: findErr } = await supabase
      .from('batches')
      .select('*')
      .eq('id', req.params.id)
      .is('deleted_at', null)
      .maybeSingle()
    if (findErr) throw findErr
    if (!batch) return res.status(404).json({ data: null, error: 'Batch not found.' })

    if (!canDelete(req.user.role, 'batch', batch, req.user)) {
      return res.status(403).json({ data: null, error: 'You do not have permission to delete this batch.' })
    }

    const { count: studentCount, error: cntErr } = await supabase
      .from('trainings')
      .select('id', { count: 'exact', head: true })
      .eq('batch_id', req.params.id)
      .is('deleted_at', null)
    if (cntErr) throw cntErr

    if ((studentCount || 0) > 0) {
      return res.status(400).json({
        data: null,
        error: `Move or remove the ${studentCount} ${studentCount === 1 ? 'student' : 'students'} first.`
      })
    }

    const { error: delErr } = await supabase
      .from('batches')
      .update({ deleted_at: new Date().toISOString(), deleted_by: req.user.full_name || 'Admin User' })
      .eq('id', req.params.id)
    if (delErr) throw delErr

    await logActivity({
      user: req.user,
      action: 'delete',
      record_type: 'batch',
      record_id: batch.id,
      record_name: `Batch ${batch.batch_no}`,
      details: 'Deleted batch'
    })

    res.json({ data: { id: batch.id, name: `Batch ${batch.batch_no}` }, error: null })
  } catch (err) {
    next(err)
  }
})

router.post('/:id/restore', async (req, res, next) => {
  try {
    const result = await restoreDeletedRecord('batch', req.params.id, req.user)
    if (result.error) return res.status(result.status || 400).json({ data: null, error: result.error })
    res.json({ data: result.data, error: null })
  } catch (err) {
    next(err)
  }
})

export default router
