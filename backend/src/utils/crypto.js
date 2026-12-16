import { createCipheriv, createDecipheriv, createHmac, randomBytes } from 'node:crypto'
import { env } from '../config/env.js'
import { digitsOnly, sanitizeText } from './validators.js'

const AES_ALGO = 'aes-256-gcm'
const IV_BYTES = 12
const TAG_BYTES = 16

function parseKey32(raw, label) {
  const s = String(raw || '').trim()
  if (!s) return null
  if (/^[0-9a-fA-F]{64}$/.test(s)) {
    return Buffer.from(s, 'hex')
  }
  const b64 = Buffer.from(s, 'base64')
  if (b64.length === 32) {
    return b64
  }
  throw new Error(`${label} must be a 32-byte key (64 hex chars or base64).`)
}

function getKeyMap() {
  const currentKey = parseKey32(env.encryptionKey, 'ENCRYPTION_KEY')
  const map = new Map()
  if (currentKey) {
    map.set(env.encryptionKeyVersion, currentKey)
  }
  if (env.encryptionKeyPrevious) {
    const prevKey = parseKey32(env.encryptionKeyPrevious, 'ENCRYPTION_KEY_PREVIOUS')
    const prevVer = Math.max(1, env.encryptionKeyVersion - 1)
    if (prevKey && !map.has(prevVer)) {
      map.set(prevVer, prevKey)
    }
  }
  return { currentVersion: env.encryptionKeyVersion, currentKey, map }
}

function getHashKey() {
  return parseKey32(env.hashKey, 'HASH_KEY')
}

export function normalizeIdForType(kind, value) {
  if (kind === 'pan') {
    return sanitizeText(value || '').toUpperCase()
  }
  return digitsOnly(value)
}

export function hashSensitive(value, kind = 'aadhaar') {
  const norm = normalizeIdForType(kind, value)
  if (!norm) return null
  const key = getHashKey()
  if (!key) {
    throw new Error('HASH_KEY must be configured in the server environment.')
  }
  return createHmac('sha256', key).update(norm).digest('hex')
}

export function encryptSensitive(value, kind = 'aadhaar') {
  const norm = normalizeIdForType(kind, value)
  if (!norm) {
    return { encrypted: null, hash: null, keyVersion: env.encryptionKeyVersion }
  }
  const { currentVersion, currentKey } = getKeyMap()
  if (!currentKey) {
    throw new Error('ENCRYPTION_KEY must be configured in the server environment.')
  }
  const iv = randomBytes(IV_BYTES)
  const cipher = createCipheriv(AES_ALGO, currentKey, iv, { authTagLength: TAG_BYTES })
  const ct = Buffer.concat([cipher.update(norm, 'utf8'), cipher.final()])
  const tag = cipher.getAuthTag()
  const encrypted = `v${currentVersion}:${iv.toString('base64')}:${tag.toString('base64')}:${ct.toString('base64')}`
  const hash = hashSensitive(norm, kind)
  return { encrypted, hash, keyVersion: currentVersion }
}

export function decryptSensitive(encValue, fallbackPlaintext = null, rowKeyVersion = null) {
  if (!encValue) {
    return fallbackPlaintext || null
  }
  const parts = String(encValue).split(':')
  if (parts.length !== 4 || !parts[0].startsWith('v')) {
    throw new Error('Invalid encrypted field payload.')
  }
  const ver = Number.parseInt(parts[0].slice(1), 10) || Number(rowKeyVersion) || 1
  const { map } = getKeyMap()
  const key = map.get(ver)
  if (!key) {
    throw new Error(`Encryption key for version v${ver} is not configured.`)
  }
  const iv = Buffer.from(parts[1], 'base64')
  const tag = Buffer.from(parts[2], 'base64')
  const ct = Buffer.from(parts[3], 'base64')
  const decipher = createDecipheriv(AES_ALGO, key, iv, { authTagLength: TAG_BYTES })
  decipher.setAuthTag(tag)
  return Buffer.concat([decipher.update(ct), decipher.final()]).toString('utf8')
}

export function stripEncryptedColumns(row) {
  if (!row || typeof row !== 'object') return row
  const out = { ...row }
  delete out.aadhaar_enc
  delete out.aadhaar_hash
  delete out.pan_enc
  delete out.pan_hash
  delete out.id_key_version
  return out
}
