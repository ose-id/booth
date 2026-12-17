/**
 * Alamat server perantara (Cloudflare Worker) dari VITE_SIGNAL_URL.
 * Kosong berarti fitur undang teman belum tersedia (SPEC bagian 5.1).
 */
export function collabBaseUrl(): string | null {
  const url = import.meta.env.VITE_SIGNAL_URL?.trim()
  return url ? url : null
}

/** Apakah tombol "Undang Teman" bisa dipakai. */
export function isInviteAvailable(): boolean {
  return collabBaseUrl() !== null
}
