import { createHostToken, createRoomCode, createRoomKey } from './ids'

const HOST_TOKEN_PREFIX = 'booth.host.'
const APPROVED_PREFIX = 'booth.approved.'
/** Batas jumlah id yang disimpan. Satu sesi hanya untuk dua orang, jadi ini sudah longgar. */
const MAX_APPROVED = 8

export interface SessionLink {
  kode: string
  kunci: string
}

/**
 * Membuat sesi baru untuk tombol "Mulai Sekarang".
 * Penanda pembuat sesi disimpan di sessionStorage, bukan di link (SPEC bagian 12.2).
 */
export function createSession(): SessionLink {
  const kode = createRoomCode()
  const kunci = createRoomKey()
  sessionStorage.setItem(HOST_TOKEN_PREFIX + kode, createHostToken())
  return { kode, kunci }
}

/** Penanda pembuat sesi untuk ruangan ini, atau null kalau tab ini bukan pembuatnya. */
export function getHostToken(kode: string): string | null {
  return sessionStorage.getItem(HOST_TOKEN_PREFIX + kode)
}

export function clearHostToken(kode: string): void {
  sessionStorage.removeItem(HOST_TOKEN_PREFIX + kode)
  sessionStorage.removeItem(APPROVED_PREFIX + kode)
}

/**
 * Teman yang sudah diizinkan pembuat di ruangan ini. Disimpan di sessionStorage supaya setelah
 * pembuat me-refresh, teman langsung tersambung lagi tanpa izin ulang (SPEC 5.4).
 */
export function getApprovedGuests(kode: string): string[] {
  try {
    const value: unknown = JSON.parse(sessionStorage.getItem(APPROVED_PREFIX + kode) ?? '[]')
    return Array.isArray(value) ? value.filter((id): id is string => typeof id === 'string') : []
  } catch {
    return []
  }
}

export function rememberApprovedGuest(kode: string, id: string): void {
  const list = getApprovedGuests(kode).filter((item) => item !== id)
  list.push(id)
  sessionStorage.setItem(APPROVED_PREFIX + kode, JSON.stringify(list.slice(-MAX_APPROVED)))
}
