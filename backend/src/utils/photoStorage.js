import { randomUUID } from 'node:crypto'
import sharp from 'sharp'

export const STUDENT_PHOTOS_BUCKET = 'student-photos'
export const PASSPORT_WIDTH = 413
export const PASSPORT_HEIGHT = 531
export const MAX_PHOTO_BYTES = 2 * 1024 * 1024
export const SIGNED_URL_TTL_SECONDS = 60

const DATA_IMAGE_RE = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/
const ALLOWED_SHARP_FORMATS = new Set(['jpeg', 'png', 'webp'])

/**
 * Decodes a base64 image data URI, validates real image type and dimensions,
 * strips all metadata, and re-encodes as 413x531 JPEG.
 */
export async function decodeAndProcessPassportPhoto(dataUri, { allowResize = false } = {}) {
  const raw = String(dataUri || '').trim()
  const match = DATA_IMAGE_RE.exec(raw)
  if (!match) {
    return { error: 'Invalid photo format. Please upload a JPG, PNG or WebP image.' }
  }

  const inputBuffer = Buffer.from(match[2], 'base64')
  if (!inputBuffer.length || inputBuffer.length > MAX_PHOTO_BYTES) {
    return { error: 'Photo exceeds maximum allowed size (2 MB).' }
  }

  let metadata
  try {
    metadata = await sharp(inputBuffer, { limitInputPixels: 64_000_000 }).metadata()
  } catch {
    return { error: 'Uploaded file is not a valid image.' }
  }

  if (!metadata || !ALLOWED_SHARP_FORMATS.has(metadata.format)) {
    return { error: 'Only real JPEG, PNG, or WebP images are allowed.' }
  }

  if (!metadata.width || !metadata.height || metadata.width > 8000 || metadata.height > 8000) {
    return { error: 'Invalid image dimensions.' }
  }

  if (!allowResize && (metadata.width !== PASSPORT_WIDTH || metadata.height !== PASSPORT_HEIGHT)) {
    return { error: `Passport photo must be exactly ${PASSPORT_WIDTH} x ${PASSPORT_HEIGHT} pixels.` }
  }

  try {
    let pipeline = sharp(inputBuffer, { limitInputPixels: 64_000_000 }).rotate()
    if (allowResize && (metadata.width !== PASSPORT_WIDTH || metadata.height !== PASSPORT_HEIGHT)) {
      pipeline = pipeline.resize(PASSPORT_WIDTH, PASSPORT_HEIGHT, { fit: 'cover' })
    }
    // Re-encode to JPEG without .withMetadata() to strip all EXIF/IPTC/XMP metadata
    const jpegBuffer = await pipeline
      .jpeg({ quality: 85, mozjpeg: false })
      .toBuffer()

    if (!jpegBuffer.length || jpegBuffer.length > MAX_PHOTO_BYTES) {
      return { error: 'Processed photo exceeds maximum allowed size.' }
    }
    return { buffer: jpegBuffer, mime: 'image/jpeg' }
  } catch {
    return { error: 'Failed to decode or re-encode the uploaded image.' }
  }
}

export function buildRandomPhotoPath() {
  return `students/${randomUUID()}.jpg`
}

export async function createSignedPhotoUrl(supabase, storagePath) {
  if (!storagePath) return null
  const { data, error } = await supabase.storage
    .from(STUDENT_PHOTOS_BUCKET)
    .createSignedUrl(storagePath, SIGNED_URL_TTL_SECONDS)
  if (error) throw error
  return data?.signedUrl || null
}

export async function createSignedPhotoUrls(supabase, rows = []) {
  const map = {}
  const storageRows = rows.filter(r => r.storage_path)
  if (storageRows.length > 0) {
    const paths = storageRows.map(r => r.storage_path)
    const { data: signedList, error } = await supabase.storage
      .from(STUDENT_PHOTOS_BUCKET)
      .createSignedUrls(paths, SIGNED_URL_TTL_SECONDS)
    if (error) throw error
    const byPath = new Map()
    for (const item of signedList || []) {
      if (item?.path && item?.signedUrl) {
        byPath.set(item.path, item.signedUrl)
      }
    }
    for (const r of storageRows) {
      const signed = byPath.get(r.storage_path)
      if (signed) map[r.student_id] = signed
    }
  }
  for (const r of rows) {
    if (!map[r.student_id] && r.image_data) {
      map[r.student_id] = r.image_data
    }
  }
  return map
}
