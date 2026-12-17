import { computed, onScopeDispose, shallowRef } from 'vue'
import { LAYOUTS, type Layout, type LayoutId } from '@/data/layouts'

export interface Shot {
  blob: Blob
  url: string
}

/**
 * Foto sesi ini. Hanya ada di memori browser, tidak pernah dikirim atau disimpan (SPEC bagian 12.3).
 * Object URL dicabut saat sesi berakhir atau foto diganti.
 */
export function usePhotos() {
  const layoutId = shallowRef<LayoutId | null>(null)
  const shots = shallowRef<(Shot | null)[]>([])

  const layout = computed<Layout | null>(() => (layoutId.value ? LAYOUTS[layoutId.value] : null))
  const total = computed(() => shots.value.length)
  const takenCount = computed(() => shots.value.filter((shot) => shot !== null).length)
  const nextIndex = computed(() => shots.value.findIndex((shot) => shot === null))
  const complete = computed(() => total.value > 0 && nextIndex.value === -1)
  const hasShots = computed(() => takenCount.value > 0)

  function revoke(list: readonly (Shot | null)[]): void {
    for (const shot of list) if (shot) URL.revokeObjectURL(shot.url)
  }

  /** Mengganti layout menghapus semua foto. Pemanggil harus minta konfirmasi dulu kalau ada foto. */
  function chooseLayout(id: LayoutId): boolean {
    if (id === layoutId.value) return false
    revoke(shots.value)
    layoutId.value = id
    shots.value = Array.from({ length: LAYOUTS[id].slots.length }, () => null)
    return true
  }

  /** Mulai dari awal: layout dan semua foto dihapus. */
  function reset(): void {
    revoke(shots.value)
    layoutId.value = null
    shots.value = []
  }

  function setShot(index: number, blob: Blob): void {
    const current = shots.value
    if (index < 0 || index >= current.length) {
      throw new RangeError(`Foto ke-${index + 1} tidak ada di layout ini`)
    }
    const next = [...current]
    const previous = next[index]
    if (previous) URL.revokeObjectURL(previous.url)
    next[index] = { blob, url: URL.createObjectURL(blob) }
    shots.value = next
  }

  onScopeDispose(() => revoke(shots.value))

  return {
    layoutId,
    layout,
    shots,
    total,
    takenCount,
    nextIndex,
    complete,
    hasShots,
    chooseLayout,
    setShot,
    reset,
  }
}

export type Photos = ReturnType<typeof usePhotos>
