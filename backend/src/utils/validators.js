export const PHONE_RE = /^[0-9]{10}$/
export const AADHAR_RE = /^[0-9]{12}$/
export const PAN_RE = /^[A-Z]{5}[0-9]{4}[A-Z]$/
export const PINCODE_RE = /^[0-9]{6}$/
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
export const DATE_RE = /^\d{4}-\d{2}-\d{2}$/
export const SAFE_ID_RE = /^[A-Za-z0-9_-]{1,64}$/
export const MASKED_AADHAR_RE = /^(?:[Xx*]{4}[\s-]?[Xx*]{4}[\s-]?\d{4}|[Xx*]{4,}\d{4})$/
export const MASKED_PAN_RE = /^[Xx*]{6}[A-Za-z0-9]{4}$/

export function isSafeId(v) {
  return SAFE_ID_RE.test(String(v || ''))
}

export function digitsOnly(v) {
  return String(v ?? '').replace(/\D/g, '')
}

export function sanitizeText(v) {
  if (v === undefined || v === null) return v
  return String(v).replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim()
}

export function safeUrl(value) {
  const raw = sanitizeText(value)
  if (!raw) return null
  try {
    const parsed = new URL(raw)
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') return parsed.href
    return null
  } catch {
    return null
  }
}

export function isMaskedAadhar(v) {
  const s = String(v ?? '').trim()
  return Boolean(s && MASKED_AADHAR_RE.test(s))
}

export function isMaskedPan(v) {
  const s = String(v ?? '').trim()
  return Boolean(s && MASKED_PAN_RE.test(s))
}

export function maskAadhar(v) {
  const raw = sanitizeText(v)
  if (!raw) return v ?? null
  if (isMaskedAadhar(raw)) return raw
  const d = digitsOnly(raw)
  if (!d) return null
  return `XXXX XXXX ${d.slice(-4)}`
}

export function maskPan(v) {
  const raw = sanitizeText(v)
  if (!raw) return v ?? null
  if (isMaskedPan(raw)) return raw
  if (raw.length <= 4) return raw
  return `XXXXXX${raw.slice(-4)}`
}

export function isValidPhone(v) {
  return PHONE_RE.test(String(v || '').trim())
}

export function isValidAadhar(v) {
  return AADHAR_RE.test(String(v || '').trim())
}

export function isValidPan(v) {
  return PAN_RE.test(String(v || '').trim())
}

export function isValidPincode(v) {
  return PINCODE_RE.test(String(v || '').trim())
}

export function isValidEmail(v) {
  return EMAIL_RE.test(String(v || '').trim())
}

export function isValidDateString(v) {
  const s = sanitizeText(v || '')
  if (!DATE_RE.test(s)) return false
  const dt = new Date(`${s}T00:00:00Z`)
  return !Number.isNaN(dt.getTime()) && dt.toISOString().slice(0, 10) === s
}

export function isValidMark(v) {
  if (v === '' || v == null) return true
  const n = Number(v)
  return !Number.isNaN(n) && n >= 0 && n <= 150
}

export const ALLOWED_ENTITY_FIELDS = {
  candidate: [
    'center_id', 'mobilization_date', 'name', 'phone', 'whatsapp',
    'category', 'qualification', 'location', 'remarks', 'interest_type',
    'course_interest', 'source', 'referred_by', 'interested_join', 'remark2'
  ],
  batch: [
    'batch_no', 'course_id', 'center_id', 'trainer_id', 'start_date', 'end_date', 'status'
  ],
  centers: [
    'name', 'code', 'address', 'city', 'district', 'state', 'pincode',
    'phone', 'email', 'center_head_id', 'status'
  ],
  courses: ['name', 'code', 'duration', 'description', 'status'],
  funders: ['name', 'contact_person', 'phone', 'email', 'status']
}

const MAX_LENGTHS = {
  default: 120,
  id: 64,
  name: 100,
  code: 30,
  batch_no: 30,
  address: 250,
  remarks: 500,
  remark2: 500,
  description: 1000,
  email: 120
}

function getMaxLen(k) {
  if (MAX_LENGTHS[k] != null) return MAX_LENGTHS[k]
  if (k.endsWith('_id')) return MAX_LENGTHS.id
  return MAX_LENGTHS.default
}

export function validateEntityPayload(recordType, payload, { isUpdate = false } = {}) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { data: null, error: 'Invalid request data.' }
  }
  const allowed = ALLOWED_ENTITY_FIELDS[recordType]
  if (!allowed) {
    return { data: null, error: 'Unsupported record type.' }
  }

  const allowedSet = new Set(allowed)
  const extraKeys = Object.keys(payload).filter(k => !allowedSet.has(k))
  if (extraKeys.length) {
    return { data: null, error: 'Unexpected fields are not allowed.' }
  }

  const sanitized = {}
  for (const k of Object.keys(payload)) {
    const val = payload[k]
    if (typeof val === 'string') {
      const clean = sanitizeText(val)
      const maxLen = getMaxLen(k)
      if (clean.length > maxLen) {
        return { data: null, error: `Field ${k} exceeds maximum length of ${maxLen} characters.` }
      }
      sanitized[k] = clean === '' ? null : clean
    } else {
      sanitized[k] = val === '' ? null : val
    }
  }

  const has = k => sanitized[k] !== undefined && sanitized[k] !== null && sanitized[k] !== ''

  if (recordType === 'candidate') {
    if (!isUpdate) {
      if (!has('name')) return { data: null, error: 'Candidate Name is required.' }
      if (!has('phone')) return { data: null, error: 'Contact No. is required.' }
      if (!has('mobilization_date')) return { data: null, error: 'Mobilization Date is required.' }
    } else {
      if (Object.prototype.hasOwnProperty.call(sanitized, 'name') && !has('name')) {
        return { data: null, error: 'Candidate Name is required.' }
      }
      if (Object.prototype.hasOwnProperty.call(sanitized, 'phone') && !has('phone')) {
        return { data: null, error: 'Contact No. is required.' }
      }
    }
    if (has('phone') && !isValidPhone(sanitized.phone)) {
      return { data: null, error: 'Contact No. must be a 10-digit phone number.' }
    }
    if (has('whatsapp') && !isValidPhone(sanitized.whatsapp)) {
      return { data: null, error: 'WhatsApp No. must be a 10-digit phone number.' }
    }
    if (has('mobilization_date') && !isValidDateString(sanitized.mobilization_date)) {
      return { data: null, error: 'Enter a valid mobilization date.' }
    }
  } else if (recordType === 'batch') {
    if (!isUpdate) {
      if (!has('batch_no')) return { data: null, error: 'Batch No is required.' }
      if (!has('course_id')) return { data: null, error: 'Course is required.' }
      if (!has('start_date')) return { data: null, error: 'Start Date is required.' }
      if (!has('end_date')) return { data: null, error: 'End Date is required.' }
    } else if (Object.prototype.hasOwnProperty.call(sanitized, 'batch_no') && !has('batch_no')) {
      return { data: null, error: 'Batch No is required.' }
    }
    if (has('start_date') && !isValidDateString(sanitized.start_date)) {
      return { data: null, error: 'Enter a valid Start Date.' }
    }
    if (has('end_date') && !isValidDateString(sanitized.end_date)) {
      return { data: null, error: 'Enter a valid End Date.' }
    }
    if (has('start_date') && has('end_date') && sanitized.end_date < sanitized.start_date) {
      return { data: null, error: 'End Date must be on or after Start Date.' }
    }
    if (has('status') && !['Planned', 'Running', 'Completed'].includes(sanitized.status)) {
      return { data: null, error: 'Invalid batch status.' }
    }
  } else if (recordType === 'centers') {
    if (!isUpdate) {
      if (!has('name')) return { data: null, error: 'Center Name is required.' }
      if (!has('code')) return { data: null, error: 'Short Code is required.' }
      if (!has('address')) return { data: null, error: 'Address is required.' }
    }
    if (has('pincode') && !isValidPincode(sanitized.pincode)) {
      return { data: null, error: 'Pincode must be 6 digits.' }
    }
    if (has('phone') && !isValidPhone(sanitized.phone)) {
      return { data: null, error: 'Phone must be 10 digits.' }
    }
    if (has('email') && !isValidEmail(sanitized.email)) {
      return { data: null, error: 'Enter a valid email address.' }
    }
    if (has('status') && !['Active', 'Inactive'].includes(sanitized.status)) {
      return { data: null, error: 'Invalid status.' }
    }
  } else if (recordType === 'courses') {
    if (!isUpdate && !has('name')) {
      return { data: null, error: 'Course Name is required.' }
    }
    if (has('duration') && (Number.isNaN(Number(sanitized.duration)) || Number(sanitized.duration) < 0)) {
      return { data: null, error: 'Duration must be a valid non-negative number.' }
    }
    if (has('status') && !['Active', 'Inactive'].includes(sanitized.status)) {
      return { data: null, error: 'Invalid status.' }
    }
  } else if (recordType === 'funders') {
    if (!isUpdate && !has('name')) {
      return { data: null, error: 'Funder Name is required.' }
    }
    if (has('phone') && !isValidPhone(sanitized.phone)) {
      return { data: null, error: 'Phone must be 10 digits.' }
    }
    if (has('email') && !isValidEmail(sanitized.email)) {
      return { data: null, error: 'Enter a valid email address.' }
    }
    if (has('status') && !['Active', 'Inactive'].includes(sanitized.status)) {
      return { data: null, error: 'Invalid status.' }
    }
  }

  return { data: sanitized, error: null }
}
