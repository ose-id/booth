import { onScopeDispose, shallowRef } from 'vue'
import type * as Y from 'yjs'
import { NAV_ORIGIN } from './useSharedNav'

/** Batas indeks foto yang diterima dari teman. Layout terbesar jauh di bawah ini. */
const MAX_INDEX = 64

function isIndex(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < MAX_INDEX
}

/**
 * Foto yang sedang diambil ulang (SPEC bagian 8), disamakan lewat meta Yjs. Kedua layar
 * menampilkan judul "Ambil ulang foto N", dan foto baru masuk ke slot yang sama di kedua perangkat,
 * siapa pun yang difoto. Null berarti sedang tidak mengambil ulang.
 */
export function useSharedRetake(doc: Y.Doc, meta: Y.Map<unknown>) {
  const index = shallowRef<number | null>(null)

  function apply(): void {
    const value = meta.get('retake')
    index.value = isIndex(value) ? value : null
  }

  meta.observe(apply)
  onScopeDispose(() => meta.unobserve(apply))
  apply()

  function set(next: number | null): void {
    index.value = next
    if ((meta.get('retake') ?? null) === next) return
    doc.transact(() => {
      if (next === null) meta.delete('retake')
      else meta.set('retake', next)
    }, NAV_ORIGIN)
  }

  return { index, set }
}
