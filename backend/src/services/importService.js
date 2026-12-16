import { canImport } from '../config/roles.js'
import { getSupabaseAdmin } from '../config/supabase.js'
import {
  applyEnrollmentCalculations,
  applyPlacementCalculations,
  applyTrainingCalculations,
  calculateAge
} from '../utils/calculations.js'
import { computeEducationStats } from '../utils/education.js'
import { encryptSensitive, hashSensitive } from '../utils/crypto.js'
import { generateId, pickFields } from '../utils/format.js'
import {
  ALLOWED_VALUES,
  digitsOnly,
  isValidAadhar,
  isValidEmail,
  isValidPan,
  isValidPincode,
  normalizeDate,
  normalizeDropdown,
  normalizeMarks,
  normalizeNumber,
  normalizePhone,
  normalizeRole,
  normalizeYesNo,
  safeUrl,
  sanitizeText
} from '../utils/importNormalizer.js'
import { logActivity } from './activityService.js'

const RATE_LIMIT_MAX_IMPORTS = 5
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000
const UNDO_WINDOW_MS = 24 * 60 * 60 * 1000

export const MODULE_TABLE = {
  mobilization: 'candidates',
  enrollment: 'enrollments',
  training: 'trainings',
  placement: 'placements',
  centers: 'centers',
  courses: 'courses',
  funders: 'funders',
  users: 'users',
  education: 'education_students'
}

export const MODULE_MAX_ROWS = {
  mobilization: 500,
  enrollment: 500,
  training: 500,
  placement: 500,
  centers: 500,
  courses: 500,
  funders: 500,
  users: 100,
  education: 500
}

export const MODULE_ALLOWS_UPDATE = new Set([
  'enrollment', 'training', 'placement', 'centers', 'courses', 'funders', 'users'
])

export const MODULE_FIELDS = {
  mobilization: [
    'center_code', 'mobilization_date', 'name', 'phone', 'whatsapp',
    'category', 'qualification', 'location', 'interest_type', 'course_interest',
    'interested_join', 'source', 'referred_by', 'remarks', 'remark2'
  ],
  enrollment: [
    'phone', 'funder', 'gender', 'dob', 'aadhar', 'pan',
    'whatsapp', 'email', 'location', 'address', 'qualification',
    'specialization', 'annual_income', 'guardian_occupation'
  ],
  training: [
    'enrollment_no', 'batch_no', 'status', 'drop_reason',
    'pre_marks', 'mid_marks', 'post_marks', 'certificate'
  ],
  placement: [
    'enrollment_no', 'status', 'company', 'designation', 'joining_date', 'salary',
    'fu1_date', 'fu1_remarks', 'fu2_date', 'fu2_remarks', 'fu3_date', 'fu3_remarks',
    'evidence_proof', 'evidence_link'
  ],
  centers: [
    'name', 'code', 'address', 'city', 'district', 'state',
    'pincode', 'phone', 'email', 'status', 'center_head_email'
  ],
  courses: ['name', 'code', 'duration', 'description', 'status'],
  funders: ['name', 'contact_person', 'phone', 'email', 'status'],
  users: ['full_name', 'email', 'phone', 'role', 'center_code', 'status'],
  education: [
    'school_no', 'gr_no', 'application_date', 'class_selected',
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
}

const MAX_TEXT_LEN = {
  default: 120,
  name: 100,
  full_name: 100,
  student_name: 80,
  school_no: 20,
  gr_no: 20,
  code: 30,
  batch_no: 30,
  address: 250,
  present_address: 250,
  permanent_address: 250,
  remarks: 500,
  remark2: 500,
  drop_reason: 500,
  fu1_remarks: 500,
  fu2_remarks: 500,
  fu3_remarks: 500,
  pre_teacher_remarks: 500,
  post_teacher_remarks: 500,
  overall_performance_remarks: 1000,
  description: 1000,
  evidence_link: 500,
  email: 120
}

function checkTextLen(obj, errors) {
  for (const [k, v] of Object.entries(obj)) {
    if (typeof v !== 'string') continue
    const maxLen = MAX_TEXT_LEN[k] ?? MAX_TEXT_LEN.default
    if (v.length > maxLen) {
      errors.push(`${k} exceeds maximum length of ${maxLen} characters.`)
    }
  }
}

async function checkRateLimit(supabase, userId) {
  const cutoff = new Date(Date.now() - RATE_LIMIT_WINDOW_MS).toISOString()
  const { count, error } = await supabase
    .from('import_batches')
    .select('id', { count: 'exact', head: true })
    .eq('created_by', userId)
    .gte('created_at', cutoff)
  if (error) throw error
  if ((count || 0) >= RATE_LIMIT_MAX_IMPORTS) {
    return 'Rate limit exceeded: maximum 5 imports per user per 10 minutes. Please wait before trying again.'
  }
  return null
}

async function loadContextData(supabase, module, user) {
  const ctx = {}
  if (['mobilization', 'users', 'centers'].includes(module)) {
    const { data, error } = await supabase.from('centers').select('*').is('deleted_at', null)
    if (error) throw error
    ctx.centers = data || []
  }
  if (module === 'mobilization') {
    const [coRes, cRes] = await Promise.all([
      supabase.from('courses').select('*').is('deleted_at', null),
      supabase.from('candidates').select('id, phone, center_id').is('deleted_at', null)
    ])
    if (coRes.error) throw coRes.error
    if (cRes.error) throw cRes.error
    ctx.courses = coRes.data || []
    ctx.candidates = cRes.data || []
  } else if (module === 'courses') {
    const { data, error } = await supabase.from('courses').select('*').is('deleted_at', null)
    if (error) throw error
    ctx.courses = data || []
  } else if (module === 'funders') {
    const { data, error } = await supabase.from('funders').select('*').is('deleted_at', null)
    if (error) throw error
    ctx.funders = data || []
  } else if (module === 'users' || module === 'centers') {
    const { data, error } = await supabase
      .from('users')
      .select('id, full_name, email, role, status')
      .is('deleted_at', null)
    if (error) throw error
    ctx.users = data || []
  } else if (module === 'enrollment') {
    const [cRes, eRes, fRes] = await Promise.all([
      supabase.from('candidates').select('*').is('deleted_at', null),
      supabase.from('enrollments').select('*').is('deleted_at', null),
      supabase.from('funders').select('*').is('deleted_at', null)
    ])
    if (cRes.error) throw cRes.error
    if (eRes.error) throw eRes.error
    if (fRes.error) throw fRes.error
    ctx.candidates = user.role === 'head'
      ? (cRes.data || []).filter(c => c.center_id === user.center_id)
      : (cRes.data || [])
    ctx.enrollments = eRes.data || []
    ctx.totalEnrollmentCount = (await supabase.from('enrollments').select('id', { count: 'exact', head: true })).count || 0
    ctx.funders = fRes.data || []
  } else if (module === 'training') {
    const [cRes, eRes, bRes, tRes] = await Promise.all([
      supabase.from('candidates').select('id, center_id, name').is('deleted_at', null),
      supabase.from('enrollments').select('id, candidate_id, enrollment_no').is('deleted_at', null),
      supabase.from('batches').select('*').is('deleted_at', null),
      supabase.from('trainings').select('*').is('deleted_at', null)
    ])
    if (cRes.error) throw cRes.error
    if (eRes.error) throw eRes.error
    if (bRes.error) throw bRes.error
    if (tRes.error) throw tRes.error
    ctx.candidates = cRes.data || []
    ctx.enrollments = eRes.data || []
    ctx.batches = bRes.data || []
    ctx.trainings = tRes.data || []
  } else if (module === 'placement') {
    const [eRes, tRes, pRes] = await Promise.all([
      supabase.from('enrollments').select('id, candidate_id, enrollment_no').is('deleted_at', null),
      supabase.from('trainings').select('id, candidate_id, status').is('deleted_at', null),
      supabase.from('placements').select('*').is('deleted_at', null)
    ])
    if (eRes.error) throw eRes.error
    if (tRes.error) throw tRes.error
    if (pRes.error) throw pRes.error
    ctx.enrollments = eRes.data || []
    ctx.trainings = tRes.data || []
    ctx.placements = pRes.data || []
  } else if (module === 'education') {
    const { data, error } = await supabase
      .from('education_students')
      .select('id, center_id, gr_no, aadhaar_number, aadhaar_hash, sr_no')
      .is('deleted_at', null)
    if (error) throw error
    const rows = data || []
    ctx.eduStudents = rows
    ctx.nextSrNo = rows
      .filter(r => r.center_id === user.center_id)
      .reduce((mx, r) => Math.max(mx, Number(r.sr_no) || 0), 0) + 1
  }
  return ctx
}

function resolveCenter(centers, centerCodeOrName) {
  const q = sanitizeText(centerCodeOrName).toLowerCase()
  if (!q) return null
  return centers.find(
    c => (c.code && c.code.toLowerCase() === q) || (c.name && c.name.toLowerCase() === q) || c.id.toLowerCase() === q
  ) || null
}

function processRow(module, rawRow, rowNum, user, options, ctx, seen, duplicateMode, batchId) {
  const errors = []
  const warnings = []
  const today = new Date().toISOString().slice(0, 10)
  const allowedSet = new Set(MODULE_FIELDS[module])

  if (!rawRow || typeof rawRow !== 'object' || Array.isArray(rawRow)) {
    return { row: rowNum, status: 'error', errors: ['Invalid row object.'], warnings: [] }
  }

  const extraKeys = Object.keys(rawRow).filter(k => !allowedSet.has(k))
  if (extraKeys.length) {
    errors.push(`Unexpected field(s): ${extraKeys.join(', ')}`)
    return { row: rowNum, status: 'error', errors, warnings }
  }

  const picked = pickFields(rawRow, MODULE_FIELDS[module])
  const now = new Date().toISOString()

  if (module === 'mobilization') {
    const rec = {}
    for (const k of ['name', 'location', 'referred_by', 'remarks', 'remark2']) {
      if (picked[k] != null) rec[k] = sanitizeText(picked[k])
    }
    checkTextLen(rec, errors)

    if (!rec.name) errors.push('Candidate Name is required.')

    const ph = normalizePhone(picked.phone)
    if (ph.error) errors.push(ph.error)
    else if (!ph.value) errors.push('Contact No. is required.')
    else rec.phone = ph.value

    if (picked.whatsapp != null && sanitizeText(picked.whatsapp) !== '') {
      const wa = normalizePhone(picked.whatsapp)
      if (wa.error) errors.push(`WhatsApp: ${wa.error}`)
      else rec.whatsapp = wa.value
    }

    const mobDate = normalizeDate(picked.mobilization_date)
    if (mobDate.error) errors.push(`Mobilization Date: ${mobDate.error}`)
    else rec.mobilization_date = mobDate.value || today

    if (picked.category) {
      const c = normalizeDropdown(picked.category, ALLOWED_VALUES.categories)
      if (c.error) errors.push(`Category: ${c.error}`)
      else rec.category = c.value
    }
    if (picked.qualification) {
      const q = normalizeDropdown(picked.qualification, ALLOWED_VALUES.qualifications)
      if (q.error) errors.push(`Qualification: ${q.error}`)
      else rec.qualification = q.value
    }
    if (picked.interest_type) {
      const it = normalizeDropdown(picked.interest_type, ALLOWED_VALUES.interestTypes)
      if (it.error) errors.push(`Interest Type: ${it.error}`)
      else rec.interest_type = it.value
    }
    if (picked.source) {
      const src = normalizeDropdown(picked.source, ALLOWED_VALUES.sources)
      if (src.error) errors.push(`Source: ${src.error}`)
      else rec.source = src.value
    }
    if (picked.interested_join != null && sanitizeText(picked.interested_join) !== '') {
      const yn = normalizeYesNo(picked.interested_join)
      if (yn.error) errors.push(`Interested to Join: ${yn.error}`)
      else rec.interested_join = yn.value
    } else {
      rec.interested_join = 'Yes'
    }

    if (picked.course_interest) {
      const activeCourses = ctx.courses.filter(c => c.status !== 'Inactive').map(c => c.name)
      const co = normalizeDropdown(picked.course_interest, activeCourses)
      if (co.error) errors.push(`Course: ${co.error}`)
      else rec.course_interest = co.value
    }

    let centerId = null
    if (user.role === 'head') {
      centerId = user.center_id
    } else {
      if (picked.center_code) {
        const hit = resolveCenter(ctx.centers.filter(c => c.status !== 'Inactive'), picked.center_code)
        if (!hit) errors.push(`Center "${sanitizeText(picked.center_code)}" not found or Inactive.`)
        else centerId = hit.id
      } else if (options.centerId) {
        const hit = ctx.centers.find(c => c.id === options.centerId && c.status !== 'Inactive')
        if (!hit) errors.push('Selected Center is invalid or Inactive.')
        else centerId = hit.id
      } else {
        errors.push('Center is required (select a center or map Center Code).')
      }
    }

    if (errors.length) return { row: rowNum, status: 'error', errors, warnings }

    const isDupFile = seen.phones.has(rec.phone)
    const isDupDb = ctx.candidates.some(c => c.phone === rec.phone)
    if (isDupFile || isDupDb) {
      return {
        row: rowNum,
        status: 'duplicate',
        action: 'skip',
        errors: [],
        warnings: [isDupFile ? 'Duplicate phone number within file (skipped).' : 'Phone number already exists (skipped).']
      }
    }
    seen.phones.add(rec.phone)

    return {
      row: rowNum,
      status: 'valid',
      action: 'insert',
      errors: [],
      warnings,
      record: {
        id: generateId(),
        ...rec,
        center_id: centerId,
        created_at: now,
        import_batch_id: batchId || null
      }
    }
  }

  if (module === 'enrollment') {
    const ph = normalizePhone(picked.phone)
    if (ph.error) errors.push(ph.error)
    else if (!ph.value) errors.push('Contact No. is required to match a mobilized candidate.')

    const candidate = ph.value ? ctx.candidates.find(c => c.phone === ph.value) : null
    if (ph.value && !candidate) {
      errors.push('No mobilized candidate found with this contact number in your scope.')
    } else if (candidate && candidate.interested_join !== 'Yes') {
      errors.push('Matched candidate is not marked Interested to Join = Yes.')
    }

    const rec = {
      phone: ph.value || null,
      address: sanitizeText(picked.address),
      location: picked.location ? sanitizeText(picked.location) : (candidate?.location || null),
      specialization: picked.specialization ? sanitizeText(picked.specialization) : null,
      guardian_occupation: picked.guardian_occupation ? sanitizeText(picked.guardian_occupation) : null
    }
    checkTextLen(rec, errors)

    if (!rec.address) errors.push('Address is required.')

    const dob = normalizeDate(picked.dob)
    if (dob.error) errors.push(`Date of Birth: ${dob.error}`)
    else if (!dob.value) errors.push('Date of Birth is required.')
    else if (dob.value > today) errors.push('Date of Birth cannot be in the future.')
    else rec.dob = dob.value

    const aadharDigits = digitsOnly(picked.aadhar)
    if (!aadharDigits) errors.push('Aadhar No. is required.')
    else if (!isValidAadhar(aadharDigits)) errors.push('Aadhar No. must be exactly 12 digits.')
    else rec.aadhar = aadharDigits

    if (picked.pan != null && sanitizeText(picked.pan) !== '') {
      const pan = sanitizeText(picked.pan).toUpperCase()
      if (!isValidPan(pan)) errors.push('PAN No. must match format ABCDE1234F.')
      else rec.pan = pan
    }

    if (picked.whatsapp != null && sanitizeText(picked.whatsapp) !== '') {
      const wa = normalizePhone(picked.whatsapp)
      if (wa.error) errors.push(`WhatsApp: ${wa.error}`)
      else rec.whatsapp = wa.value
    }

    if (picked.email != null && sanitizeText(picked.email) !== '') {
      const em = sanitizeText(picked.email).toLowerCase()
      if (!isValidEmail(em)) errors.push('Enter a valid email address.')
      else rec.email = em
    }

    if (picked.gender) {
      const g = normalizeDropdown(picked.gender, ALLOWED_VALUES.genders)
      if (g.error) errors.push(`Gender: ${g.error}`)
      else rec.gender = g.value
    }
    if (picked.qualification) {
      const q = normalizeDropdown(picked.qualification, ALLOWED_VALUES.qualifications)
      if (q.error) errors.push(`Qualification: ${q.error}`)
      else rec.qualification = q.value
    }
    if (picked.annual_income != null && sanitizeText(picked.annual_income) !== '') {
      const inc = normalizeNumber(picked.annual_income, { min: 0, label: 'Annual Income' })
      if (inc.error) errors.push(inc.error)
      else rec.annual_income = inc.value
    }
    if (picked.funder) {
      const fNames = ctx.funders.filter(f => f.status !== 'Inactive').map(f => f.name)
      const fHit = normalizeDropdown(picked.funder, fNames)
      if (fHit.error) errors.push(`Funder: ${fHit.error}`)
      else rec.funder_id = ctx.funders.find(f => f.name === fHit.value)?.id || null
    }

    if (errors.length) return { row: rowNum, status: 'error', errors, warnings }

    if (seen.phones.has(rec.phone) || seen.aadhars.has(rec.aadhar)) {
      return {
        row: rowNum,
        status: 'duplicate',
        action: 'skip',
        errors: [],
        warnings: ['Duplicate phone or Aadhaar within file (skipped).']
      }
    }

    const aadharHash = hashSensitive(rec.aadhar, 'aadhaar')
    const aadharOwner = ctx.enrollments.find(
      e => (e.aadhaar_hash ? e.aadhaar_hash === aadharHash : e.aadhar === rec.aadhar) && e.candidate_id !== candidate.id
    )
    if (aadharOwner) {
      return {
        row: rowNum,
        status: 'error',
        errors: ['Aadhar number is already registered to a different candidate.'],
        warnings
      }
    }

    seen.phones.add(rec.phone)
    seen.aadhars.add(rec.aadhar)

    const existing = ctx.enrollments.find(e => e.candidate_id === candidate.id)
    if (existing) {
      if (duplicateMode === 'update') {
        const computed = applyEnrollmentCalculations({ ...existing, ...rec })
        return {
          row: rowNum,
          status: warnings.length ? 'warning' : 'valid',
          action: 'update',
          existingId: existing.id,
          errors: [],
          warnings: [...warnings, 'Updates existing enrollment record.'],
          patch: {
            funder_id: computed.funder_id ?? null,
            gender: computed.gender ?? null,
            address: computed.address,
            location: computed.location ?? null,
            phone: computed.phone ?? null,
            whatsapp: computed.whatsapp ?? null,
            email: computed.email ?? null,
            aadhar: computed.aadhar,
            pan: computed.pan ?? null,
            qualification: computed.qualification ?? null,
            specialization: computed.specialization ?? null,
            dob: computed.dob,
            age: computed.age,
            age_category: computed.age_category,
            annual_income: computed.annual_income ?? null,
            guardian_occupation: computed.guardian_occupation ?? null
          }
        }
      }
      return {
        row: rowNum,
        status: 'duplicate',
        action: 'skip',
        errors: [],
        warnings: ['Candidate is already enrolled (skipped).']
      }
    }

    const calc = applyEnrollmentCalculations(
      { id: generateId(), ...rec, candidate_id: candidate.id, created_at: now, import_batch_id: batchId || null },
      ctx.totalEnrollmentCount + seen.newEnrollments
    )
    seen.newEnrollments += 1
    return { row: rowNum, status: 'valid', action: 'insert', errors: [], warnings, record: calc }
  }

  if (module === 'training') {
    const enrNo = sanitizeText(picked.enrollment_no)
    const batchNo = sanitizeText(picked.batch_no)
    if (!enrNo) errors.push('Enrollment No is required.')
    if (!batchNo) errors.push('Batch No is required.')

    const enr = enrNo ? ctx.enrollments.find(e => e.enrollment_no?.toLowerCase() === enrNo.toLowerCase()) : null
    if (enrNo && !enr) errors.push(`Enrollment "${enrNo}" not found.`)

    const candidate = enr ? ctx.candidates.find(c => c.id === enr.candidate_id) : null
    if (enr && !candidate) errors.push('Candidate record for enrollment not found.')
    if (candidate && user.role === 'head' && candidate.center_id !== user.center_id) {
      errors.push('Candidate belongs to a different center.')
    }

    const batch = batchNo ? ctx.batches.find(b => b.batch_no?.toLowerCase() === batchNo.toLowerCase()) : null
    if (batchNo && !batch) errors.push(`Batch "${batchNo}" not found.`)
    if (batch && candidate && batch.center_id !== candidate.center_id) {
      errors.push('Batch center does not match candidate center.')
    }
    if (batch && user.role === 'trainer' && batch.trainer_id !== user.id) {
      errors.push('You can only import training marks for your own assigned batches.')
    }

    const rec = {
      batch_id: batch?.id || null,
      status: 'Ongoing',
      drop_reason: picked.drop_reason ? sanitizeText(picked.drop_reason) : null,
      certificate: 'No'
    }
    checkTextLen({ drop_reason: rec.drop_reason || '' }, errors)

    if (picked.status) {
      const st = normalizeDropdown(picked.status, ALLOWED_VALUES.trainingStatuses)
      if (st.error) errors.push(`Status: ${st.error}`)
      else rec.status = st.value
    }
    if (rec.status === 'Dropped' && !rec.drop_reason) {
      errors.push('Drop Reason is required when Status is Dropped.')
    }

    for (const [k, label] of [['pre_marks', 'Pre Marks'], ['mid_marks', 'Mid Marks'], ['post_marks', 'Post Marks']]) {
      const m = normalizeMarks(picked[k], label)
      if (m.error) errors.push(m.error)
      else if (m.value != null) rec[k] = m.value
    }

    if (picked.certificate != null && sanitizeText(picked.certificate) !== '') {
      const cert = normalizeYesNo(picked.certificate)
      if (cert.error) errors.push(`Certificate: ${cert.error}`)
      else if (user.role === 'trainer' && cert.value === 'Yes') {
        warnings.push('Trainer cannot issue certificates; Certificate field ignored.')
      } else {
        rec.certificate = cert.value
      }
    }

    if (errors.length) return { row: rowNum, status: 'error', errors, warnings }

    if (seen.enrNos.has(enr.id)) {
      return { row: rowNum, status: 'duplicate', action: 'skip', errors: [], warnings: ['Duplicate Enrollment No in file (skipped).'] }
    }
    seen.enrNos.add(enr.id)

    const existing = ctx.trainings.find(t => t.candidate_id === candidate.id)
    if (existing) {
      if (user.role === 'trainer' && existing.batch_id && existing.batch_id !== batch.id) {
        return { row: rowNum, status: 'error', errors: ['Trainer cannot transfer students between batches.'], warnings }
      }
      if (duplicateMode === 'update') {
        const merged = applyTrainingCalculations({ ...existing, ...rec })
        return {
          row: rowNum,
          status: warnings.length ? 'warning' : 'valid',
          action: 'update',
          existingId: existing.id,
          errors: [],
          warnings: [...warnings, 'Updates existing training record.'],
          patch: {
            batch_id: user.role === 'trainer' ? existing.batch_id : merged.batch_id,
            status: merged.status,
            drop_reason: merged.drop_reason,
            pre_marks: merged.pre_marks,
            mid_marks: merged.mid_marks,
            post_marks: merged.post_marks,
            total_marks: merged.total_marks,
            percentage: merged.percentage,
            grade: merged.grade,
            certificate: user.role === 'trainer' ? existing.certificate : merged.certificate
          }
        }
      }
      return { row: rowNum, status: 'duplicate', action: 'skip', errors: [], warnings: ['Training record already exists (skipped).'] }
    }

    if (user.role === 'trainer') {
      return { row: rowNum, status: 'error', errors: ['Trainers can only update existing training records in their assigned batches.'], warnings }
    }

    const calc = applyTrainingCalculations({
      id: generateId(),
      candidate_id: candidate.id,
      ...rec,
      created_at: now,
      import_batch_id: batchId || null
    })
    return { row: rowNum, status: warnings.length ? 'warning' : 'valid', action: 'insert', errors: [], warnings, record: calc }
  }

  if (module === 'placement') {
    const enrNo = sanitizeText(picked.enrollment_no)
    if (!enrNo) errors.push('Enrollment No is required.')

    const enr = enrNo ? ctx.enrollments.find(e => e.enrollment_no?.toLowerCase() === enrNo.toLowerCase()) : null
    if (enrNo && !enr) errors.push(`Enrollment "${enrNo}" not found.`)

    const tr = enr ? ctx.trainings.find(t => t.candidate_id === enr.candidate_id) : null
    if (enr && (!tr || tr.status !== 'Completed')) {
      errors.push('Placement is allowed only for candidates whose training status is Completed.')
    }

    const rec = {
      status: 'Placed',
      company: picked.company ? sanitizeText(picked.company) : null,
      designation: picked.designation ? sanitizeText(picked.designation) : null,
      fu1_remarks: picked.fu1_remarks ? sanitizeText(picked.fu1_remarks) : null,
      fu2_remarks: picked.fu2_remarks ? sanitizeText(picked.fu2_remarks) : null,
      fu3_remarks: picked.fu3_remarks ? sanitizeText(picked.fu3_remarks) : null
    }
    checkTextLen(rec, errors)

    if (picked.status) {
      const st = normalizeDropdown(picked.status, ALLOWED_VALUES.placementStatuses)
      if (st.error) errors.push(`Status: ${st.error}`)
      else rec.status = st.value
    }

    for (const [dk, label] of [
      ['joining_date', 'Joining Date'],
      ['fu1_date', 'Follow-up 1 Date'],
      ['fu2_date', 'Follow-up 2 Date'],
      ['fu3_date', 'Follow-up 3 Date']
    ]) {
      const d = normalizeDate(picked[dk])
      if (d.error) errors.push(`${label}: ${d.error}`)
      else rec[dk] = d.value
    }

    if (picked.salary != null && sanitizeText(picked.salary) !== '') {
      const sal = normalizeNumber(picked.salary, { min: 0, label: 'Salary' })
      if (sal.error) errors.push(sal.error)
      else rec.salary = sal.value
    }
    if (picked.evidence_proof) {
      const ep = normalizeDropdown(picked.evidence_proof, ALLOWED_VALUES.evidenceProofs)
      if (ep.error) errors.push(`Evidence Proof: ${ep.error}`)
      else rec.evidence_proof = ep.value
    }
    if (picked.evidence_link != null && sanitizeText(picked.evidence_link) !== '') {
      const u = safeUrl(picked.evidence_link)
      if (!u) errors.push('Evidence Link must be a valid http:// or https:// URL.')
      else rec.evidence_link = u
    }

    if (errors.length) return { row: rowNum, status: 'error', errors, warnings }

    if (seen.enrNos.has(enr.id)) {
      return { row: rowNum, status: 'duplicate', action: 'skip', errors: [], warnings: ['Duplicate Enrollment No in file (skipped).'] }
    }
    seen.enrNos.add(enr.id)

    const existing = ctx.placements.find(p => p.candidate_id === enr.candidate_id)
    if (existing) {
      if (duplicateMode === 'update') {
        const merged = applyPlacementCalculations({ ...existing, ...rec })
        return {
          row: rowNum,
          status: 'valid',
          action: 'update',
          existingId: existing.id,
          errors: [],
          warnings: ['Updates existing placement record.'],
          patch: {
            status: merged.status,
            company: merged.company,
            designation: merged.designation,
            joining_date: merged.joining_date ?? null,
            joining_month: merged.joining_month ?? null,
            salary: merged.salary ?? null,
            fu1_date: merged.fu1_date ?? null,
            fu1_remarks: merged.fu1_remarks,
            fu2_date: merged.fu2_date ?? null,
            fu2_remarks: merged.fu2_remarks,
            fu3_date: merged.fu3_date ?? null,
            fu3_remarks: merged.fu3_remarks,
            evidence_proof: merged.evidence_proof ?? null,
            evidence_link: merged.evidence_link ?? null
          }
        }
      }
      return { row: rowNum, status: 'duplicate', action: 'skip', errors: [], warnings: ['Placement record already exists (skipped).'] }
    }

    const calc = applyPlacementCalculations({
      id: generateId(),
      candidate_id: enr.candidate_id,
      ...rec,
      created_at: now,
      import_batch_id: batchId || null
    })
    return { row: rowNum, status: 'valid', action: 'insert', errors: [], warnings, record: calc }
  }

  if (module === 'centers') {
    const rec = {
      name: sanitizeText(picked.name),
      code: sanitizeText(picked.code).toUpperCase(),
      address: sanitizeText(picked.address),
      city: picked.city ? sanitizeText(picked.city) : null,
      district: picked.district ? sanitizeText(picked.district) : null,
      state: picked.state ? sanitizeText(picked.state) : null,
      status: 'Active'
    }
    checkTextLen(rec, errors)
    if (!rec.name) errors.push('Center Name is required.')
    if (!rec.code) errors.push('Center Code is required.')
    if (!rec.address) errors.push('Address is required.')

    if (picked.pincode != null && sanitizeText(picked.pincode) !== '') {
      const pin = digitsOnly(picked.pincode)
      if (!isValidPincode(pin)) errors.push('Pincode must be 6 digits.')
      else rec.pincode = pin
    }
    if (picked.phone != null && sanitizeText(picked.phone) !== '') {
      const ph = normalizePhone(picked.phone)
      if (ph.error) errors.push(ph.error)
      else rec.phone = ph.value
    }
    if (picked.email != null && sanitizeText(picked.email) !== '') {
      const em = sanitizeText(picked.email).toLowerCase()
      if (!isValidEmail(em)) errors.push('Enter a valid email address.')
      else rec.email = em
    }
    if (picked.status) {
      const st = normalizeDropdown(picked.status, ALLOWED_VALUES.entityStatuses)
      if (st.error) errors.push(`Status: ${st.error}`)
      else rec.status = st.value
    }

    if (errors.length) return { row: rowNum, status: 'error', errors, warnings }

    const key = rec.code.toLowerCase()
    if (seen.codes.has(key) || seen.names.has(rec.name.toLowerCase())) {
      return { row: rowNum, status: 'duplicate', action: 'skip', errors: [], warnings: ['Duplicate center name or code within file (skipped).'] }
    }
    seen.codes.add(key)
    seen.names.add(rec.name.toLowerCase())

    const existing = ctx.centers.find(c => (c.code && c.code.toLowerCase() === key) || c.name.toLowerCase() === rec.name.toLowerCase())
    if (existing) {
      if (duplicateMode === 'update') {
        return { row: rowNum, status: 'valid', action: 'update', existingId: existing.id, errors: [], warnings: ['Updates existing center.'], patch: rec }
      }
      return { row: rowNum, status: 'duplicate', action: 'skip', errors: [], warnings: ['Center already exists (skipped).'] }
    }

    return {
      row: rowNum,
      status: 'valid',
      action: 'insert',
      errors: [],
      warnings,
      record: { id: generateId(), ...rec, created_at: now, import_batch_id: batchId || null }
    }
  }

  if (module === 'courses') {
    const rec = {
      name: sanitizeText(picked.name),
      code: picked.code ? sanitizeText(picked.code).toUpperCase() : null,
      description: picked.description ? sanitizeText(picked.description) : null,
      status: 'Active'
    }
    checkTextLen(rec, errors)
    if (!rec.name) errors.push('Course Name is required.')
    if (picked.duration != null && sanitizeText(picked.duration) !== '') {
      const dur = normalizeNumber(picked.duration, { min: 0, integer: true, label: 'Duration' })
      if (dur.error) errors.push(dur.error)
      else rec.duration = dur.value
    }
    if (picked.status) {
      const st = normalizeDropdown(picked.status, ALLOWED_VALUES.entityStatuses)
      if (st.error) errors.push(`Status: ${st.error}`)
      else rec.status = st.value
    }
    if (errors.length) return { row: rowNum, status: 'error', errors, warnings }

    const nKey = rec.name.toLowerCase()
    const cKey = rec.code ? rec.code.toLowerCase() : null
    if (seen.names.has(nKey) || (cKey && seen.codes.has(cKey))) {
      return { row: rowNum, status: 'duplicate', action: 'skip', errors: [], warnings: ['Duplicate course within file (skipped).'] }
    }
    seen.names.add(nKey)
    if (cKey) seen.codes.add(cKey)

    const existing = ctx.courses.find(c => c.name.toLowerCase() === nKey || (cKey && c.code?.toLowerCase() === cKey))
    if (existing) {
      if (duplicateMode === 'update') {
        return { row: rowNum, status: 'valid', action: 'update', existingId: existing.id, errors: [], warnings: ['Updates existing course.'], patch: rec }
      }
      return { row: rowNum, status: 'duplicate', action: 'skip', errors: [], warnings: ['Course already exists (skipped).'] }
    }

    return {
      row: rowNum,
      status: 'valid',
      action: 'insert',
      errors: [],
      warnings,
      record: { id: generateId(), ...rec, created_at: now, import_batch_id: batchId || null }
    }
  }

  if (module === 'funders') {
    const rec = {
      name: sanitizeText(picked.name),
      contact_person: picked.contact_person ? sanitizeText(picked.contact_person) : null,
      status: 'Active'
    }
    checkTextLen(rec, errors)
    if (!rec.name) errors.push('Funder Name is required.')
    if (picked.phone != null && sanitizeText(picked.phone) !== '') {
      const ph = normalizePhone(picked.phone)
      if (ph.error) errors.push(ph.error)
      else rec.phone = ph.value
    }
    if (picked.email != null && sanitizeText(picked.email) !== '') {
      const em = sanitizeText(picked.email).toLowerCase()
      if (!isValidEmail(em)) errors.push('Enter a valid email address.')
      else rec.email = em
    }
    if (picked.status) {
      const st = normalizeDropdown(picked.status, ALLOWED_VALUES.entityStatuses)
      if (st.error) errors.push(`Status: ${st.error}`)
      else rec.status = st.value
    }
    if (errors.length) return { row: rowNum, status: 'error', errors, warnings }

    const nKey = rec.name.toLowerCase()
    if (seen.names.has(nKey)) {
      return { row: rowNum, status: 'duplicate', action: 'skip', errors: [], warnings: ['Duplicate funder within file (skipped).'] }
    }
    seen.names.add(nKey)

    const existing = ctx.funders.find(f => f.name.toLowerCase() === nKey)
    if (existing) {
      if (duplicateMode === 'update') {
        return { row: rowNum, status: 'valid', action: 'update', existingId: existing.id, errors: [], warnings: ['Updates existing funder.'], patch: rec }
      }
      return { row: rowNum, status: 'duplicate', action: 'skip', errors: [], warnings: ['Funder already exists (skipped).'] }
    }

    return {
      row: rowNum,
      status: 'valid',
      action: 'insert',
      errors: [],
      warnings,
      record: { id: generateId(), ...rec, created_at: now, import_batch_id: batchId || null }
    }
  }

  if (module === 'users') {
    const rec = {
      full_name: sanitizeText(picked.full_name),
      email: sanitizeText(picked.email).toLowerCase(),
      status: 'Active'
    }
    checkTextLen(rec, errors)
    if (!rec.full_name) errors.push('Full Name is required.')
    if (!rec.email) errors.push('Email is required for Google sign-in.')
    else if (!isValidEmail(rec.email)) errors.push('Enter a valid email address.')

    const roleNorm = normalizeRole(picked.role)
    if (roleNorm.error) errors.push(`Role: ${roleNorm.error}`)
    else if (!roleNorm.value) errors.push('Role is required.')
    else rec.role = roleNorm.value

    if (picked.phone != null && sanitizeText(picked.phone) !== '') {
      const ph = normalizePhone(picked.phone)
      if (ph.error) errors.push(ph.error)
      else rec.phone = ph.value
    }
    if (picked.status) {
      const st = normalizeDropdown(picked.status, ALLOWED_VALUES.entityStatuses)
      if (st.error) errors.push(`Status: ${st.error}`)
      else rec.status = st.value
    }

    if (rec.role === 'head' || rec.role === 'trainer') {
      const centerHit = resolveCenter(ctx.centers.filter(c => c.status !== 'Inactive'), picked.center_code)
      if (!centerHit) errors.push('Valid active Center Code is required for Center Head and Trainer.')
      else rec.center_id = centerHit.id
    } else if (picked.center_code) {
      const centerHit = resolveCenter(ctx.centers, picked.center_code)
      if (centerHit) rec.center_id = centerHit.id
      else warnings.push('Center Code not matched; left empty for this role.')
    } else {
      rec.center_id = null
    }

    if (errors.length) return { row: rowNum, status: 'error', errors, warnings }

    if (seen.emails.has(rec.email)) {
      return { row: rowNum, status: 'duplicate', action: 'skip', errors: [], warnings: ['Duplicate email within file (skipped).'] }
    }
    seen.emails.add(rec.email)

    const existing = ctx.users.find(u => u.email?.toLowerCase() === rec.email)
    if (existing) {
      if (duplicateMode === 'update') {
        return { row: rowNum, status: warnings.length ? 'warning' : 'valid', action: 'update', existingId: existing.id, errors: [], warnings: [...warnings, 'Updates existing user.'], patch: rec }
      }
      return { row: rowNum, status: 'duplicate', action: 'skip', errors: [], warnings: ['User email already exists (skipped).'] }
    }

    return {
      row: rowNum,
      status: warnings.length ? 'warning' : 'valid',
      action: 'insert',
      errors: [],
      warnings,
      record: { id: generateId(), ...rec, created_at: now, import_batch_id: batchId || null }
    }
  }

  if (module === 'education') {
    const rec = {
      center_id: user.center_id,
      school_no: picked.school_no ? sanitizeText(picked.school_no).toUpperCase() : null,
      gr_no: picked.gr_no ? sanitizeText(picked.gr_no).toUpperCase() : null,
      student_name: picked.student_name ? sanitizeText(picked.student_name) : null,
      place_of_birth: picked.place_of_birth ? sanitizeText(picked.place_of_birth) : null,
      religion_other: picked.religion_other ? sanitizeText(picked.religion_other) : null,
      present_address: picked.present_address ? sanitizeText(picked.present_address) : null,
      permanent_address: picked.permanent_address ? sanitizeText(picked.permanent_address) : null,
      state: picked.state ? sanitizeText(picked.state) : 'Maharashtra',
      district: picked.district ? sanitizeText(picked.district) : null,
      mother_name: picked.mother_name ? sanitizeText(picked.mother_name) : null,
      mother_occupation_other: picked.mother_occupation_other ? sanitizeText(picked.mother_occupation_other) : null,
      father_name: picked.father_name ? sanitizeText(picked.father_name) : null,
      father_occupation_other: picked.father_occupation_other ? sanitizeText(picked.father_occupation_other) : null,
      pre_teacher_remarks: picked.pre_teacher_remarks ? sanitizeText(picked.pre_teacher_remarks) : null,
      post_teacher_remarks: picked.post_teacher_remarks ? sanitizeText(picked.post_teacher_remarks) : null,
      overall_performance_remarks: picked.overall_performance_remarks ? sanitizeText(picked.overall_performance_remarks) : null
    }
    checkTextLen(rec, errors)

    if (!rec.student_name) errors.push('Student Name is required.')
    else if (!/^[A-Za-z ]+$/.test(rec.student_name)) errors.push('Student Name must use letters and spaces only.')

    if (rec.school_no && !/^[A-Za-z0-9-]+$/.test(rec.school_no)) errors.push('School No must use letters, digits, and hyphens only.')
    if (rec.gr_no && !/^[A-Za-z0-9-]+$/.test(rec.gr_no)) errors.push('GR No must use letters, digits, and hyphens only.')

    const appDate = normalizeDate(picked.application_date)
    if (appDate.error) errors.push(`Application Date: ${appDate.error}`)
    else if (appDate.value && appDate.value > today) errors.push('Application Date cannot be in the future.')
    else rec.application_date = appDate.value || today

    const dob = normalizeDate(picked.date_of_birth)
    if (dob.error) errors.push(`Date of Birth: ${dob.error}`)
    else if (dob.value) {
      if (dob.value > today) errors.push('Date of Birth cannot be in the future.')
      else {
        const age = calculateAge(dob.value)
        if (age == null || age < 2 || age > 25) errors.push('Student age must be between 2 and 25 years.')
        else rec.date_of_birth = dob.value
      }
    }

    if (picked.class_selected) {
      const cls = normalizeDropdown(picked.class_selected, ALLOWED_VALUES.eduClasses)
      if (cls.error) errors.push(`Class: ${cls.error}`)
      else rec.class_selected = cls.value
    }
    if (picked.gender) {
      const g = normalizeDropdown(picked.gender, ALLOWED_VALUES.genders)
      if (g.error) errors.push(`Gender: ${g.error}`)
      else rec.gender = g.value
    }
    if (picked.birth_certificate_available != null && sanitizeText(picked.birth_certificate_available) !== '') {
      const yn = normalizeYesNo(picked.birth_certificate_available)
      if (yn.error) errors.push(`Birth Certificate: ${yn.error}`)
      else rec.birth_certificate_available = yn.value
    }
    if (picked.caste_category) {
      const cc = normalizeDropdown(picked.caste_category, ALLOWED_VALUES.eduCastes)
      if (cc.error) errors.push(`Caste Category: ${cc.error}`)
      else rec.caste_category = cc.value
    }
    if (picked.religion) {
      const rel = normalizeDropdown(picked.religion, ALLOWED_VALUES.eduReligions)
      if (rel.error) errors.push(`Religion: ${rel.error}`)
      else rec.religion = rel.value
    }
    if (picked.aadhaar_id_type) {
      const at = normalizeDropdown(picked.aadhaar_id_type, ALLOWED_VALUES.eduAadhaarTypes)
      if (at.error) errors.push(`Aadhaar Status: ${at.error}`)
      else rec.aadhaar_id_type = at.value
    } else {
      rec.aadhaar_id_type = picked.aadhaar_number ? 'Aadhaar No' : 'Not available'
    }

    if (rec.aadhaar_id_type !== 'Not available' && picked.aadhaar_number != null && sanitizeText(picked.aadhaar_number) !== '') {
      const d = digitsOnly(picked.aadhaar_number)
      if (rec.aadhaar_id_type === 'Enrolment No' && (d.length < 14 || d.length > 28)) {
        errors.push('Enrolment No must be 14 to 28 digits.')
      } else if (rec.aadhaar_id_type === 'Aadhaar No' && d.length !== 12) {
        errors.push('Aadhaar number must be 12 digits.')
      } else {
        rec.aadhaar_number = d
      }
    }

    if (picked.disability_category) {
      const dc = normalizeDropdown(picked.disability_category, ALLOWED_VALUES.eduDisabilities)
      if (dc.error) errors.push(`Disability Category: ${dc.error}`)
      else rec.disability_category = dc.value
    }
    if (picked.disability_certificate_available != null && sanitizeText(picked.disability_certificate_available) !== '') {
      const yn = normalizeYesNo(picked.disability_certificate_available)
      if (yn.error) errors.push(`Disability Certificate: ${yn.error}`)
      else rec.disability_certificate_available = yn.value
    }

    if (picked.pincode != null && sanitizeText(picked.pincode) !== '') {
      const pin = digitsOnly(picked.pincode)
      if (!/^[1-9]\d{5}$/.test(pin)) errors.push('Pincode must be 6 digits and cannot start with 0.')
      else rec.pincode = pin
    }
    if (picked.contact_no != null && sanitizeText(picked.contact_no) !== '') {
      const ph = normalizePhone(picked.contact_no)
      if (ph.error || !/^[6-9]\d{9}$/.test(ph.value)) errors.push('Contact No must be a 10-digit mobile number starting with 6 to 9.')
      else rec.contact_no = ph.value
    }
    if (picked.alternate_contact_no != null && sanitizeText(picked.alternate_contact_no) !== '') {
      const ph = normalizePhone(picked.alternate_contact_no)
      if (ph.error || !/^[6-9]\d{9}$/.test(ph.value)) errors.push('Alternate Contact No must be a 10-digit mobile number starting with 6 to 9.')
      else if (ph.value === rec.contact_no) errors.push('Alternate Contact No must be different from Contact No.')
      else rec.alternate_contact_no = ph.value
    }
    if (picked.mother_occupation) {
      const mo = normalizeDropdown(picked.mother_occupation, ALLOWED_VALUES.eduMotherOcc)
      if (mo.error) errors.push(`Mother Occupation: ${mo.error}`)
      else rec.mother_occupation = mo.value
    }
    if (picked.father_occupation) {
      const fo = normalizeDropdown(picked.father_occupation, ALLOWED_VALUES.eduFatherOcc)
      if (fo.error) errors.push(`Father Occupation: ${fo.error}`)
      else rec.father_occupation = fo.value
    }
    if (picked.number_of_siblings != null && sanitizeText(picked.number_of_siblings) !== '') {
      const sib = normalizeNumber(picked.number_of_siblings, { min: 0, max: 15, integer: true, label: 'No of Siblings' })
      if (sib.error) errors.push(sib.error)
      else rec.number_of_siblings = sib.value
    }
    if (picked.siblings_going_to_school != null && sanitizeText(picked.siblings_going_to_school) !== '') {
      const yn = normalizeYesNo(picked.siblings_going_to_school)
      if (yn.error) errors.push(`Siblings Going to School: ${yn.error}`)
      else rec.siblings_going_to_school = yn.value
    }
    if (picked.family_monthly_income != null && sanitizeText(picked.family_monthly_income) !== '') {
      const inc = normalizeNumber(picked.family_monthly_income, { min: 0, integer: true, label: 'Family Monthly Income' })
      if (inc.error) errors.push(inc.error)
      else rec.family_monthly_income = inc.value
    }

    for (const prefix of ['pre', 'post']) {
      const tot = normalizeNumber(picked[`${prefix}_total_marks`], { min: 1, label: `${prefix} total marks` })
      const obt = normalizeNumber(picked[`${prefix}_obtained_marks`], { min: 0, label: `${prefix} obtained marks` })
      if (tot.error) errors.push(tot.error)
      else if (tot.value != null) rec[`${prefix}_total_marks`] = tot.value
      if (obt.error) errors.push(obt.error)
      else if (obt.value != null) {
        if (tot.value != null && obt.value > tot.value) errors.push(`${prefix} obtained marks cannot exceed total marks.`)
        else rec[`${prefix}_obtained_marks`] = obt.value
      }
      for (const sk of ['reading', 'writing', 'speaking', 'confidence', 'understanding', 'critical_thinking']) {
        const k = `${prefix}_${sk}`
        const lvl = normalizeNumber(picked[k], { min: 1, max: 5, integer: true, label: k })
        if (lvl.error) errors.push(lvl.error)
        else if (lvl.value != null) rec[k] = lvl.value
      }
    }

    if (errors.length) return { row: rowNum, status: 'error', errors, warnings }

    const grKey = rec.gr_no ? rec.gr_no.toLowerCase() : null
    const aadhaarKey = rec.aadhaar_number || null
    const aadhaarHash = aadhaarKey ? hashSensitive(aadhaarKey, 'aadhaar') : null
    const isDupGr = grKey && (seen.grNos.has(grKey) || ctx.eduStudents.some(s => s.center_id === user.center_id && s.gr_no?.toLowerCase() === grKey))
    const isDupAa = aadhaarKey && (seen.aadhars.has(aadhaarKey) || ctx.eduStudents.some(s => (s.aadhaar_hash ? s.aadhaar_hash === aadhaarHash : digitsOnly(s.aadhaar_number) === aadhaarKey)))
    if (isDupGr || isDupAa) {
      return { row: rowNum, status: 'duplicate', action: 'skip', errors: [], warnings: ['Duplicate GR No or Aadhaar (skipped).'] }
    }
    if (grKey) seen.grNos.add(grKey)
    if (aadhaarKey) seen.aadhars.add(aadhaarKey)

    const stats = computeEducationStats(rec)
    if (stats.status === 'Draft') warnings.push('Incomplete fields; saved as Draft.')
    else if (stats.status === 'Post-test pending') warnings.push('Saved as Post-test pending.')

    const sr_no = ctx.nextSrNo + seen.newEdu
    seen.newEdu += 1
    const consented = options.guardianConsentConfirmed === true

    return {
      row: rowNum,
      status: warnings.length ? 'warning' : 'valid',
      action: 'insert',
      errors: [],
      warnings,
      record: {
        id: generateId(),
        sr_no,
        ...rec,
        guardian_consent_given: consented,
        guardian_consent_date: consented ? today : null,
        consent_recorded_by: consented ? (user.full_name || 'Center Head') : null,
        created_by: user.full_name || 'Center Head',
        created_at: now,
        updated_at: now,
        import_batch_id: batchId || null
      }
    }
  }

  return { row: rowNum, status: 'error', errors: ['Unsupported import module.'], warnings: [] }
}

export async function runImport({ module, rows, mode = 'dry_run', options = {}, file_name = '', user }) {
  if (!MODULE_TABLE[module]) {
    return { error: 'Unsupported import module.', status: 400 }
  }
  if (!canImport(user.role, module)) {
    return { error: 'You do not have permission to import records for this module.', status: 403 }
  }
  if (!Array.isArray(rows) || rows.length === 0) {
    return { error: 'No rows provided for import.', status: 400 }
  }
  const maxRows = MODULE_MAX_ROWS[module] || 500
  if (rows.length > maxRows) {
    return { error: `Maximum ${maxRows} rows allowed for ${module} imports.`, status: 400 }
  }
  if (mode === 'commit') {
    if (module === 'education' && options.guardianConsentConfirmed !== true) {
      return { error: 'Guardian consent confirmation is required to import Education students.', status: 400 }
    }
    if (module === 'users' && options.googleSignInConfirmed !== true) {
      return { error: 'Google sign-in confirmation is required to import users.', status: 400 }
    }
  }

  const supabase = getSupabaseAdmin()
  const existingBatchId = options.batch_id || null

  if (!existingBatchId) {
    const rateErr = await checkRateLimit(supabase, user.id)
    if (rateErr) return { error: rateErr, status: 429 }
  } else {
    const { data: batch, error: bErr } = await supabase
      .from('import_batches')
      .select('*')
      .eq('id', existingBatchId)
      .maybeSingle()
    if (bErr) throw bErr
    if (!batch || batch.module !== module || (batch.created_by !== user.id && user.role !== 'admin')) {
      return { error: 'Invalid import batch reference.', status: 400 }
    }
    if (batch.total_rows + rows.length > maxRows) {
      return { error: `Import batch exceeds maximum of ${maxRows} rows.`, status: 400 }
    }
  }

  let batchId = existingBatchId
  if (mode === 'commit' && !batchId) {
    const cleanFileName = sanitizeText(file_name).slice(0, 120) || `${module}-import`
    const { data: createdBatch, error: insBatchErr } = await supabase
      .from('import_batches')
      .insert({
        id: 'imp' + generateId().slice(2),
        module,
        created_by: user.id,
        center_id: user.role === 'head' ? user.center_id : (options.centerId || null),
        file_name: cleanFileName,
        total_rows: 0,
        imported: 0,
        updated: 0,
        skipped: 0,
        failed: 0
      })
      .select('*')
      .single()
    if (insBatchErr) throw insBatchErr
    batchId = createdBatch.id
  }

  const ctx = await loadContextData(supabase, module, user)
  const seen = {
    phones: new Set(),
    aadhars: new Set(),
    enrNos: new Set(),
    codes: new Set(),
    names: new Set(),
    emails: new Set(),
    grNos: new Set(),
    newEnrollments: 0,
    newEdu: 0
  }

  const duplicateMode = MODULE_ALLOWS_UPDATE.has(module) && options.duplicateMode === 'update' ? 'update' : 'skip'
  const skipInvalid = options.skipInvalid !== false
  const rowOffset = Number(options.rowOffset || 0)

  const evaluated = rows.map((raw, idx) =>
    processRow(module, raw, rowOffset + idx + 1, user, options, ctx, seen, duplicateMode, batchId)
  )

  const totals = {
    total: evaluated.length,
    valid: evaluated.filter(r => r.status === 'valid').length,
    warnings: evaluated.filter(r => r.status === 'warning').length,
    errors: evaluated.filter(r => r.status === 'error').length,
    duplicates: evaluated.filter(r => r.status === 'duplicate').length,
    imported: 0,
    updated: 0,
    skipped: evaluated.filter(r => r.action === 'skip').length,
    failed: evaluated.filter(r => r.status === 'error').length
  }

  const failedRows = evaluated
    .filter(r => r.status === 'error')
    .map(r => ({ row: r.row, errors: r.errors.join('; ') }))

  if (mode === 'dry_run') {
    return {
      status: 200,
      data: {
        batch_id: null,
        results: evaluated.map(({ row, status, errors, warnings, action }) => ({ row, status, errors, warnings, action })),
        totals,
        failedRows
      }
    }
  }

  if (!skipInvalid && totals.errors > 0) {
    return { error: 'Import aborted because some rows contain validation errors.', status: 400 }
  }

  const prepareCommittedRow = rec => {
    if (module === 'enrollment') {
      const aEnc = encryptSensitive(rec.aadhar, 'aadhaar')
      const pEnc = rec.pan ? encryptSensitive(rec.pan, 'pan') : { encrypted: null, hash: null }
      return {
        ...rec,
        aadhar: null,
        pan: null,
        aadhaar_enc: aEnc.encrypted,
        aadhaar_hash: aEnc.hash,
        pan_enc: pEnc.encrypted,
        pan_hash: pEnc.hash,
        id_key_version: aEnc.keyVersion
      }
    }
    if (module === 'education') {
      const aEnc = rec.aadhaar_number ? encryptSensitive(rec.aadhaar_number, 'aadhaar') : { encrypted: null, hash: null, keyVersion: 1 }
      return {
        ...rec,
        aadhaar_number: null,
        aadhaar_enc: aEnc.encrypted,
        aadhaar_hash: aEnc.hash,
        id_key_version: aEnc.keyVersion
      }
    }
    return rec
  }

  const inserts = evaluated.filter(r => r.action === 'insert').map(r => prepareCommittedRow(r.record))
  const updates = evaluated
    .filter(r => r.action === 'update')
    .map(r => ({ id: r.existingId, patch: prepareCommittedRow(r.patch) }))

  let chunkError = null
  if (inserts.length > 0 || updates.length > 0) {
    const { error: rpcErr } = await supabase.rpc('exec_import_chunk', {
      p_table: MODULE_TABLE[module],
      p_inserts: inserts,
      p_updates: updates
    })
    if (rpcErr) {
      chunkError = 'Database transaction failed for this chunk; no rows in this chunk were saved.'
    }
  }

  const finalResults = evaluated.map(r => {
    if (chunkError && (r.action === 'insert' || r.action === 'update')) {
      return { row: r.row, status: 'failed', errors: [chunkError], warnings: r.warnings, id: null }
    }
    if (r.status === 'error') {
      return { row: r.row, status: 'failed', errors: r.errors, warnings: r.warnings, id: null }
    }
    return {
      row: r.row,
      status: r.action === 'insert' ? 'imported' : r.action === 'update' ? 'updated' : 'skipped',
      errors: r.errors,
      warnings: r.warnings,
      id: r.record?.id || r.existingId || null
    }
  })

  if (chunkError) {
    totals.imported = 0
    totals.updated = 0
    totals.failed += inserts.length + updates.length
    for (const r of finalResults) {
      if (r.status === 'failed' && !failedRows.some(f => f.row === r.row)) {
        failedRows.push({ row: r.row, errors: chunkError })
      }
    }
  } else {
    totals.imported = inserts.length
    totals.updated = updates.length
  }

  const { data: curBatch } = await supabase
    .from('import_batches')
    .select('total_rows, imported, updated, skipped, failed')
    .eq('id', batchId)
    .single()

  const aggTotals = {
    total_rows: (curBatch?.total_rows || 0) + totals.total,
    imported: (curBatch?.imported || 0) + totals.imported,
    updated: (curBatch?.updated || 0) + totals.updated,
    skipped: (curBatch?.skipped || 0) + totals.skipped,
    failed: (curBatch?.failed || 0) + totals.failed
  }

  await supabase.from('import_batches').update(aggTotals).eq('id', batchId)

  if (options.isLastChunk !== false) {
    await logActivity({
      user,
      module: module === 'education' ? 'Education' : 'Skill Development',
      action: 'create',
      record_type: 'import_batch',
      record_id: batchId,
      record_name: module,
      details: `Imported ${aggTotals.imported} records (updated ${aggTotals.updated}, skipped ${aggTotals.skipped}, failed ${aggTotals.failed})`
    })
  }

  return {
    status: 200,
    data: {
      batch_id: batchId,
      results: finalResults,
      totals,
      failedRows
    }
  }
}

export async function undoImportBatch({ batchId, user }) {
  const supabase = getSupabaseAdmin()
  const { data: batch, error: findErr } = await supabase
    .from('import_batches')
    .select('*')
    .eq('id', batchId)
    .maybeSingle()
  if (findErr) throw findErr
  if (!batch) return { error: 'Import batch not found.', status: 404 }

  if (batch.created_by !== user.id && user.role !== 'admin') {
    return { error: 'You do not have permission to undo this import.', status: 403 }
  }
  if (batch.undone_at) {
    return { error: 'This import has already been undone.', status: 400 }
  }
  if (Date.now() - new Date(batch.created_at).getTime() > UNDO_WINDOW_MS) {
    return { error: 'Undo window (24 hours) has expired for this import.', status: 400 }
  }

  const table = MODULE_TABLE[batch.module]
  if (!table) return { error: 'Unsupported import module.', status: 400 }

  const now = new Date().toISOString()
  const { data: deletedRows, error: delErr } = await supabase
    .from(table)
    .update({
      deleted_at: now,
      deleted_by: user.full_name || user.role || 'User'
    })
    .eq('import_batch_id', batch.id)
    .is('deleted_at', null)
    .select('id')
  if (delErr) throw delErr

  await supabase.from('import_batches').update({ undone_at: now }).eq('id', batch.id)

  const undoneCount = (deletedRows || []).length
  await logActivity({
    user,
    module: batch.module === 'education' ? 'Education' : 'Skill Development',
    action: 'delete',
    record_type: 'import_batch',
    record_id: batch.id,
    record_name: batch.module,
    details: `Undid import (${undoneCount} records)`
  })

  return { status: 200, data: { id: batch.id, undone: undoneCount } }
}
