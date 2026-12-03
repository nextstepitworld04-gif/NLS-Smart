export const PHONE_RE = /^[0-9]{10}$/
export const AADHAR_RE = /^[0-9]{12}$/
export const PAN_RE = /^[A-Z]{5}[0-9]{4}[A-Z]$/
export const PINCODE_RE = /^[0-9]{6}$/
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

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

export function isValidMark(v) {
  if (v === '' || v == null) return true
  const n = Number(v)
  return !Number.isNaN(n) && n >= 0 && n <= 150
}
