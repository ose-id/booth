/**
 * Pembuat kode ruangan dan kunci rahasia (docs/SPEC.md bagian 12.1 dan 16.2).
 * - Kode ruangan dikirim ke server perantara untuk menemukan ruangan.
 * - Kunci rahasia hanya ada di bagian `#` link dan tidak pernah dikirim ke server.
 */

const BASE62 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'

export const ROOM_CODE_LENGTH = 16
export const ROOM_KEY_BYTES = 16

const ROOM_CODE_PATTERN = /^[0-9A-Za-z]{16}$/
const ROOM_KEY_PATTERN = /^[A-Za-z0-9_-]{22}$/

/** Kode base62 acak. Byte di atas 247 dibuang supaya tidak ada bias modulo. */
export function createRoomCode(): string {
  const chars: string[] = []
  const buffer = new Uint8Array(32)
  while (chars.length < ROOM_CODE_LENGTH) {
    crypto.getRandomValues(buffer)
    for (const byte of buffer) {
      if (byte < 248 && chars.length < ROOM_CODE_LENGTH) {
        chars.push(BASE62.charAt(byte % 62))
      }
    }
  }
  return chars.join('')
}

/** Kunci acak 128-bit dalam format base64url tanpa padding (22 karakter). */
export function createRoomKey(): string {
  return randomBase64Url(ROOM_KEY_BYTES)
}

/** Penanda pembuat sesi, disimpan di sessionStorage tab pembuat. */
export function createHostToken(): string {
  return randomBase64Url(32)
}

export function isRoomCode(value: unknown): value is string {
  return typeof value === 'string' && ROOM_CODE_PATTERN.test(value)
}

export function isRoomKey(value: unknown): value is string {
  return typeof value === 'string' && ROOM_KEY_PATTERN.test(value)
}

function randomBase64Url(byteLength: number): string {
  const bytes = new Uint8Array(byteLength)
  crypto.getRandomValues(bytes)
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}
