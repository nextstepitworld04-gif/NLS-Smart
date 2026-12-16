import { Router } from 'express'
import { canAction } from '../config/roles.js'
import { getSupabaseAdmin } from '../config/supabase.js'
import { requireAuth } from '../middleware/auth.js'
import { logActivity } from '../services/activityService.js'
import { restoreDeletedRecord } from '../services/deletedService.js'
import { cleanObject, generateId, pickFields } from '../utils/format.js'
import { validateEntityPayload } from '../utils/validators.js'

const router = Router()
router.use(requireAuth)

const ALLOWED = new Set(['centers', 'courses', 'funders', 'trainers'])
const TYPE_MAP = { centers: 'center', courses: 'course', funders: 'funder', trainers: 'trainer' }

const TABLE_FIELDS = {
  centers: ['name', 'code', 'address', 'city', 'district', 'state', 'pincode', 'phone', 'email', 'center_head_id', 'status'],
  courses: ['name', 'code', 'duration', 'description', 'status'],
  funders: ['name', 'contact_person', 'phone', 'email', 'status']
}

async function fetchActiveTrainers(supabase, user) {
  if (user?.role !== 'admin' && user?.role !== 'head') return []
  let query = supabase
    .from('users')
    .select('id, full_name, center_id')
    .eq('role', 'trainer')
    .neq('status', 'Inactive')
    .is('deleted_at', null)
    .order('full_name', { ascending: true })
  if (user.role === 'head') {
    query = query.eq('center_id', user.center_id)
  }
  const { data, error } = await query
  if (error) throw error
  return data || []
}

async function validateMaster(clean, table, supabase, excludeId = null) {
  const name = String(clean.name || clean.full_name || '').trim()
  if (!name) return 'Name is required.'

  const { data: existingRows, error } = await supabase
    .from(table)
    .select('id, name, code')
    .is('deleted_at', null)
  if (error) throw error

  const dupName = (existingRows || []).some(
    x => x.id !== excludeId && x.name?.toLowerCase() === name.toLowerCase()
  )
  if (dupName) return `"${name}" already exists.`

  if ((table === 'centers' || table === 'courses') && clean.code) {
    const code = String(clean.code).trim().toUpperCase()
    const dupCode = (existingRows || []).some(
      x => x.id !== excludeId && x.code?.toUpperCase() === code
    )
    if (dupCode) return `Code "${code}" already exists.`
  }

  return null
}

router.get('/', async (req, res, next) => {
  try {
    const supabase = getSupabaseAdmin()
    const [cRes, coRes, fRes, trainers] = await Promise.all([
      supabase.from('centers').select('*').is('deleted_at', null).order('created_at', { ascending: true }),
      supabase.from('courses').select('*').is('deleted_at', null).order('created_at', { ascending: true }),
      supabase.from('funders').select('*').is('deleted_at', null).order('created_at', { ascending: true }),
      fetchActiveTrainers(supabase, req.user)
    ])
    for (const r of [cRes, coRes, fRes]) {
      if (r.error) throw r.error
    }
    res.json({
      data: {
        centers: cRes.data || [],
        courses: coRes.data || [],
        funders: fRes.data || [],
        trainers
      },
      error: null
    })
  } catch (err) {
    next(err)
  }
})

router.get('/:table', async (req, res, next) => {
  try {
    const { table } = req.params
    if (!ALLOWED.has(table)) {
      return res.status(400).json({ data: null, error: 'Invalid master table.' })
    }
    const supabase = getSupabaseAdmin()
    if (table === 'trainers') {
      if (req.user.role !== 'admin' && req.user.role !== 'head') {
        return res.status(403).json({ data: null, error: 'Forbidden.' })
      }
      const trainers = await fetchActiveTrainers(supabase, req.user)
      return res.json({ data: trainers, error: null })
    }
    const { data, error } = await supabase
      .from(table)
      .select('*')
      .is('deleted_at', null)
      .order('created_at', { ascending: true })
    if (error) throw error
    res.json({ data: data || [], error: null })
  } catch (err) {
    next(err)
  }
})

router.get('/:table/:id', async (req, res, next) => {
  try {
    const { table, id } = req.params
    if (!ALLOWED.has(table)) {
      return res.status(400).json({ data: null, error: 'Invalid master table.' })
    }
    const supabase = getSupabaseAdmin()
    if (table === 'trainers') {
      if (req.user.role !== 'admin' && req.user.role !== 'head') {
        return res.status(403).json({ data: null, error: 'Forbidden.' })
      }
      const trainers = await fetchActiveTrainers(supabase, req.user)
      const found = trainers.find(t => t.id === id) || null
      if (!found) return res.status(404).json({ data: null, error: 'Record not found.' })
      return res.json({ data: found, error: null })
    }
    const { data, error } = await supabase
      .from(table)
      .select('*')
      .eq('id', id)
      .is('deleted_at', null)
      .maybeSingle()
    if (error) throw error
    if (!data) return res.status(404).json({ data: null, error: 'Record not found.' })
    res.json({ data, error: null })
  } catch (err) {
    next(err)
  }
})

router.post('/:table', async (req, res, next) => {
  try {
    const { table } = req.params
    if (!TABLE_FIELDS[table]) {
      return res.status(400).json({ data: null, error: 'Invalid master table.' })
    }
    const recordType = TYPE_MAP[table]
    if (!canAction(req.user.role, 'create', recordType)) {
      return res.status(403).json({ data: null, error: 'Only Admin can manage setup records.' })
    }

    const { data: validated, error: valErr } = validateEntityPayload(table, req.body, { isUpdate: false })
    if (valErr) return res.status(400).json({ data: null, error: valErr })
    const clean = cleanObject(pickFields(validated, TABLE_FIELDS[table]))
    if (clean.code) clean.code = String(clean.code).trim().toUpperCase()
    if (table === 'courses' && clean.duration != null) clean.duration = Number(clean.duration)

    const supabase = getSupabaseAdmin()
    const err = await validateMaster(clean, table, supabase)
    if (err) return res.status(400).json({ data: null, error: err })

    const rec = {
      id: generateId(),
      status: 'Active',
      created_at: new Date().toISOString(),
      ...clean
    }
    const { data: inserted, error: insErr } = await supabase
      .from(table)
      .insert(rec)
      .select('*')
      .single()
    if (insErr) throw insErr

    await logActivity({
      user: req.user,
      action: 'create',
      record_type: recordType,
      record_id: inserted.id,
      fields: Object.keys(clean),
      details: `Created ${recordType}`
    })

    res.status(201).json({ data: inserted, error: null })
  } catch (err) {
    next(err)
  }
})

router.patch('/:table/:id', async (req, res, next) => {
  try {
    const { table, id } = req.params
    if (!TABLE_FIELDS[table]) {
      return res.status(400).json({ data: null, error: 'Invalid master table.' })
    }
    const recordType = TYPE_MAP[table]
    if (!canAction(req.user.role, 'edit', recordType)) {
      return res.status(403).json({ data: null, error: 'Only Admin can manage setup records.' })
    }

    const supabase = getSupabaseAdmin()
    const { data: existing, error: findErr } = await supabase
      .from(table)
      .select('*')
      .eq('id', id)
      .is('deleted_at', null)
      .maybeSingle()
    if (findErr) throw findErr
    if (!existing) return res.status(404).json({ data: null, error: 'Record not found.' })

    const { data: validated, error: valErr } = validateEntityPayload(table, req.body, { isUpdate: true })
    if (valErr) return res.status(400).json({ data: null, error: valErr })
    const clean = cleanObject(pickFields(validated, TABLE_FIELDS[table]))
    if (clean.code) clean.code = String(clean.code).trim().toUpperCase()
    if (table === 'courses' && clean.duration != null) clean.duration = Number(clean.duration)

    const merged = { ...existing, ...clean, id }
    const err = await validateMaster(merged, table, supabase, id)
    if (err) return res.status(400).json({ data: null, error: err })

    const { data: updated, error: updErr } = await supabase
      .from(table)
      .update(pickFields(merged, TABLE_FIELDS[table]))
      .eq('id', id)
      .select('*')
      .single()
    if (updErr) throw updErr

    await logActivity({
      user: req.user,
      action: 'edit',
      record_type: recordType,
      record_id: id,
      fields: Object.keys(clean),
      details: `Updated ${recordType} (${updated.status || 'Active'})`
    })

    res.json({ data: updated, error: null })
  } catch (err) {
    next(err)
  }
})

router.delete('/:table/:id', async (req, res, next) => {
  try {
    const { table, id } = req.params
    if (!TABLE_FIELDS[table]) {
      return res.status(400).json({ data: null, error: 'Invalid master table.' })
    }
    const recordType = TYPE_MAP[table]
    if (!canAction(req.user.role, 'delete', recordType)) {
      return res.status(403).json({ data: null, error: 'Only Admin can delete setup records.' })
    }

    const supabase = getSupabaseAdmin()
    const { data: item, error: findErr } = await supabase
      .from(table)
      .select('*')
      .eq('id', id)
      .is('deleted_at', null)
      .maybeSingle()
    if (findErr) throw findErr
    if (!item) return res.status(404).json({ data: null, error: 'Record not found.' })

    if (table === 'centers') {
      const [cRes, bRes, uRes] = await Promise.all([
        supabase.from('candidates').select('id', { count: 'exact', head: true }).eq('center_id', id).is('deleted_at', null),
        supabase.from('batches').select('id', { count: 'exact', head: true }).eq('center_id', id).is('deleted_at', null),
        supabase.from('users').select('id', { count: 'exact', head: true }).eq('center_id', id).is('deleted_at', null)
      ])
      const cCnt = cRes.count || 0
      const bCnt = bRes.count || 0
      const uCnt = uRes.count || 0
      if (cCnt > 0 || bCnt > 0 || uCnt > 0) {
        return res.status(400).json({
          data: null,
          blocked: true,
          error: `This center has ${cCnt} candidates, ${bCnt} batches and ${uCnt} users. Set it to Inactive instead.`
        })
      }
    }

    if (table === 'courses') {
      const [bRes, cRes] = await Promise.all([
        supabase.from('batches').select('id', { count: 'exact', head: true }).eq('course_id', id).is('deleted_at', null),
        supabase.from('candidates').select('id', { count: 'exact', head: true }).eq('course_interest', item.name).is('deleted_at', null)
      ])
      const bCnt = bRes.count || 0
      const cCnt = cRes.count || 0
      if (bCnt > 0 || cCnt > 0) {
        return res.status(400).json({
          data: null,
          blocked: true,
          error: `This course has ${cCnt} candidates and ${bCnt} batches. Set it to Inactive instead.`
        })
      }
    }

    if (table === 'funders') {
      const { count: eCnt } = await supabase
        .from('enrollments')
        .select('id', { count: 'exact', head: true })
        .eq('funder_id', id)
        .is('deleted_at', null)
      if ((eCnt || 0) > 0) {
        return res.status(400).json({
          data: null,
          blocked: true,
          error: `This funder has ${eCnt} enrollments. Set it to Inactive instead.`
        })
      }
    }

    const { error: delErr } = await supabase
      .from(table)
      .update({ deleted_at: new Date().toISOString(), deleted_by: req.user.full_name || 'Admin User' })
      .eq('id', id)
    if (delErr) throw delErr

    await logActivity({
      user: req.user,
      action: 'delete',
      record_type: recordType,
      record_id: id,
      details: `Deleted ${recordType}`
    })

    res.json({ data: { id, name: item.name || item.full_name }, error: null })
  } catch (err) {
    next(err)
  }
})

router.post('/:table/:id/restore', async (req, res, next) => {
  try {
    const { table, id } = req.params
    if (!TABLE_FIELDS[table]) {
      return res.status(400).json({ data: null, error: 'Invalid master table.' })
    }
    const result = await restoreDeletedRecord(TYPE_MAP[table], id, req.user)
    if (result.error) return res.status(result.status || 400).json({ data: null, error: result.error })
    res.json({ data: result.data, error: null })
  } catch (err) {
    next(err)
  }
})

export default router
