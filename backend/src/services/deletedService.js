import { getSupabaseAdmin } from '../config/supabase.js'
import { logActivity } from './activityService.js'

const DELETED_TABLES = [
  ['candidate', 'candidates', r => r.name],
  ['enrollment', 'enrollments', (r, candMap) => candMap.get(r.candidate_id)?.name || r.enrollment_no],
  ['training', 'trainings', (r, candMap) => candMap.get(r.candidate_id)?.name || r.id],
  ['placement', 'placements', (r, candMap) => candMap.get(r.candidate_id)?.name || r.company || r.id],
  ['batch', 'batches', r => `Batch ${r.batch_no}`],
  ['center', 'centers', r => r.name],
  ['course', 'courses', r => r.name],
  ['funder', 'funders', r => r.name],
  ['user', 'users', r => r.full_name],
  ['education_student', 'education_students', r => r.student_name || r.gr_no || r.id]
]

export async function listDeletedRecords(user) {
  if (user?.role !== 'admin') {
    return { data: [], error: 'Only Admin can view deleted records.', status: 403 }
  }
  const supabase = getSupabaseAdmin()

  const results = await Promise.all(
    DELETED_TABLES.map(([, table]) =>
      supabase.from(table).select('*').not('deleted_at', 'is', null)
    )
  )
  for (const r of results) {
    if (r.error) throw r.error
  }

  // Also fetch all candidates so linked stage names resolve even if parent candidate is deleted
  const { data: allCands, error: candErr } = await supabase.from('candidates').select('id, name')
  if (candErr) throw candErr
  const candMap = new Map((allCands || []).map(c => [c.id, c]))

  const items = []
  DELETED_TABLES.forEach(([type, table, getName], idx) => {
    const rows = results[idx].data || []
    for (const r of rows) {
      items.push({
        key: `${type}:${r.id}`,
        id: r.id,
        record_type: type,
        ...(type === 'education_student' ? { type_label: 'Education student' } : {}),
        table,
        name: getName(r, candMap) || r.id,
        deleted_by: r.deleted_by || (type === 'education_student' ? 'Center Head' : 'Admin User'),
        deleted_at: r.deleted_at,
        cascade_group: r.cascade_group || null
      })
    }
  })

  items.sort((a, b) => String(b.deleted_at).localeCompare(String(a.deleted_at)))
  return { data: items, error: null, status: 200 }
}

export async function restoreDeletedRecord(recordType, id, user) {
  const entry = DELETED_TABLES.find(([t]) => t === recordType)
  if (!entry) return { data: null, error: 'Invalid record type.', status: 400 }

  const [, table, getName] = entry
  const supabase = getSupabaseAdmin()

  const { data: rec, error: findErr } = await supabase
    .from(table)
    .select('*')
    .eq('id', id)
    .maybeSingle()

  if (findErr) throw findErr
  if (!rec || !rec.deleted_at) {
    return { data: null, error: 'Deleted record not found.', status: 404 }
  }

  if (user?.role === 'head') {
    if (recordType === 'education_student' && rec.center_id !== user.center_id) {
      return { data: null, error: 'Permission denied.', status: 403 }
    }
    if (recordType !== 'education_student' && rec.center_id && rec.center_id !== user.center_id) {
      return { data: null, error: 'Permission denied.', status: 403 }
    }
  } else if (user?.role !== 'admin') {
    return { data: null, error: 'Permission denied.', status: 403 }
  }

  const updateFields = { deleted_at: null, deleted_by: null }
  if (['candidate', 'enrollment', 'training', 'placement'].includes(recordType)) {
    updateFields.cascade_group = null
  }
  if (recordType === 'education_student') {
    updateFields.updated_at = new Date().toISOString()
  }

  const { data: restored, error: updErr } = await supabase
    .from(table)
    .update(updateFields)
    .eq('id', id)
    .select('*')
    .single()

  if (updErr) throw updErr

  if (recordType === 'candidate' && rec.cascade_group) {
    for (const childTable of ['enrollments', 'trainings', 'placements']) {
      const { error: childErr } = await supabase
        .from(childTable)
        .update({ deleted_at: null, deleted_by: null, cascade_group: null })
        .eq('candidate_id', id)
        .eq('cascade_group', rec.cascade_group)
      if (childErr) throw childErr
    }
  }

  let candMap = new Map()
  if (['enrollment', 'training', 'placement'].includes(recordType)) {
    const { data: cand } = await supabase
      .from('candidates')
      .select('id, name')
      .eq('id', restored.candidate_id)
      .maybeSingle()
    if (cand) candMap.set(cand.id, cand)
  }

  await logActivity({
    user,
    ...(recordType === 'education_student' ? { module: 'Education' } : {}),
    action: 'restore',
    record_type: recordType,
    record_id: id,
    record_name: getName(restored, candMap),
    details: `Restored ${recordType === 'education_student' ? 'education student' : recordType}`
  })

  return { data: restored, error: null, status: 200 }
}

export async function purgeDeletedRecord(recordType, id, user) {
  if (user?.role !== 'admin') {
    return { data: null, error: 'Only Admin can permanently delete records.', status: 403 }
  }
  const entry = DELETED_TABLES.find(([t]) => t === recordType)
  if (!entry) return { data: null, error: 'Invalid record type.', status: 400 }

  const [, table, getName] = entry
  const supabase = getSupabaseAdmin()

  const { data: rec, error: findErr } = await supabase
    .from(table)
    .select('*')
    .eq('id', id)
    .maybeSingle()

  if (findErr) throw findErr
  if (!rec) return { data: null, error: 'Record not found.', status: 404 }

  let candMap = new Map()
  if (['enrollment', 'training', 'placement'].includes(recordType)) {
    const { data: cand } = await supabase
      .from('candidates')
      .select('id, name')
      .eq('id', rec.candidate_id)
      .maybeSingle()
    if (cand) candMap.set(cand.id, cand)
  }

  const name = getName(rec, candMap)

  const { error: delErr } = await supabase.from(table).delete().eq('id', id)
  if (delErr) throw delErr

  await logActivity({
    user,
    ...(recordType === 'education_student' ? { module: 'Education' } : {}),
    action: 'purge',
    record_type: recordType,
    record_id: id,
    record_name: name,
    details: `Permanently deleted ${recordType === 'education_student' ? 'education student' : recordType}`
  })

  return { data: { id }, error: null, status: 200 }
}
