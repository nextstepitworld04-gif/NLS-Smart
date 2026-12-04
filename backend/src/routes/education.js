import { Router } from 'express'
import { canAccessEducation, canEditEducation } from '../config/roles.js'
import { getSupabaseAdmin } from '../config/supabase.js'
import { requireAuth } from '../middleware/auth.js'
import { logActivity } from '../services/activityService.js'
import { purgeDeletedRecord, restoreDeletedRecord } from '../services/deletedService.js'
import { computeEducationStats, hydrateEducationStudent } from '../utils/education.js'
import { cleanObject, generateId, pickFields } from '../utils/format.js'

const router = Router()
router.use(requireAuth)

const EDU_FIELDS = [
  'center_id', 'school_no', 'gr_no', 'application_date', 'class_selected',
  'student_name', 'gender', 'date_of_birth', 'birth_certificate_available',
  'place_of_birth', 'caste_category', 'religion', 'religion_other',
  'aadhaar_id_type', 'aadhaar_number', 'disability_category',
  'disability_certificate_available', 'present_address', 'permanent_address',
  'state', 'district', 'pincode', 'contact_no', 'alternate_contact_no',
  'mother_name', 'mother_occupation', 'mother_occupation_other',
  'father_name', 'father_occupation', 'father_occupation_other',
  'number_of_siblings', 'siblings_going_to_school', 'family_monthly_income',
  'pre_total_marks', 'pre_obtained_marks', 'pre_reading', 'pre_writing',
  'pre_speaking', 'pre_confidence', 'pre_understanding', 'pre_critical_thinking',
  'pre_teacher_remarks', 'post_total_marks', 'post_obtained_marks',
  'post_reading', 'post_writing', 'post_speaking', 'post_confidence',
  'post_understanding', 'post_critical_thinking', 'post_teacher_remarks',
  'overall_performance_remarks'
]

function normalizeNumericFields(obj) {
  const numCols = [
    'number_of_siblings', 'family_monthly_income',
    'pre_total_marks', 'pre_obtained_marks',
    'pre_reading', 'pre_writing', 'pre_speaking', 'pre_confidence', 'pre_understanding', 'pre_critical_thinking',
    'post_total_marks', 'post_obtained_marks',
    'post_reading', 'post_writing', 'post_speaking', 'post_confidence', 'post_understanding', 'post_critical_thinking'
  ]
  const out = { ...obj }
  for (const col of numCols) {
    if (Object.prototype.hasOwnProperty.call(out, col)) {
      out[col] = out[col] === null || out[col] === '' ? null : Number(out[col])
    }
  }
  return out
}

async function computeNextSrNo(supabase, centerId) {
  const { data, error } = await supabase
    .from('education_students')
    .select('sr_no')
    .eq('center_id', centerId)
    .order('sr_no', { ascending: false })
    .limit(1)
  if (error) throw error
  const highest = data && data[0] ? Number(data[0].sr_no) || 0 : 0
  return highest + 1
}

router.get('/', async (req, res, next) => {
  try {
    if (!canAccessEducation(req.user.role)) {
      return res.json({ data: [], error: null })
    }
    const supabase = getSupabaseAdmin()
    let query = supabase
      .from('education_students')
      .select('*')
      .is('deleted_at', null)
      .order('updated_at', { ascending: false })

    if (req.user.role === 'head') {
      query = query.eq('center_id', req.user.center_id)
    }

    const { data, error } = await query
    if (error) throw error

    let rows = (data || []).map(hydrateEducationStudent)

    if (req.query.q) {
      const q = String(req.query.q).toLowerCase().trim()
      rows = rows.filter(s =>
        `${s.student_name || ''} ${s.gr_no || ''} ${s.school_no || ''} ${s.contact_no || ''}`
          .toLowerCase()
          .includes(q)
      )
    }
    if (req.query.center_id) rows = rows.filter(s => s.center_id === req.query.center_id)
    if (req.query.class_selected) rows = rows.filter(s => s.class_selected === req.query.class_selected)
    if (req.query.gender) rows = rows.filter(s => s.gender === req.query.gender)
    if (req.query.status) rows = rows.filter(s => s.status === req.query.status)
    if (req.query.date_from) rows = rows.filter(s => (s.application_date || '') >= req.query.date_from)
    if (req.query.date_to) rows = rows.filter(s => (s.application_date || '') <= req.query.date_to)

    res.json({ data: rows, error: null })
  } catch (err) {
    next(err)
  }
})

router.get('/next-sr', async (req, res, next) => {
  try {
    if (!canAccessEducation(req.user.role)) {
      return res.status(403).json({ data: null, error: 'Permission denied.' })
    }
    const centerId = req.user.role === 'head' ? req.user.center_id : req.query.center_id
    if (!centerId) return res.json({ data: { sr_no: 1 }, error: null })
    const supabase = getSupabaseAdmin()
    const sr_no = await computeNextSrNo(supabase, centerId)
    res.json({ data: { sr_no }, error: null })
  } catch (err) {
    next(err)
  }
})

router.get('/duplicates', async (req, res, next) => {
  try {
    if (!canAccessEducation(req.user.role)) {
      return res.status(403).json({ data: null, error: 'Permission denied.' })
    }
    const centerId = req.user.role === 'head' ? req.user.center_id : req.query.center_id
    const grNo = String(req.query.gr_no || '').trim().toLowerCase()
    const aadhaar = String(req.query.aadhaar_number || '').replace(/\D/g, '')
    const excludeId = req.query.excludeId || null

    const supabase = getSupabaseAdmin()
    const { data, error } = await supabase
      .from('education_students')
      .select('id, center_id, gr_no, aadhaar_number, student_name')
      .is('deleted_at', null)
    if (error) throw error

    const active = (data || []).filter(s => s.id !== excludeId)
    const grMatch = grNo
      ? active.find(s => s.center_id === centerId && String(s.gr_no || '').trim().toLowerCase() === grNo) || null
      : null
    const aadhaarMatch = aadhaar
      ? active.find(s => String(s.aadhaar_number || '').replace(/\D/g, '') === aadhaar) || null
      : null

    res.json({ data: { grMatch, aadhaarMatch }, error: null })
  } catch (err) {
    next(err)
  }
})

router.get('/deleted', async (req, res, next) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ data: [], error: 'Only Admin can view deleted records.' })
    }
    const supabase = getSupabaseAdmin()
    const { data, error } = await supabase
      .from('education_students')
      .select('id, student_name, gr_no, deleted_by, deleted_at')
      .not('deleted_at', 'is', null)
      .order('deleted_at', { ascending: false })
    if (error) throw error

    const items = (data || []).map(s => ({
      key: `education_student:${s.id}`,
      id: s.id,
      record_type: 'education_student',
      type_label: 'Education student',
      name: s.student_name || s.gr_no || s.id,
      deleted_by: s.deleted_by || 'Center Head',
      deleted_at: s.deleted_at
    }))
    res.json({ data: items, error: null })
  } catch (err) {
    next(err)
  }
})

router.get('/photos', async (req, res, next) => {
  try {
    if (!canAccessEducation(req.user.role)) {
      return res.json({ data: {}, error: null })
    }
    const supabase = getSupabaseAdmin()
    let studentQuery = supabase
      .from('education_students')
      .select('id')
      .is('deleted_at', null)
    if (req.user.role === 'head') {
      studentQuery = studentQuery.eq('center_id', req.user.center_id)
    }
    const { data: students, error: stErr } = await studentQuery
    if (stErr) throw stErr

    const ids = (students || []).map(s => s.id)
    if (!ids.length) return res.json({ data: {}, error: null })

    const { data: photos, error: phErr } = await supabase
      .from('education_student_photos')
      .select('student_id, image_data')
      .in('student_id', ids)
    if (phErr) throw phErr

    const map = {}
    for (const row of photos || []) {
      if (row.image_data) map[row.student_id] = row.image_data
    }
    res.json({ data: map, error: null })
  } catch (err) {
    next(err)
  }
})

router.get('/:id', async (req, res, next) => {
  try {
    if (!canAccessEducation(req.user.role)) {
      return res.status(404).json({ data: null, error: 'Not found' })
    }
    const supabase = getSupabaseAdmin()
    let query = supabase
      .from('education_students')
      .select('*')
      .eq('id', req.params.id)
      .is('deleted_at', null)
    if (req.user.role === 'head') {
      query = query.eq('center_id', req.user.center_id)
    }
    const { data, error } = await query.maybeSingle()
    if (error) throw error
    if (!data) return res.status(404).json({ data: null, error: 'Not found' })
    res.json({ data: hydrateEducationStudent(data), error: null })
  } catch (err) {
    next(err)
  }
})

router.post('/', async (req, res, next) => {
  try {
    if (!canEditEducation(req.user.role)) {
      return res.status(403).json({ data: null, error: 'Only the Center Head can add or edit students.' })
    }
    const isDraft = req.query.draft === 'true' || req.body?.draft === true
    const clean = normalizeNumericFields(cleanObject(pickFields(req.body, EDU_FIELDS)))
    if (!isDraft && !clean.student_name) {
      return res.status(400).json({ data: null, error: 'Student name is required.' })
    }

    const centerId = req.user.center_id || clean.center_id
    if (!centerId) return res.status(400).json({ data: null, error: 'Center is required.' })

    const supabase = getSupabaseAdmin()
    const sr_no = await computeNextSrNo(supabase, centerId)
    const now = new Date().toISOString()

    const rec = {
      ...clean,
      id: generateId(),
      sr_no,
      center_id: centerId,
      created_by: req.user.full_name || 'Center Head',
      created_at: now,
      updated_at: now
    }

    const { data: inserted, error: insErr } = await supabase
      .from('education_students')
      .insert(rec)
      .select('*')
      .single()
    if (insErr) throw insErr

    await logActivity({
      user: req.user,
      module: 'Education',
      action: 'create',
      record_type: 'education_student',
      record_id: inserted.id,
      record_name: inserted.student_name || inserted.gr_no || inserted.id,
      details: isDraft
        ? `Saved education draft (${inserted.student_name || inserted.gr_no || 'Draft'})`
        : `Added education student (${inserted.class_selected || 'Unassigned'})`
    })

    res.status(201).json({ data: hydrateEducationStudent(inserted), error: null })
  } catch (err) {
    next(err)
  }
})

router.patch('/:id', async (req, res, next) => {
  try {
    if (!canEditEducation(req.user.role)) {
      return res.status(403).json({ data: null, error: 'Only the Center Head can add or edit students.' })
    }
    const isDraft = req.query.draft === 'true' || req.body?.draft === true
    const supabase = getSupabaseAdmin()
    const { data: cur, error: findErr } = await supabase
      .from('education_students')
      .select('*')
      .eq('id', req.params.id)
      .is('deleted_at', null)
      .maybeSingle()
    if (findErr) throw findErr
    if (!cur) return res.status(404).json({ data: null, error: 'Not found' })
    if (req.user.role === 'head' && cur.center_id !== req.user.center_id) {
      return res.status(404).json({ data: null, error: 'Not found' })
    }

    const clean = normalizeNumericFields(cleanObject(pickFields(req.body, EDU_FIELDS)))
    delete clean.center_id
    const updatePayload = {
      ...clean,
      updated_at: new Date().toISOString()
    }

    const { data: updated, error: updErr } = await supabase
      .from('education_students')
      .update(updatePayload)
      .eq('id', req.params.id)
      .select('*')
      .single()
    if (updErr) throw updErr

    await logActivity({
      user: req.user,
      module: 'Education',
      action: 'edit',
      record_type: 'education_student',
      record_id: updated.id,
      record_name: updated.student_name || updated.gr_no || updated.id,
      details: isDraft
        ? `Saved draft (${updated.student_name || updated.gr_no || 'Draft'})`
        : `Updated education student (${computeEducationStats(updated).status})`
    })

    res.json({ data: hydrateEducationStudent(updated), error: null })
  } catch (err) {
    next(err)
  }
})

router.delete('/:id', async (req, res, next) => {
  try {
    if (!canEditEducation(req.user.role)) {
      return res.status(403).json({ data: null, error: 'Only the Center Head can delete students.' })
    }
    const supabase = getSupabaseAdmin()
    const { data: cur, error: findErr } = await supabase
      .from('education_students')
      .select('*')
      .eq('id', req.params.id)
      .is('deleted_at', null)
      .maybeSingle()
    if (findErr) throw findErr
    if (!cur) return res.status(404).json({ data: null, error: 'Not found' })
    if (req.user.role === 'head' && cur.center_id !== req.user.center_id) {
      return res.status(404).json({ data: null, error: 'Not found' })
    }

    const { data: deleted, error: delErr } = await supabase
      .from('education_students')
      .update({ deleted_at: new Date().toISOString(), deleted_by: req.user.full_name || 'Center Head' })
      .eq('id', req.params.id)
      .select('*')
      .single()
    if (delErr) throw delErr

    await logActivity({
      user: req.user,
      module: 'Education',
      action: 'delete',
      record_type: 'education_student',
      record_id: deleted.id,
      record_name: deleted.student_name || deleted.gr_no || deleted.id,
      details: `Deleted education student ${deleted.student_name}`
    })

    res.json({ data: deleted, error: null })
  } catch (err) {
    next(err)
  }
})

router.post('/:id/restore', async (req, res, next) => {
  try {
    const result = await restoreDeletedRecord('education_student', req.params.id, req.user)
    if (result.error) return res.status(result.status || 400).json({ data: null, error: result.error })
    res.json({ data: hydrateEducationStudent(result.data), error: null })
  } catch (err) {
    next(err)
  }
})

router.delete('/:id/purge', async (req, res, next) => {
  try {
    const result = await purgeDeletedRecord('education_student', req.params.id, req.user)
    if (result.error) return res.status(result.status || 400).json({ data: null, error: result.error })
    res.json({ data: result.data, error: null })
  } catch (err) {
    next(err)
  }
})

router.get('/:id/photo', async (req, res, next) => {
  try {
    if (!canAccessEducation(req.user.role)) {
      return res.status(403).json({ data: null, error: 'Permission denied.' })
    }
    const supabase = getSupabaseAdmin()
    const { data: student } = await supabase
      .from('education_students')
      .select('id, center_id')
      .eq('id', req.params.id)
      .maybeSingle()

    if (!student || (req.user.role === 'head' && student.center_id !== req.user.center_id)) {
      return res.json({ data: null, error: null })
    }

    const { data, error } = await supabase
      .from('education_student_photos')
      .select('image_data')
      .eq('student_id', req.params.id)
      .maybeSingle()
    if (error) throw error
    res.json({ data: data?.image_data || null, error: null })
  } catch (err) {
    next(err)
  }
})

router.put('/:id/photo', async (req, res, next) => {
  try {
    if (!canEditEducation(req.user.role)) {
      return res.status(403).json({ data: null, error: 'Only the Center Head can update student photos.' })
    }
    const supabase = getSupabaseAdmin()
    const { data: student } = await supabase
      .from('education_students')
      .select('id, center_id')
      .eq('id', req.params.id)
      .maybeSingle()
    if (!student || (req.user.role === 'head' && student.center_id !== req.user.center_id)) {
      return res.status(404).json({ data: null, error: 'Student not found.' })
    }

    const imageData = req.body?.imageData || null
    if (!imageData) {
      const { error } = await supabase
        .from('education_student_photos')
        .delete()
        .eq('student_id', req.params.id)
      if (error) throw error
      return res.json({ data: null, error: null })
    }

    const { error } = await supabase
      .from('education_student_photos')
      .upsert(
        { student_id: req.params.id, image_data: imageData, updated_at: new Date().toISOString() },
        { onConflict: 'student_id' }
      )
    if (error) throw error
    res.json({ data: imageData, error: null })
  } catch (err) {
    next(err)
  }
})

export default router
