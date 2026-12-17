/**
 * Bunyi beep dengan Web Audio API, tanpa file audio (SPEC bagian 7).
 * Browser hanya mengizinkan audio setelah ada interaksi user, jadi konteksnya
 * dibuat saat tombol "Ambil Foto" ditekan.
 */

type AudioContextConstructor = typeof AudioContext

let context: AudioContext | null = null

function audioConstructor(): AudioContextConstructor | undefined {
  if (typeof window === 'undefined') return undefined
  return (
    window.AudioContext ??
    (window as Window & { webkitAudioContext?: AudioContextConstructor }).webkitAudioContext
  )
}

/** Menyalakan audio. Promise-nya selesai setelah konteks benar-benar berjalan. */
export function unlockAudio(): Promise<void> {
  if (!context) {
    const Constructor = audioConstructor()
    if (!Constructor) return Promise.resolve()
    context = new Constructor()
  }
  if (context.state === 'suspended') {
    return context.resume().catch(() => undefined)
  }
  return Promise.resolve()
}

export function beep(frequency = 880, durationMs = 140): void {
  const ctx = context
  if (!ctx || ctx.state !== 'running') return
  const oscillator = ctx.createOscillator()
  const gain = ctx.createGain()
  const now = ctx.currentTime
  oscillator.frequency.value = frequency
  gain.gain.setValueAtTime(0.0001, now)
  gain.gain.exponentialRampToValueAtTime(0.3, now + 0.01)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationMs / 1000)
  oscillator.connect(gain).connect(ctx.destination)
  oscillator.start(now)
  oscillator.stop(now + durationMs / 1000 + 0.02)
}
