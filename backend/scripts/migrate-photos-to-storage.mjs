/**
 * One-off migration script: moves legacy base64 student photos from
 * public.education_student_photos.image_data into the private Supabase Storage
 * bucket ("student-photos") and records the random object key in storage_path.
 *
 * Leaves image_data intact so you can verify the bucket and clear image_data
 * manually afterwards:
 *   UPDATE public.education_student_photos SET image_data = NULL WHERE storage_path IS NOT NULL;
 *
 * Usage (from backend/ with SUPABASE_URL & SUPABASE_SERVICE_ROLE_KEY set):
 *   node scripts/migrate-photos-to-storage.mjs
 */
import 'dotenv/config'
import { getSupabaseAdmin } from '../src/config/supabase.js'
import {
  buildRandomPhotoPath,
  decodeAndProcessPassportPhoto,
  STUDENT_PHOTOS_BUCKET
} from '../src/utils/photoStorage.js'

const BATCH_SIZE = 50

async function main() {
  const supabase = getSupabaseAdmin()
  let migrated = 0
  let skipped = 0
  let failed = 0

  while (true) {
    const { data: rows, error } = await supabase
      .from('education_student_photos')
      .select('student_id, image_data')
      .is('storage_path', null)
      .not('image_data', 'is', null)
      .limit(BATCH_SIZE)

    if (error) throw error
    if (!rows || rows.length === 0) break

    for (const row of rows) {
      const processed = await decodeAndProcessPassportPhoto(row.image_data, { allowResize: true })
      if (processed.error) {
        console.error(`[PhotoMigrate] Skipped ${row.student_id}: ${processed.error}`)
        skipped += 1
        continue
      }

      const storagePath = buildRandomPhotoPath()
      const { error: upErr } = await supabase.storage
        .from(STUDENT_PHOTOS_BUCKET)
        .upload(storagePath, processed.buffer, {
          contentType: 'image/jpeg',
          upsert: false
        })

      if (upErr) {
        console.error(`[PhotoMigrate] Upload failed for ${row.student_id}: ${upErr.message}`)
        failed += 1
        continue
      }

      const { error: updErr } = await supabase
        .from('education_student_photos')
        .update({ storage_path: storagePath, updated_at: new Date().toISOString() })
        .eq('student_id', row.student_id)
        .is('storage_path', null)

      if (updErr) {
        console.error(`[PhotoMigrate] DB update failed for ${row.student_id}: ${updErr.message}`)
        await supabase.storage.from(STUDENT_PHOTOS_BUCKET).remove([storagePath])
        failed += 1
        continue
      }

      migrated += 1
    }

    if (skipped + failed >= BATCH_SIZE && migrated === 0) {
      // Avoid infinite loop if remaining rows all failed validation
      break
    }
  }

  console.log(`[PhotoMigrate] Done. migrated=${migrated}, skipped=${skipped}, failed=${failed}`)
}

main().catch(err => {
  console.error('[PhotoMigrate] Fatal error:', err.message)
  process.exit(1)
})
