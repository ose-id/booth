import { onScopeDispose, shallowRef } from 'vue'
import type * as Y from 'yjs'
import { NAV_ORIGIN } from './useSharedNav'

/** Penanda mulai countdown. `at` adalah waktu tekan di perangkat penekan (ms). */
export interface CountdownStart {
  id: string
  at: number
  /** Peran yang menekan Ambil Foto. */
  by: 'host' | 'guest'
}

function isStart(value: unknown): value is CountdownStart {
  if (typeof value !== 'object' || value === null) return false
  const { id, at } = value as Record<string, unknown>
  const by = (value as Record<string, unknown>).by
  return typeof id === 'string' && typeof at === 'number' && (by === 'host' || by === 'guest')
}

/**
 * Countdown bersama lewat meta Yjs. Tekan pertama yang dipakai: kalau dua orang menekan
 * hampir bersamaan, penanda dengan waktu tekan paling awal menang.
 *
 * Penanda dihapus oleh penekannya setelah countdown selesai, jadi teman yang baru masuk tidak
 * ikut countdown lama. Jam kedua perangkat tidak dibandingkan, karena bisa berbeda jauh.
 */
export function useSharedCountdown(doc: Y.Doc, meta: Y.Map<unknown>) {
  /** Countdown dari teman. Setiap penanda baru menghasilkan objek baru. */
  const remote = shallowRef<CountdownStart | null>(null)
  let localStart: CountdownStart | null = null
  let seen: string | null = null

  function observe(): void {
    const value = meta.get('countdown')
    if (!isStart(value) || value.id === seen) return
    seen = value.id
    remote.value = { ...value }
  }

  meta.observe(observe)
  onScopeDispose(() => meta.unobserve(observe))

  /** Menekan Ambil Foto: tulis penanda supaya teman ikut countdown. */
  function start(by: 'host' | 'guest'): CountdownStart {
    const value: CountdownStart = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
      at: Date.now(),
      by,
    }
    seen = value.id
    localStart = value
    doc.transact(() => meta.set('countdown', value), NAV_ORIGIN)
    return value
  }

  /** Waktu tekan kita yang sedang berjalan, atau null. */
  function pending(): CountdownStart | null {
    return localStart
  }

  /** Countdown kita selesai. Penanda dihapus, kecuali sudah diganti penanda baru dari teman. */
  function finish(): void {
    const mine = localStart
    localStart = null
    const current = meta.get('countdown')
    if (mine && isStart(current) && current.id === mine.id) {
      doc.transact(() => meta.delete('countdown'), NAV_ORIGIN)
    }
  }

  return { remote, start, pending, finish }
}

export type CountdownSync = ReturnType<typeof useSharedCountdown>
