export function cleanObject(obj = {}) {
  return Object.fromEntries(
    Object.entries(obj).map(([k, v]) => [k, v === '' ? null : v])
  )
}

export function pickFields(obj = {}, allowedFields = []) {
  const out = {}
  for (const key of allowedFields) {
    if (Object.prototype.hasOwnProperty.call(obj, key)) {
      out[key] = obj[key]
    }
  }
  return out
}

export function generateId() {
  return 'id' + Math.random().toString(36).slice(2, 11)
}
