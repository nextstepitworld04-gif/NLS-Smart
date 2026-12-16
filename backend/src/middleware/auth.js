import { env } from '../config/env.js'
import { getSupabaseAdmin } from '../config/supabase.js'
import { generateId } from '../utils/format.js'

/**
 * Verifies the Supabase Google OAuth Bearer JWT and resolves the user's DB profile & role.
 */
export async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || ''
    const token = header.startsWith('Bearer ') ? header.slice(7).trim() : ''
    if (!token) {
      return res.status(401).json({ data: null, error: 'Authentication required. Please sign in with Google.' })
    }

    const supabase = getSupabaseAdmin()
    const { data: authData, error: authErr } = await supabase.auth.getUser(token)
    if (authErr || !authData?.user) {
      return res.status(401).json({ data: null, error: 'Invalid or expired session. Please sign in again.' })
    }

    const authUser = authData.user
    const email = (authUser.email || '').trim().toLowerCase()
    const isVerifiedEmail = Boolean(authUser.email_confirmed_at || authUser.confirmed_at)

    if (!email || !isVerifiedEmail) {
      return res.status(403).json({
        data: null,
        error: 'A verified Google email address is required to sign in.'
      })
    }

    // 1. Lookup by auth_user_id first
    let { data: appUser, error: userErr } = await supabase
      .from('users')
      .select('*')
      .eq('auth_user_id', authUser.id)
      .is('deleted_at', null)
      .maybeSingle()

    if (userErr) throw userErr

    // 2. Fallback lookup by lower-cased email (for pre-registered users in Setup -> Users and roles)
    if (!appUser) {
      const escapedEmail = email.replace(/[\\%_]/g, '\\$&')
      const { data: byEmail, error: emailErr } = await supabase
        .from('users')
        .select('*')
        .ilike('email', escapedEmail)
        .is('deleted_at', null)
        .maybeSingle()

      if (emailErr) throw emailErr

      if (byEmail && (byEmail.email || '').trim().toLowerCase() === email) {
        const { data: linked, error: linkErr } = await supabase
          .from('users')
          .update({ auth_user_id: authUser.id })
          .eq('id', byEmail.id)
          .select('*')
          .single()
        if (linkErr) throw linkErr
        appUser = linked
      }
    }

    // 3. Optional one-time bootstrap Admin provisioning (only when zero admins exist in public.users)
    if (!appUser && email && env.bootstrapAdminEmail && email === env.bootstrapAdminEmail) {
      const { data: existingAdmins, error: admErr } = await supabase
        .from('users')
        .select('id')
        .eq('role', 'admin')
        .limit(1)
      if (admErr) throw admErr

      if (!existingAdmins || existingAdmins.length === 0) {
        const fullName =
          authUser.user_metadata?.full_name ||
          authUser.user_metadata?.name ||
          email.split('@')[0]
        const { data: created, error: createErr } = await supabase
          .from('users')
          .insert({
            id: generateId(),
            auth_user_id: authUser.id,
            full_name: fullName,
            email,
            role: 'admin',
            center_id: null,
            status: 'Active'
          })
          .select('*')
          .single()
        if (createErr) throw createErr
        appUser = created
      }
    }

    if (!appUser) {
      return res.status(403).json({
        data: null,
        error: `Account "${email || authUser.id}" is not authorized. Ask an Admin to add your Google email in Setup -> Users and roles.`
      })
    }

    if (appUser.status === 'Inactive') {
      return res.status(403).json({
        data: null,
        error: 'Your user account is Inactive. Please contact an Admin.'
      })
    }

    req.authUser = authUser
    req.user = appUser
    next()
  } catch (err) {
    next(err)
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ data: null, error: 'You do not have permission to perform this action.' })
    }
    next()
  }
}
