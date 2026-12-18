import { describe, expect, it } from 'vitest'
import * as Y from 'yjs'
import { useSharedRetake } from '@/composables/useSharedRetake'

function setup() {
  const doc = new Y.Doc()
  const meta = doc.getMap<unknown>('meta')
  const retake = useSharedRetake(doc, meta)
  return { doc, meta, retake }
}

describe('ambil ulang bersama', () => {
  it('awalnya tidak sedang mengambil ulang', () => {
    const { retake } = setup()
    expect(retake.index.value).toBeNull()
  })

  it('indeks dari teman diterapkan', () => {
    const { doc, meta, retake } = setup()
    doc.transact(() => meta.set('retake', 2), 'remote')
    expect(retake.index.value).toBe(2)
    doc.transact(() => meta.delete('retake'), 'remote')
    expect(retake.index.value).toBeNull()
  })

  it('indeks sendiri ditulis ke meta dan dihapus saat selesai', () => {
    const { meta, retake } = setup()
    retake.set(1)
    expect(meta.get('retake')).toBe(1)
    retake.set(null)
    expect(meta.has('retake')).toBe(false)
  })

  it('nilai yang tidak sah dari teman diabaikan', () => {
    const { doc, meta, retake } = setup()
    for (const bad of [-1, 1.5, 999, '2', null]) {
      doc.transact(() => meta.set('retake', bad), 'remote')
      expect(retake.index.value).toBeNull()
    }
  })

  it('dua perangkat melihat indeks yang sama', () => {
    const host = setup()
    const guest = setup()
    host.doc.on('update', (update: Uint8Array) => Y.applyUpdate(guest.doc, update, 'remote'))
    host.retake.set(0)
    expect(guest.retake.index.value).toBe(0)
  })
})
