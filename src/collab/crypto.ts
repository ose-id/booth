/**
 * Enkripsi end-to-end untuk sesi berdua (SPEC bagian 16.2).
 * Kunci AES-GCM diturunkan dari kunci rahasia di link (`#`) lewat HKDF. Kunci itu tidak
 * pernah dikirim ke server. Pesan yang gagal didekripsi dianggap tidak valid dan diabaikan.
 */

const IV_BYTES = 12
const HKDF_INFO = new TextEncoder().encode('booth-room-v1')

export function base64UrlToBytes(value: string): Uint8Array {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/')
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4)
  const binary = atob(padded)
  return Uint8Array.from(binary, (char) => char.charCodeAt(0))
}

export function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

/** Kunci AES-GCM dari kunci rahasia ruangan. */
export async function deriveRoomKey(secret: string): Promise<CryptoKey> {
  const material = await crypto.subtle.importKey(
    'raw',
    base64UrlToBytes(secret) as BufferSource,
    'HKDF',
    false,
    ['deriveKey'],
  )
  return crypto.subtle.deriveKey(
    { name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(0), info: HKDF_INFO as BufferSource },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
}

/** SHA-256 dari penanda pembuat, base64url. Yang dikirim ke server hanya hash-nya. */
export async function hashHostToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))
  return bytesToBase64Url(new Uint8Array(digest))
}

/** Mengenkripsi bytes. Hasilnya: IV (12 byte) lalu ciphertext. */
export async function sealBytes(key: CryptoKey, plain: Uint8Array): Promise<Uint8Array> {
  const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES))
  const cipher = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plain as BufferSource)
  const out = new Uint8Array(IV_BYTES + cipher.byteLength)
  out.set(iv, 0)
  out.set(new Uint8Array(cipher), IV_BYTES)
  return out
}

/** Kebalikan dari sealBytes. Mengembalikan null kalau kunci salah atau data rusak. */
export async function openBytes(key: CryptoKey, sealed: Uint8Array): Promise<Uint8Array | null> {
  if (sealed.byteLength <= IV_BYTES) return null
  try {
    const plain = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: sealed.slice(0, IV_BYTES) as BufferSource },
      key,
      sealed.slice(IV_BYTES) as BufferSource,
    )
    return new Uint8Array(plain)
  } catch {
    return null
  }
}

export async function sealJson(key: CryptoKey, value: unknown): Promise<string> {
  const bytes = await sealBytes(key, new TextEncoder().encode(JSON.stringify(value)))
  return bytesToBase64Url(bytes)
}

export async function openJson(key: CryptoKey, text: string): Promise<unknown | null> {
  const plain = await openBytes(key, base64UrlToBytes(text))
  if (!plain) return null
  try {
    return JSON.parse(new TextDecoder().decode(plain))
  } catch {
    return null
  }
}
