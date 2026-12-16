import { Router } from 'express'
import { canAccessEducation, canEditEducation } from '../config/roles.js'
import { getSupabaseAdmin } from '../config/supabase.js'
import { requireAuth } from '../middleware/auth.js'
import { sensitiveLimiter } from '../middleware/rateLimit.js'
import { logActivity } from '../services/activityService.js'
import { purgeDeletedRecord, restoreDeletedRecord } from '../services/deletedService.js'
import { computeEducationStats, hydrateEducationStudent } from '../utils/education.js'
import { decryptSensitive, encryptSensitive, hashSensitive, stripEncryptedColumns } from '../utils/crypto.js'
import { cleanObject, generateId, pickFields } from '../utils/format.js'
import {
  buildRandomPhotoPath,
  createSignedPhotoUrl,
  createSignedPhotoUrls,
  decodeAndProcessPassportPhoto,
  STUDENT_PHOTOS_BUCKET
} from '../utils/photoStorage.js'
import { digitsOnly, isMaskedAadhar, isSafeId, maskAadhar } from '../utils/validators.js'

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
  'overall_performance_remarks',
  'guardian_consent_given', 'guardian_consent_date', 'consent_recorded_by'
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

function maskEducationStudent(row) {
  const hydrated = hydrateEducationStudent(row)
  if (!hydrated) return null
  const rawAadhaar = decryptSensitive(hydrated.aadhaar_enc, hydrated.aadhaar_number, hydrated.id_key_version)
  return stripEncryptedColumns({
    ...hydrated,
    aadhaar_number: maskAadhar(rawAadhaar)
  })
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

    let rows = (data || []).map(maskEducationStudent)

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

async function findEducationDuplicates(user, { center_id, gr_no, aadhaar_number, excludeId } = {}) {
  const centerId = user.role === 'head' ? user.center_id : center_id
  const grNo = String(gr_no || '').trim().toLowerCase()
  const aadhaarRaw = String(aadhaar_number || '').trim()
  const aadhaar = isMaskedAadhar(aadhaarRaw) ? '' : digitsOnly(aadhaarRaw)
  const supabase = getSupabaseAdmin()

  let grMatch = null
  if (grNo && centerId) {
    const { data: grRows, error: grErr } = await supabase
      .from('education_students')
      .select('id, gr_no, student_name')
      .eq('center_id', centerId)
      .is('deleted_at', null)
    if (grErr) throw grErr
    const grHit = (grRows || []).find(
      s => s.id !== (excludeId || null) && String(s.gr_no || '').trim().toLowerCase() === grNo
    )
    if (grHit) {
      grMatch = { id: grHit.id, student_name: grHit.student_name, gr_no: grHit.gr_no, sameCenter: true }
    }
  }

  let aadhaarMatch = null
  if (aadhaar) {
    const targetHash = hashSensitive(aadhaar, 'aadhaar')
    const { data: hashHits, error: hErr } = await supabase
      .from('education_students')
      .select('id, center_id, student_name')
      .eq('aadhaar_hash', targetHash)
      .is('deleted_at', null)
    if (hErr) throw hErr

    let aadhaarHit = (hashHits || []).find(s => s.id !== (excludeId || null)) || null

    // Fallback for legacy un-backfilled plaintext rows
    if (!aadhaarHit) {
      const { data: legacyHits, error: lErr } = await supabase
        .from('education_students')
        .select('id, center_id, student_name, aadhaar_number')
        .is('aadhaar_hash', null)
        .is('deleted_at', null)
        .not('aadhaar_number', 'is', null)
      if (lErr) throw lErr
      aadhaarHit = (legacyHits || []).find(
        s => s.id !== (excludeId || null) && digitsOnly(s.aadhaar_number) === aadhaar
      ) || null
    }

    if (aadhaarHit) {
      const isOtherCenter = user.role === 'head'
        ? aadhaarHit.center_id !== user.center_id
        : Boolean(centerId && aadhaarHit.center_id !== centerId)
      aadhaarMatch = isOtherCenter
        ? { otherCenter: true, message: 'A record with this identifier already exists in another center' }
        : { id: aadhaarHit.id, student_name: aadhaarHit.student_name, sameCenter: true }
    }
  }

  return { grMatch, aadhaarMatch }
}

router.get('/duplicates', (req, res) => {
  res.status(410).json({ data: null, error: 'Gone. Use POST /api/education/duplicates instead.' })
})

router.post('/duplicates', async (req, res, next) => {
  try {
    if (!canAccessEducation(req.user.role)) {
      return res.status(403).json({ data: null, error: 'Permission denied.' })
    }
    const data = await findEducationDuplicates(req.user, req.body)
    res.json({ data, error: null })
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
      .select('student_id, storage_path, image_data')
      .in('student_id', ids)
    if (phErr) throw phErr

    const map = await createSignedPhotoUrls(supabase, photos || [])
    res.json({ data: map, error: null })
  } catch (err) {
    next(err)
  }
})

router.get('/:id/sensitive', sensitiveLimiter, async (req, res, next) => {
  try {
    if (!canAccessEducation(req.user.role)) {
      return res.status(403).json({ data: null, error: 'You do not have permission to view sensitive fields.' })
    }
    if (!isSafeId(req.params.id)) {
      return res.status(400).json({ data: null, error: 'Invalid student ID.' })
    }
    const supabase = getSupabaseAdmin()
    const { data, error } = await supabase
      .from('education_students')
      .select('id, center_id, aadhaar_id_type, aadhaar_number, aadhaar_enc, id_key_version')
      .eq('id', req.params.id)
      .is('deleted_at', null)
      .maybeSingle()
    if (error) throw error
    if (!data) return res.status(404).json({ data: null, error: 'Not found' })
    if (req.user.role === 'head' && data.center_id !== req.user.center_id) {
      return res.status(403).json({ data: null, error: 'Forbidden.' })
    }

    await logActivity({
      user: req.user,
      module: 'Education',
      action: 'view',
      record_type: 'education_student',
      record_id: data.id,
      details: 'Viewed sensitive fields'
    })

    res.json({
      data: {
        id: data.id,
        aadhaar_id_type: data.aadhaar_id_type || null,
        aadhaar_number: decryptSensitive(data.aadhaar_enc, data.aadhaar_number, data.id_key_version)
      },
      error: null
    })
  } catch (err) {
    next(err)
  }
})

router.get('/:id', async (req, res, next) => {
  try {
    if (!canAccessEducation(req.user.role)) {
      return res.status(404).json({ data: null, error: 'Not found' })
    }
    if (!isSafeId(req.params.id)) {
      return res.status(400).json({ data: null, error: 'Invalid student ID.' })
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
    res.json({ data: maskEducationStudent(data), error: null })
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
    if (isMaskedAadhar(clean.aadhaar_number)) {
      return res.status(400).json({ data: null, error: 'Enter full ID / Aadhaar number.' })
    }
    if (clean.guardian_consent_given !== undefined) {
      clean.guardian_consent_given = Boolean(clean.guardian_consent_given)
    }
    if (!isDraft && !clean.student_name) {
      return res.status(400).json({ data: null, error: 'Student name is required.' })
    }
    if (!isDraft && !clean.guardian_consent_given) {
      return res.status(400).json({ data: null, error: 'Guardian consent confirmation is required.' })
    }

    const centerId = req.user.center_id || clean.center_id
    if (!centerId) return res.status(400).json({ data: null, error: 'Center is required.' })

    const supabase = getSupabaseAdmin()
    const sr_no = await computeNextSrNo(supabase, centerId)
    const now = new Date().toISOString()

    if (clean.guardian_consent_given) {
      clean.guardian_consent_date = clean.guardian_consent_date || now.slice(0, 10)
      clean.consent_recorded_by = clean.consent_recorded_by || req.user.full_name || 'Center Head'
    } else {
      clean.guardian_consent_given = false
      clean.guardian_consent_date = null
      clean.consent_recorded_by = null
    }

    const rawAadhaar = clean.aadhaar_id_type === 'Not available' ? null : digitsOnly(clean.aadhaar_number)
    const encAadhaar = rawAadhaar
      ? encryptSensitive(rawAadhaar, 'aadhaar')
      : { encrypted: null, hash: null, keyVersion: 1 }

    const rec = {
      ...clean,
      aadhaar_number: null,
      aadhaar_enc: encAadhaar.encrypted,
      aadhaar_hash: encAadhaar.hash,
      id_key_version: encAadhaar.keyVersion,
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
      fields: Object.keys(clean),
      details: isDraft
        ? `Saved education draft (${inserted.id})`
        : `Added education student (${inserted.class_selected || 'Unassigned'})`
    })

    res.status(201).json({ data: maskEducationStudent(inserted), error: null })
  } catch (err) {
    next(err)
  }
})

router.patch('/:id', async (req, res, next) => {
  try {
    if (!canEditEducation(req.user.role)) {
      return res.status(403).json({ data: null, error: 'Only the Center Head can add or edit students.' })
    }
    if (!isSafeId(req.params.id)) {
      return res.status(400).json({ data: null, error: 'Invalid student ID.' })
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
    if (isMaskedAadhar(clean.aadhaar_number)) {
      delete clean.aadhaar_number
    } else if (clean.aadhaar_id_type === 'Not available') {
      clean.aadhaar_number = null
      clean.aadhaar_enc = null
      clean.aadhaar_hash = null
    } else if (Object.prototype.hasOwnProperty.call(clean, 'aadhaar_number')) {
      const digits = digitsOnly(clean.aadhaar_number)
      if (!digits) {
        clean.aadhaar_number = null
        clean.aadhaar_enc = null
        clean.aadhaar_hash = null
      } else {
        const encAadhaar = encryptSensitive(digits, 'aadhaar')
        clean.aadhaar_number = null
        clean.aadhaar_enc = encAadhaar.encrypted
        clean.aadhaar_hash = encAadhaar.hash
        clean.id_key_version = encAadhaar.keyVersion
      }
    }
    if (clean.guardian_consent_given !== undefined) {
      clean.guardian_consent_given = Boolean(clean.guardian_consent_given)
      if (clean.guardian_consent_given) {
        clean.guardian_consent_date = clean.guardian_consent_date || cur.guardian_consent_date || new Date().toISOString().slice(0, 10)
        clean.consent_recorded_by = clean.consent_recorded_by || cur.consent_recorded_by || req.user.full_name || 'Center Head'
      } else {
        clean.guardian_consent_date = null
        clean.consent_recorded_by = null
      }
    }
    const effectiveConsent =
      clean.guardian_consent_given !== undefined ? clean.guardian_consent_given : Boolean(cur.guardian_consent_given)
    if (!isDraft && !effectiveConsent) {
      return res.status(400).json({ data: null, error: 'Guardian consent confirmation is required.' })
    }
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
      fields: Object.keys(clean),
      details: isDraft
        ? `Saved education draft (${updated.id})`
        : `Updated education student (${computeEducationStats(updated).status})`
    })

    res.json({ data: maskEducationStudent(updated), error: null })
  } catch (err) {
    next(err)
  }
})

router.delete('/:id', async (req, res, next) => {
  try {
    if (!canEditEducation(req.user.role)) {
      return res.status(403).json({ data: null, error: 'Only the Center Head can delete students.' })
    }
    if (!isSafeId(req.params.id)) {
      return res.status(400).json({ data: null, error: 'Invalid student ID.' })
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
      details: `Deleted education student (${deleted.id})`
    })

    res.json({ data: maskEducationStudent(deleted), error: null })
  } catch (err) {
    next(err)
  }
})

router.post('/:id/restore', async (req, res, next) => {
  try {
    const result = await restoreDeletedRecord('education_student', req.params.id, req.user)
    if (result.error) return res.status(result.status || 400).json({ data: null, error: result.error })
    res.json({ data: maskEducationStudent(result.data), error: null })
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
    if (!isSafeId(req.params.id)) {
      return res.status(400).json({ data: null, error: 'Invalid student ID.' })
    }
    const supabase = getSupabaseAdmin()
    const { data: student } = await supabase
      .from('education_students')
      .select('id, center_id')
      .eq('id', req.params.id)
      .is('deleted_at', null)
      .maybeSingle()

    if (!student) {
      return res.status(404).json({ data: null, error: 'Student not found.' })
    }
    if (req.user.role === 'head' && student.center_id !== req.user.center_id) {
      return res.status(403).json({ data: null, error: 'Permission denied.' })
    }

    const { data, error } = await supabase
      .from('education_student_photos')
      .select('storage_path, image_data')
      .eq('student_id', req.params.id)
      .maybeSingle()
    if (error) throw error

    if (data?.storage_path) {
      const signedUrl = await createSignedPhotoUrl(supabase, data.storage_path)
      return res.json({ data: signedUrl, error: null })
    }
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
    if (!isSafeId(req.params.id)) {
      return res.status(400).json({ data: null, error: 'Invalid student ID.' })
    }
    const supabase = getSupabaseAdmin()
    const { data: student } = await supabase
      .from('education_students')
      .select('id, center_id')
      .eq('id', req.params.id)
      .is('deleted_at', null)
      .maybeSingle()
    if (!student || (req.user.role === 'head' && student.center_id !== req.user.center_id)) {
      return res.status(404).json({ data: null, error: 'Student not found.' })
    }

    const { data: existingPhoto } = await supabase
      .from('education_student_photos')
      .select('storage_path')
      .eq('student_id', req.params.id)
      .maybeSingle()

    const imageData = req.body?.imageData || null
    if (!imageData) {
      if (existingPhoto?.storage_path) {
        await supabase.storage.from(STUDENT_PHOTOS_BUCKET).remove([existingPhoto.storage_path])
      }
      const { error } = await supabase
        .from('education_student_photos')
        .delete()
        .eq('student_id', req.params.id)
      if (error) throw error
      return res.json({ data: null, error: null })
    }

    const processed = await decodeAndProcessPassportPhoto(imageData)
    if (processed.error) {
      return res.status(400).json({ data: null, error: processed.error })
    }

    const storagePath = buildRandomPhotoPath()
    const { error: upErr } = await supabase.storage
      .from(STUDENT_PHOTOS_BUCKET)
      .upload(storagePath, processed.buffer, {
        contentType: 'image/jpeg',
        upsert: false
      })
    if (upErr) throw upErr

    const { error: dbErr } = await supabase
      .from('education_student_photos')
      .upsert(
        {
          student_id: req.params.id,
          storage_path: storagePath,
          image_data: null,
          updated_at: new Date().toISOString()
        },
        { onConflict: 'student_id' }
      )
    if (dbErr) {
      await supabase.storage.from(STUDENT_PHOTOS_BUCKET).remove([storagePath])
      throw dbErr
    }

    if (existingPhoto?.storage_path && existingPhoto.storage_path !== storagePath) {
      await supabase.storage.from(STUDENT_PHOTOS_BUCKET).remove([existingPhoto.storage_path])
    }

    const signedUrl = await createSignedPhotoUrl(supabase, storagePath)
    res.json({ data: signedUrl, error: null })
  } catch (err) {
    next(err)
  }
})

export default router
