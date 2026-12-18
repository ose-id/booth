import { describe, expect, it } from 'vitest'
import { nextTick, ref } from 'vue'
import * as Y from 'yjs'
import { useSharedNav } from '@/composables/useSharedNav'
import type { LayoutId } from '@/data/layouts'
import type { RoomStep } from '@/data/steps'

function setup(canShow: (step: RoomStep) => boolean = () => true) {
  const doc = new Y.Doc()
  const meta = doc.getMap<unknown>('meta')
  const step = ref<RoomStep>('lobby')
  const layoutId = ref<LayoutId | null>(null)
  const nav = useSharedNav({
    doc,
    meta,
    step,
    layoutId,
    canShow,
    setLayout: (id) => (layoutId.value = id),
    clearLayout: () => (layoutId.value = null),
  })
  return { doc, meta, step, layoutId, nav }
}

describe('langkah dan layout bersama', () => {
  it('langkah dari teman diterapkan', () => {
    const { doc, meta, step } = setup()
    doc.transact(() => meta.set('step', 'layout'), 'remote')
    expect(step.value).toBe('layout')
  })

  it('langkah lokal ditulis ke meta', async () => {
    const { meta, step } = setup()
    step.value = 'layout'
    await nextTick()
    expect(meta.get('step')).toBe('layout')
  })

  it('layout diterapkan sebelum langkah yang memakainya', () => {
    const { doc, meta, step, layoutId } = setup(
      (next) => next !== 'session' || layoutId.value !== null,
    )
    doc.transact(() => {
      meta.set('layout', 'grid-2x2')
      meta.set('step', 'session')
    }, 'remote')
    expect(layoutId.value).toBe('grid-2x2')
    expect(step.value).toBe('session')
  })

  it('langkah yang belum bisa ditampilkan diabaikan', () => {
    const { doc, meta, step } = setup((next) => next === 'lobby' || next === 'layout')
    doc.transact(() => meta.set('step', 'download'), 'remote')
    expect(step.value).toBe('lobby')
  })

  it('perubahan meta lain tidak menimpa langkah lokal yang belum tertulis', async () => {
    const { doc, meta, step } = setup()
    doc.transact(() => meta.set('step', 'session'), 'remote')
    expect(step.value).toBe('session')
    step.value = 'review'
    doc.transact(() => meta.set('countdown', { id: 'a', at: 0, by: 'host' }), 'nav')
    doc.transact(() => meta.delete('countdown'), 'remote')
    expect(step.value).toBe('review')
    await nextTick()
    expect(meta.get('step')).toBe('review')
  })

  it('langkah teman yang tertunda diikuti setelah refresh', () => {
    let ready = false
    const { doc, meta, step, nav } = setup((next) => next !== 'review' || ready)
    doc.transact(() => meta.set('step', 'review'), 'remote')
    expect(step.value).toBe('lobby')
    ready = true
    nav.refresh()
    expect(step.value).toBe('review')
  })

  it('refresh tidak menerapkan langkah lama kalau tidak ada yang tertunda', () => {
    const { doc, meta, step, nav } = setup()
    doc.transact(() => meta.set('step', 'session'), 'remote')
    step.value = 'review'
    nav.refresh()
    expect(step.value).toBe('review')
  })

  it('layout kosong dari teman mengosongkan layout', () => {
    const { doc, meta, layoutId } = setup()
    doc.transact(() => meta.set('layout', 'strip-3'), 'remote')
    expect(layoutId.value).toBe('strip-3')
    doc.transact(() => meta.set('layout', ''), 'remote')
    expect(layoutId.value).toBeNull()
  })
})
