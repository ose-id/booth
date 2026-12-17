/** Aturan pesan dan kode penutupan (SPEC bagian 16.3). Murni, tanpa API Cloudflare. */

export const ROOM_ID_PATTERN = /^[A-Za-z0-9]{16}$/
/** Hash penanda pembuat sesi, base64url dari SHA-256 (43 karakter). */
export const HOST_TOKEN_PATTERN = /^[A-Za-z0-9_-]{43,64}$/
export const MAX_MESSAGE_BYTES = 16 * 1024
export const MAX_TYPE_LENGTH = 32

export const CLOSE = {
  replaced: 4000,
  tooLarge: 4005,
  full: 4003,
  notFound: 4004,
  forbidden: 4006,
  ended: 4007,
} as const

export interface RelayMessage {
  type: string
  payload: string
}

/** Pesan dari perangkat harus berbentuk { type, payload }. Isi payload tidak dibaca server. */
export function parseRelayMessage(raw: string): RelayMessage | null {
  if (new TextEncoder().encode(raw).byteLength > MAX_MESSAGE_BYTES) return null
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    return null
  }
  if (typeof data !== 'object' || data === null || Array.isArray(data)) return null
  const { type, payload } = data as Record<string, unknown>
  if (typeof type !== 'string' || type.length === 0 || type.length > MAX_TYPE_LENGTH) return null
  if (typeof payload !== 'string') return null
  return { type, payload }
}

export function isAllowedOrigin(origin: string | null, allowed: readonly string[]): boolean {
  return origin !== null && allowed.includes(origin)
}

export function isValidRoomId(id: string): boolean {
  return ROOM_ID_PATTERN.test(id)
}

export function isValidHostToken(token: string | null): token is string {
  return token !== null && HOST_TOKEN_PATTERN.test(token)
}
