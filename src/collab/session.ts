import { createHostToken, createRoomCode, createRoomKey } from './ids'

const HOST_TOKEN_PREFIX = 'booth.host.'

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
}
