import { Router } from 'express'
import { canAction, canDelete } from '../config/roles.js'
import { getSupabaseAdmin } from '../config/supabase.js'
import { requireAuth } from '../middleware/auth.js'
import { logActivity } from '../services/activityService.js'
import { restoreDeletedRecord } from '../services/deletedService.js'
import { cleanObject, generateId, pickFields } from '../utils/format.js'
import { isValidEmail, isValidPhone } from '../utils/validators.js'

const router = Router()
router.use(requireAuth)

const USER_FIELDS = ['full_name', 'role', 'center_id', 'status', 'email', 'phone']

function validateUser(clean) {
  if (!String(clean.full_name || '').trim()) return 'Full Name is required.'
  if (!clean.role || !['admin', 'head', 'trainer', 'placement'].includes(clean.role)) {
    return 'Valid role is required.'
  }
  if ((clean.role === 'head' || clean.role === 'trainer') && !clean.center_id) {
    return 'Center is required for Center Head and Trainer.'
  }
  if (clean.phone && !isValidPhone(clean.phone)) return 'Phone must be 10 digits.'
  if (clean.email && !isValidEmail(clean.email)) return 'Enter a valid email address.'
  return null
}

router.get('/', async (req, res, next) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ data: null, error: 'Only Admin can list users.' })
    }
    const supabase = getSupabaseAdmin()
    const { data, error } = await supabase
      .from('users')
      .select('id, full_name, email, phone, role, center_id, status, created_at')
      .is('deleted_at', null)
      .order('created_at', { ascending: true })
    if (error) throw error
    res.json({ data: data || [], error: null })
  } catch (err) {
    next(err)
  }
})

router.get('/trainers', async (req, res, next) => {
  try {
    if (req.user.role !== 'admin' && req.user.role !== 'head') {
      return res.status(403).json({ data: null, error: 'Forbidden.' })
    }
    const supabase = getSupabaseAdmin()
    let query = supabase
      .from('users')
      .select('id, full_name, center_id')
      .eq('role', 'trainer')
      .neq('status', 'Inactive')
      .is('deleted_at', null)
      .order('full_name', { ascending: true })
    if (req.user.role === 'head') {
      query = query.eq('center_id', req.user.center_id)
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
    if (req.user.role !== 'admin') {
      return res.status(403).json({ data: null, error: 'Only Admin can view user details.' })
    }
    const supabase = getSupabaseAdmin()
    const { data, error } = await supabase
      .from('users')
      .select('id, full_name, email, phone, role, center_id, status, created_at')
      .eq('id', req.params.id)
      .is('deleted_at', null)
      .maybeSingle()
    if (error) throw error
    if (!data) return res.status(404).json({ data: null, error: 'User not found.' })
    res.json({ data, error: null })
  } catch (err) {
    next(err)
  }
})

router.post('/', async (req, res, next) => {
  try {
    if (!canAction(req.user.role, 'create', 'user')) {
      return res.status(403).json({ data: null, error: 'Only Admin can create users.' })
    }
    const clean = cleanObject(pickFields(req.body, USER_FIELDS))
    if (clean.email) clean.email = String(clean.email).trim().toLowerCase()
    const err = validateUser(clean)
    if (err) return res.status(400).json({ data: null, error: err })

    const supabase = getSupabaseAdmin()
    if (clean.email) {
      const escaped = clean.email.replace(/[\\%_]/g, '\\$&')
      const { data: dup } = await supabase
        .from('users')
        .select('id')
        .ilike('email', escaped)
        .is('deleted_at', null)
        .maybeSingle()
      if (dup) return res.status(400).json({ data: null, error: `Email "${clean.email}" already exists.` })
    }

    const rec = {
      id: generateId(),
      status: 'Active',
      created_at: new Date().toISOString(),
      ...clean
    }
    const { data: inserted, error: insErr } = await supabase
      .from('users')
      .insert(rec)
      .select('id, full_name, email, phone, role, center_id, status, created_at')
      .single()
    if (insErr) throw insErr

    await logActivity({
      user: req.user,
      action: 'create',
      record_type: 'user',
      record_id: inserted.id,
      fields: Object.keys(clean),
      details: `Added user (${inserted.role})`
    })

    res.status(201).json({ data: inserted, error: null })
  } catch (err) {
    next(err)
  }
})

router.patch('/:id', async (req, res, next) => {
  try {
    if (!canAction(req.user.role, 'edit', 'user')) {
      return res.status(403).json({ data: null, error: 'Only Admin can update users.' })
    }
    const supabase = getSupabaseAdmin()
    const { data: existing, error: findErr } = await supabase
      .from('users')
      .select('*')
      .eq('id', req.params.id)
      .is('deleted_at', null)
      .maybeSingle()
    if (findErr) throw findErr
    if (!existing) return res.status(404).json({ data: null, error: 'User not found.' })

    const clean = cleanObject(pickFields(req.body, USER_FIELDS))
    if (clean.email) clean.email = String(clean.email).trim().toLowerCase()
    const merged = { ...existing, ...clean, id: existing.id }
    const err = validateUser(merged)
    if (err) return res.status(400).json({ data: null, error: err })

    if (merged.email) {
      const escaped = merged.email.replace(/[\\%_]/g, '\\$&')
      const { data: dup } = await supabase
        .from('users')
        .select('id')
        .ilike('email', escaped)
        .neq('id', existing.id)
        .is('deleted_at', null)
        .maybeSingle()
      if (dup) return res.status(400).json({ data: null, error: `Email "${merged.email}" already exists.` })
    }

    const { data: updated, error: updErr } = await supabase
      .from('users')
      .update(pickFields(merged, USER_FIELDS))
      .eq('id', existing.id)
      .select('id, full_name, email, phone, role, center_id, status, created_at')
      .single()
    if (updErr) throw updErr

    await logActivity({
      user: req.user,
      action: 'edit',
      record_type: 'user',
      record_id: updated.id,
      fields: Object.keys(clean),
      details: `Updated user (${updated.role} · ${updated.status})`
    })

    res.json({ data: updated, error: null })
  } catch (err) {
    next(err)
  }
})

router.delete('/:id', async (req, res, next) => {
  try {
    const supabase = getSupabaseAdmin()
    const { data: target, error: findErr } = await supabase
      .from('users')
      .select('*')
      .eq('id', req.params.id)
      .is('deleted_at', null)
      .maybeSingle()
    if (findErr) throw findErr
    if (!target) return res.status(404).json({ data: null, error: 'User not found.' })

    if (!canDelete(req.user.role, 'user', target, req.user)) {
      return res.status(403).json({ data: null, error: 'You cannot delete your own active Admin account.' })
    }

    const { error: delErr } = await supabase
      .from('users')
      .update({ deleted_at: new Date().toISOString(), deleted_by: req.user.full_name || 'Admin User' })
      .eq('id', target.id)
    if (delErr) throw delErr

    await logActivity({
      user: req.user,
      action: 'delete',
      record_type: 'user',
      record_id: target.id,
      details: 'Deleted user'
    })

    res.json({ data: { id: target.id, name: target.full_name }, error: null })
  } catch (err) {
    next(err)
  }
})

router.post('/:id/restore', async (req, res, next) => {
  try {
    const result = await restoreDeletedRecord('user', req.params.id, req.user)
    if (result.error) return res.status(result.status || 400).json({ data: null, error: result.error })
    res.json({ data: result.data, error: null })
  } catch (err) {
    next(err)
  }
})

export default router
