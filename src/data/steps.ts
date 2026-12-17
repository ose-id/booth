/** Langkah di dalam ruangan, berurutan (SPEC bagian 3). */
export const ROOM_STEPS = ['lobby', 'layout', 'session', 'review', 'decorate', 'download'] as const

export type RoomStep = (typeof ROOM_STEPS)[number]

export const STEP_LABELS: Record<RoomStep, string> = {
  lobby: 'Lobby',
  layout: 'Pilih Layout',
  session: 'Sesi Foto',
  review: 'Review',
  decorate: 'Dekorasi',
  download: 'Download',
}

/** Saat sendirian, kamera hanya menyala di Lobby dan Sesi Foto (SPEC bagian 7). */
export function stepNeedsCamera(step: RoomStep): boolean {
  return step === 'lobby' || step === 'session'
}
