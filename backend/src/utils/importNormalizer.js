import { isValidAadhar, isValidEmail, isValidMark, isValidPan, isValidPhone, isValidPincode } from './validators.js'

const MONTH_MAP = {
  jan: '01', feb: '02', mar: '03', apr: '04', may: '05', jun: '06',
  jul: '07', aug: '08', sep: '09', oct: '10', nov: '11', dec: '12'
}

export const ALLOWED_VALUES = {
  categories: ['General', 'OBC', 'SC', 'ST', 'Other'],
  qualifications: ['10th Pass', '12th Pass', 'Graduate', 'Post Graduate', 'Diploma'],
  genders: ['Male', 'Female', 'Other'],
  interestTypes: ['Training', 'Job', 'Both'],
  sources: ['Camp', 'Referral', 'Social Media', 'Poster', 'Walk-in'],
  yesNo: ['Yes', 'No'],
  trainingStatuses: ['Ongoing', 'Completed', 'Dropped'],
  placementStatuses: ['Pending', 'Placed', 'Not Placed'],
  evidenceProofs: ['Offer Letter', 'Salary Slip', 'Joining Letter', 'Other'],
  entityStatuses: ['Active', 'Inactive'],
  roles: ['admin', 'head', 'trainer', 'placement'],
  eduClasses: [
    'Nursery', 'LKG', 'UKG',
    'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5', 'Class 6',
    'Class 7', 'Class 8', 'Class 9', 'Class 10', 'Class 11', 'Class 12'
  ],
  eduCastes: ['General', 'OBC', 'SC', 'ST', 'NT/VJNT', 'SBC', 'EWS', 'Other'],
  eduReligions: ['Hindu', 'Muslim', 'Christian', 'Buddhist', 'Sikh', 'Jain', 'Other'],
  eduAadhaarTypes: ['Aadhaar No', 'Enrolment No', 'Not available'],
  eduDisabilities: [
    'None', 'Blindness', 'Low Vision', 'Hearing Impairment', 'Locomotor Disability',
    'Intellectual Disability', 'Specific Learning Disability', 'Autism Spectrum Disorder',
    'Cerebral Palsy', 'Multiple Disabilities', 'Other'
  ],
  eduMotherOcc: [
    'Homemaker', 'Farmer', 'Daily wage labourer', 'Domestic worker',
    'Small business or shop', 'Private job', 'Government job', 'Self-employed', 'Unemployed', 'Other'
  ],
  eduFatherOcc: [
    'Farmer', 'Driver', 'Daily wage labourer', 'Domestic worker',
    'Small business or shop', 'Private job', 'Government job', 'Self-employed', 'Unemployed', 'Other'
  ]
}

export const ROLE_ALIASES = {
  admin: 'admin',
  administrator: 'admin',
  head: 'head',
  'center head': 'head',
  'centre head': 'head',
  trainer: 'trainer',
  placement: 'placement',
  'placement officer': 'placement'
}

export function sanitizeText(v) {
  if (v === undefined || v === null) return ''
  return String(v).replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim()
}

export function digitsOnly(v) {
  return String(v ?? '').replace(/\D/g, '')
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

export function isValidIsoDate(iso) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false
  const dt = new Date(`${iso}T00:00:00Z`)
  return !Number.isNaN(dt.getTime()) && dt.toISOString().slice(0, 10) === iso
}

export function normalizeDate(val) {
  if (val === undefined || val === null || val === '') return { value: null, error: null }

  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    const iso = val.toISOString().slice(0, 10)
    return { value: iso, error: null }
  }

  if (typeof val === 'number' && Number.isFinite(val)) {
    if (val < 1 || val > 100000) return { value: null, error: 'Invalid Excel date serial.' }
    const ms = Date.UTC(1899, 11, 30) + Math.round(val) * 86400000
    const iso = new Date(ms).toISOString().slice(0, 10)
    return isValidIsoDate(iso) ? { value: iso, error: null } : { value: null, error: 'Invalid date.' }
  }

  const s = sanitizeText(val)
  if (!s) return { value: null, error: null }

  if (/^\d{4,5}(\.\d+)?$/.test(s)) {
    const serial = Number(s)
    if (serial >= 1 && serial <= 100000) {
      const ms = Date.UTC(1899, 11, 30) + Math.round(serial) * 86400000
      const iso = new Date(ms).toISOString().slice(0, 10)
      if (isValidIsoDate(iso)) return { value: iso, error: null }
    }
  }

  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    return isValidIsoDate(s) ? { value: s, error: null } : { value: null, error: 'Invalid date.' }
  }

  let m = s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/)
  if (m) {
    const iso = `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`
    return isValidIsoDate(iso) ? { value: iso, error: null } : { value: null, error: 'Invalid date.' }
  }

  m = s.match(/^(\d{1,2})[-\s]([A-Za-z]{3})[-\s](\d{4})$/)
  if (m) {
    const mon = MONTH_MAP[m[2].toLowerCase()]
    if (mon) {
      const iso = `${m[3]}-${mon}-${m[1].padStart(2, '0')}`
      if (isValidIsoDate(iso)) return { value: iso, error: null }
    }
  }

  return { value: null, error: 'Invalid date format (use DD-MM-YYYY, DD/MM/YYYY, YYYY-MM-DD, or DD-MMM-YYYY).' }
}

export function normalizePhone(val) {
  const s = sanitizeText(val)
  if (!s) return { value: null, error: null }
  let d = digitsOnly(s)
  if (d.length === 12 && d.startsWith('91')) d = d.slice(2)
  else if (d.length === 11 && d.startsWith('0')) d = d.slice(1)
  if (!isValidPhone(d)) return { value: null, error: 'Enter a valid 10-digit phone number.' }
  return { value: d, error: null }
}

export function normalizeYesNo(val) {
  const s = sanitizeText(val).toLowerCase()
  if (!s) return { value: null, error: null }
  if (['y', 'yes', '1', 'true'].includes(s)) return { value: 'Yes', error: null }
  if (['n', 'no', '0', 'false'].includes(s)) return { value: 'No', error: null }
  return { value: null, error: 'Not in list. Allowed: Yes, No' }
}

export function normalizeDropdown(val, allowedList) {
  const s = sanitizeText(val)
  if (!s) return { value: null, error: null }
  const hit = allowedList.find(opt => opt.toLowerCase() === s.toLowerCase())
  if (!hit) return { value: null, error: `Not in list. Allowed: ${allowedList.join(', ')}` }
  return { value: hit, error: null }
}

export function normalizeRole(val) {
  const s = sanitizeText(val).toLowerCase()
  if (!s) return { value: null, error: null }
  const mapped = ROLE_ALIASES[s]
  if (!mapped) return { value: null, error: 'Not in list. Allowed: admin, head, trainer, placement' }
  return { value: mapped, error: null }
}

export function normalizeNumber(val, { min = 0, max = null, integer = false, label = 'Value' } = {}) {
  if (val === undefined || val === null || sanitizeText(val) === '') return { value: null, error: null }
  const num = Number(sanitizeText(val).replace(/,/g, ''))
  if (Number.isNaN(num)) return { value: null, error: `${label} must be a valid number.` }
  if (integer && !Number.isInteger(num)) return { value: null, error: `${label} must be a whole number.` }
  if (num < min) return { value: null, error: `${label} must be at least ${min}.` }
  if (max != null && num > max) return { value: null, error: `${label} cannot exceed ${max}.` }
  return { value: num, error: null }
}

export function normalizeMarks(val, label) {
  const res = normalizeNumber(val, { min: 0, max: 150, label })
  if (res.error) return res
  if (res.value != null && !isValidMark(res.value)) {
    return { value: null, error: `${label} must be between 0 and 150.` }
  }
  return res
}

export { isValidAadhar, isValidEmail, isValidPan, isValidPincode }
