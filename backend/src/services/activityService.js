import { getSupabaseAdmin } from '../config/supabase.js'
import { generateId } from '../utils/format.js'

export async function logActivity({
  user,
  module = null,
  action,
  record_type,
  record_id,
  record_name,
  details = ''
}) {
  const supabase = getSupabaseAdmin()
  const entry = {
    id: generateId(),
    timestamp: new Date().toISOString(),
    user_id: user?.id || 'u_admin',
    user_name: user?.full_name || 'Admin User',
    user_role: user?.role || 'admin',
    module,
    action,
    record_type,
    record_id: record_id || null,
    record_name: record_name || record_id || '–',
    details
  }

  const { error } = await supabase.from('activity_logs').insert(entry)
  if (error) {
    console.error('[ActivityLog Error]', error.message)
  }
}
