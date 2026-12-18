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

/** Countdown yang dibuka lebih dari 10 detik lalu dianggap basi (misalnya saat baru bergabung). */
const FRESH_MS = 10_000

function isStart(value: unknown): value is CountdownStart {
  if (typeof value !== 'object' || value === null) return false
  const { id, at } = value as Record<string, unknown>
  const by = (value as Record<string, unknown>).by
  return typeof id === 'string' && typeof at === 'number' && (by === 'host' || by === 'guest')
}

/**
 * Countdown bersama lewat meta Yjs. Tekan pertama yang dipakai: kalau dua orang menekan
 * hampir bersamaan, penanda dengan waktu tekan paling awal menang.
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
    if (Math.abs(Date.now() - value.at) > FRESH_MS) return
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

  function finish(): void {
    localStart = null
  }

  return { remote, start, pending, finish }
}

export type CountdownSync = ReturnType<typeof useSharedCountdown>
