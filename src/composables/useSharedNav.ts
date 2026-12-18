import { onScopeDispose, watch, type Ref } from 'vue'
import type * as Y from 'yjs'
import { LAYOUTS, type LayoutId } from '@/data/layouts'
import { ROOM_STEPS, type RoomStep } from '@/data/steps'

/** Origin untuk langkah dan layout. Tidak dicatat undo desain, tapi tetap dikirim ke teman. */
export const NAV_ORIGIN = 'nav'

export interface SharedNavOptions {
  doc: Y.Doc
  meta: Y.Map<unknown>
  step: Ref<RoomStep>
  layoutId: Ref<LayoutId | null>
  /** Foto belum dikirim antar perangkat, jadi langkah teman hanya diikuti kalau datanya sudah ada di sini. */
  canShow: (step: RoomStep) => boolean
  setLayout: (id: LayoutId) => void
  clearLayout: () => void
}

function isRoomStep(value: unknown): value is RoomStep {
  return typeof value === 'string' && (ROOM_STEPS as readonly string[]).includes(value)
}

function isLayoutId(value: unknown): value is LayoutId {
  return typeof value === 'string' && value in LAYOUTS
}

/**
 * Menyamakan langkah dan layout kedua perangkat lewat meta Yjs (SPEC bagian 16.1).
 * Perubahan dari teman diterapkan dulu ke layout, baru ke langkah, karena langkah
 * setelah layout bergantung pada layout yang sudah ada.
 */
export function useSharedNav(options: SharedNavOptions): { refresh: () => void } {
  const { doc, meta, step, layoutId } = options

  function write(key: 'step' | 'layout', value: string): void {
    doc.transact(() => meta.set(key, value), NAV_ORIGIN)
  }

  /** Langkah dari teman yang belum bisa ditampilkan di sini, misalnya karena foto belum tiba. */
  let deferred: RoomStep | null = null

  function apply(): void {
    const remoteLayout = meta.get('layout')
    if (remoteLayout === '') {
      if (layoutId.value !== null) options.clearLayout()
    } else if (isLayoutId(remoteLayout) && remoteLayout !== layoutId.value) {
      options.setLayout(remoteLayout)
    }

    const remoteStep = meta.get('step')
    if (!isRoomStep(remoteStep) || remoteStep === step.value) {
      deferred = null
    } else if (options.canShow(remoteStep)) {
      deferred = null
      step.value = remoteStep
    } else {
      deferred = remoteStep
    }
  }

  /**
   * Mencoba lagi langkah teman yang tadi tertunda. Hanya kalau dokumen masih meminta langkah itu,
   * supaya perubahan langkah kita sendiri yang belum tertulis tidak tertimpa.
   */
  function refresh(): void {
    if (deferred !== null && meta.get('step') === deferred) apply()
  }

  /**
   * Hanya perubahan langkah atau layout dari teman yang diterapkan. Perubahan meta lain (countdown,
   * cermin, desain) atau tulisan kita sendiri tidak boleh membaca ulang langkah, karena langkah
   * lokal yang baru diubah mungkin belum tertulis ke meta dan akan tertimpa nilai lama.
   */
  function onMeta(event: Y.YMapEvent<unknown>): void {
    if (event.transaction.origin === NAV_ORIGIN) return
    if (!event.keysChanged.has('step') && !event.keysChanged.has('layout')) return
    apply()
  }

  meta.observe(onMeta)
  onScopeDispose(() => meta.unobserve(onMeta))
  apply()

  watch(step, (next) => {
    if (meta.get('step') !== next) write('step', next)
  })
  watch(layoutId, (next) => {
    const value = next ?? ''
    if (meta.get('layout') !== value) write('layout', value)
  })

  return { refresh }
}
