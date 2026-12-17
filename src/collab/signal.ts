/**
 * Apakah fitur undang teman bisa dipakai.
 *
 * Sementara selalu false: sambungan ke server perantara (Cloudflare Worker)
 * dibuat di tahap berikutnya. Setelah itu nilainya ditentukan dari
 * `VITE_SIGNAL_URL` dan apakah server bisa dihubungi. Selama tidak tersedia,
 * tombol "Undang Teman" dinonaktifkan dengan pesan alasannya (SPEC bagian 5.1).
 */
export function isInviteAvailable(): boolean {
  return false
}
