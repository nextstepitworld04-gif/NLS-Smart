import { getSupabaseAdmin } from '../config/supabase.js'
import { PERMISSIONS } from '../config/roles.js'
import { decryptSensitive, stripEncryptedColumns } from '../utils/crypto.js'
import { maskAadhar, maskPan } from '../utils/validators.js'

export function maskEnrollmentSensitiveFields(e) {
  if (!e) return null
  const rawAadhar = decryptSensitive(e.aadhaar_enc, e.aadhar, e.id_key_version)
  const rawPan = decryptSensitive(e.pan_enc, e.pan, e.id_key_version)
  return stripEncryptedColumns({
    ...e,
    aadhar: maskAadhar(rawAadhar),
    pan: maskPan(rawPan)
  })
}

/**
 * Fetches and scopes active Skill Development tables according to the authenticated user's role.
 * Mirrors frontend scopeForUser() while enforcing sensitive field masking/stripping on the server.
 */
export async function getScopedSkillData(user) {
  const supabase = getSupabaseAdmin()
  const role = user?.role || 'admin'
  const hideIds = !!PERMISSIONS[role]?.hideSensitiveIds

  const [cRes, eRes, tRes, pRes, bRes] = await Promise.all([
    supabase.from('candidates').select('*').is('deleted_at', null).order('created_at', { ascending: false }),
    supabase.from('enrollments').select('*').is('deleted_at', null),
    supabase.from('trainings').select('*').is('deleted_at', null),
    supabase.from('placements').select('*').is('deleted_at', null),
    supabase.from('batches').select('*').is('deleted_at', null).order('created_at', { ascending: false })
  ])

  for (const r of [cRes, eRes, tRes, pRes, bRes]) {
    if (r.error) throw r.error
  }

  const candidatesAll = cRes.data || []
  const enrollmentsAll = eRes.data || []
  const trainingsAll = tRes.data || []
  const placementsAll = pRes.data || []
  const batchesAll = bRes.data || []

  if (role === 'admin') {
    return {
      candidates: candidatesAll,
      enrollments: enrollmentsAll.map(maskEnrollmentSensitiveFields),
      trainings: trainingsAll,
      placements: placementsAll,
      batches: batchesAll
    }
  }

  if (role === 'head') {
    const candidates = candidatesAll.filter(c => c.center_id === user.center_id)
    const candIds = new Set(candidates.map(c => c.id))
    return {
      candidates,
      enrollments: enrollmentsAll.filter(e => candIds.has(e.candidate_id)).map(maskEnrollmentSensitiveFields),
      trainings: trainingsAll.filter(t => candIds.has(t.candidate_id)),
      placements: placementsAll.filter(p => candIds.has(p.candidate_id)),
      batches: batchesAll.filter(b => b.center_id === user.center_id)
    }
  }

  if (role === 'trainer') {
    const batches = batchesAll.filter(b => b.trainer_id === user.id)
    const batchIds = new Set(batches.map(b => b.id))
    const trainings = trainingsAll.filter(t => batchIds.has(t.batch_id))
    const candIds = new Set(trainings.map(t => t.candidate_id))
    const enrollmentNoMap = new Map()
    for (const e of enrollmentsAll) {
      if (candIds.has(e.candidate_id)) enrollmentNoMap.set(e.candidate_id, e.enrollment_no)
    }
    return {
      candidates: candidatesAll.filter(c => candIds.has(c.id)),
      enrollments: [],
      enrollmentNoMap,
      trainings,
      placements: placementsAll.filter(p => candIds.has(p.candidate_id)),
      batches
    }
  }

  if (role === 'placement') {
    const completedTrainings = trainingsAll.filter(t => t.status === 'Completed')
    const candIds = new Set(completedTrainings.map(t => t.candidate_id))
    const candidates = candidatesAll.filter(c => candIds.has(c.id))
    const enrollmentNoMap = new Map()
    for (const e of enrollmentsAll) {
      if (candIds.has(e.candidate_id)) enrollmentNoMap.set(e.candidate_id, e.enrollment_no)
    }
    return {
      candidates,
      enrollments: hideIds ? [] : enrollmentsAll.filter(e => candIds.has(e.candidate_id)).map(maskEnrollmentSensitiveFields),
      enrollmentNoMap,
      trainings: completedTrainings,
      placements: placementsAll.filter(p => candIds.has(p.candidate_id)),
      batches: batchesAll
    }
  }

  return { candidates: [], enrollments: [], trainings: [], placements: [], batches: [] }
}
