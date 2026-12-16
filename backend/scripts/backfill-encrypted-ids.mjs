/**
 * One-off backfill script: encrypts existing plaintext Aadhaar/PAN values into
 * aadhaar_enc / aadhaar_hash / pan_enc / pan_hash / id_key_version using AES-256-GCM
 * and HMAC-SHA256, then clears legacy plaintext columns on updated rows.
 *
 * Usage (from backend/ with SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, ENCRYPTION_KEY,
 * ENCRYPTION_KEY_VERSION, and HASH_KEY set):
 *   node scripts/backfill-encrypted-ids.mjs
 */
import 'dotenv/config'
import { getSupabaseAdmin } from '../src/config/supabase.js'
import { encryptSensitive } from '../src/utils/crypto.js'
import { digitsOnly, isValidAadhar, isValidPan, sanitizeText } from '../src/utils/validators.js'

const BATCH_SIZE = 100

async function backfillEnrollments(supabase) {
  let updated = 0
  let skipped = 0

  while (true) {
    const { data: rows, error } = await supabase
      .from('enrollments')
      .select('id, aadhar, pan, aadhaar_enc, pan_enc')
      .or('and(aadhar.not.is.null,aadhaar_enc.is.null),and(pan.not.is.null,pan_enc.is.null)')
      .limit(BATCH_SIZE)

    if (error) throw error
    if (!rows || rows.length === 0) break

    let batchChanged = 0
    for (const row of rows) {
      const patch = {}
      if (row.aadhar && !row.aadhaar_enc) {
        const cleanAadhar = digitsOnly(row.aadhar)
        if (!isValidAadhar(cleanAadhar)) {
          skipped += 1
          continue
        }
        const enc = encryptSensitive(cleanAadhar, 'aadhaar')
        patch.aadhaar_enc = enc.encrypted
        patch.aadhaar_hash = enc.hash
        patch.id_key_version = enc.keyVersion
        patch.aadhar = null
      }
      if (row.pan && !row.pan_enc) {
        const cleanPan = sanitizeText(row.pan).toUpperCase()
        if (isValidPan(cleanPan)) {
          const enc = encryptSensitive(cleanPan, 'pan')
          patch.pan_enc = enc.encrypted
          patch.pan_hash = enc.hash
          patch.id_key_version = enc.keyVersion
        }
        patch.pan = null
      }

      if (Object.keys(patch).length === 0) continue

      const { error: updErr } = await supabase
        .from('enrollments')
        .update(patch)
        .eq('id', row.id)

      if (updErr) {
        console.error(`[BackfillIds] Failed enrollment ${row.id}: ${updErr.message}`)
        skipped += 1
        continue
      }
      updated += 1
      batchChanged += 1
    }

    if (batchChanged === 0) break
  }

  return { updated, skipped }
}

async function backfillEducation(supabase) {
  let updated = 0
  let skipped = 0

  while (true) {
    const { data: rows, error } = await supabase
      .from('education_students')
      .select('id, aadhaar_number, aadhaar_enc')
      .not('aadhaar_number', 'is', null)
      .is('aadhaar_enc', null)
      .limit(BATCH_SIZE)

    if (error) throw error
    if (!rows || rows.length === 0) break

    let batchChanged = 0
    for (const row of rows) {
      const cleanId = digitsOnly(row.aadhaar_number)
      if (!cleanId) {
        skipped += 1
        continue
      }
      const enc = encryptSensitive(cleanId, 'aadhaar')
      const { error: updErr } = await supabase
        .from('education_students')
        .update({
          aadhaar_enc: enc.encrypted,
          aadhaar_hash: enc.hash,
          id_key_version: enc.keyVersion,
          aadhaar_number: null
        })
        .eq('id', row.id)

      if (updErr) {
        console.error(`[BackfillIds] Failed education_student ${row.id}: ${updErr.message}`)
        skipped += 1
        continue
      }
      updated += 1
      batchChanged += 1
    }

    if (batchChanged === 0) break
  }

  return { updated, skipped }
}

async function main() {
  const supabase = getSupabaseAdmin()
  const enr = await backfillEnrollments(supabase)
  const edu = await backfillEducation(supabase)
  console.log(`[BackfillIds] Done. enrollments=${JSON.stringify(enr)}, education=${JSON.stringify(edu)}`)
}

main().catch(err => {
  console.error('[BackfillIds] Fatal error:', err.message)
  process.exit(1)
})
