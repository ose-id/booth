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

  it('penanda basi (lebih dari 10 detik) diabaikan', () => {
    const { doc, meta, sync } = setup()
    doc.transact(
      () => meta.set('countdown', { id: 'old', at: Date.now() - 20_000, by: 'guest' }),
      'remote',
    )
    expect(sync.remote.value).toBeNull()
  })

  it('pencatatan tekan pertama: start menyimpan waktu dan pending mengembalikannya', () => {
    const { sync } = setup()
    const started = sync.start('host')
    expect(sync.pending()).toEqual(started)
    sync.finish()
    expect(sync.pending()).toBeNull()
  })
})
