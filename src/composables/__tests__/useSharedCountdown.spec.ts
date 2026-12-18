import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import * as Y from 'yjs'
import { useSharedCountdown } from '@/composables/useSharedCountdown'

describe('countdown bersama', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-18T10:00:00Z'))
  })
  afterEach(() => vi.useRealTimers())

  function setup() {
    const doc = new Y.Doc()
    const meta = doc.getMap<unknown>('meta')
    const sync = useSharedCountdown(doc, meta)
    return { doc, meta, sync }
  }

  it('tekanan sendiri tidak memicu countdown teman', () => {
    const { sync } = setup()
    sync.start('host')
    expect(sync.remote.value).toBeNull()
  })

  it('penanda dari teman memicu countdown', () => {
    const { doc, meta, sync } = setup()
    doc.transact(() => meta.set('countdown', { id: 'a', at: Date.now(), by: 'guest' }), 'remote')
    expect(sync.remote.value?.id).toBe('a')
  })

  it('jam teman yang berbeda jauh tetap memicu countdown', () => {
    const { doc, meta, sync } = setup()
    doc.transact(
      () => meta.set('countdown', { id: 'skew', at: Date.now() + 60_000, by: 'guest' }),
      'remote',
    )
    expect(sync.remote.value?.id).toBe('skew')
  })

  it('penanda dihapus setelah countdown selesai, jadi teman yang baru masuk tidak ikut', () => {
    const { doc, meta, sync } = setup()
    sync.start('host')
    sync.finish()
    expect(meta.get('countdown')).toBeUndefined()

    const late = new Y.Doc()
    const lateSync = useSharedCountdown(late, late.getMap<unknown>('meta'))
    Y.applyUpdate(late, Y.encodeStateAsUpdate(doc), 'remote')
    expect(lateSync.remote.value).toBeNull()
  })

  it('penanda baru dari teman tidak ikut terhapus saat countdown kita selesai', () => {
    const { doc, meta, sync } = setup()
    sync.start('host')
    doc.transact(() => meta.set('countdown', { id: 'next', at: Date.now(), by: 'guest' }), 'remote')
    sync.finish()
    expect((meta.get('countdown') as { id: string }).id).toBe('next')
  })

  it('pencatatan tekan pertama: start menyimpan waktu dan pending mengembalikannya', () => {
    const { sync } = setup()
    const started = sync.start('host')
    expect(sync.pending()).toEqual(started)
    sync.finish()
    expect(sync.pending()).toBeNull()
  })
})
