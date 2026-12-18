import { describe, expect, it } from 'vitest'
import * as Y from 'yjs'
import { useSharedSubject } from '@/composables/useSharedSubject'

describe('siapa yang difoto', () => {
  function setup() {
    const doc = new Y.Doc()
    const meta = doc.getMap<unknown>('meta')
    return { doc, meta, sync: useSharedSubject(doc, meta) }
  }

  it('default pembuat sesi yang difoto', () => {
    expect(setup().sync.subject.value).toBe('host')
  })

  it('perubahan dari teman diterapkan', () => {
    const { doc, meta, sync } = setup()
    doc.transact(() => meta.set('subject', 'guest'), 'remote')
    expect(sync.subject.value).toBe('guest')
  })

  it('nilai rusak kembali ke pembuat sesi', () => {
    const { doc, meta, sync } = setup()
    doc.transact(() => meta.set('subject', 'bukan-peran'), 'remote')
    expect(sync.subject.value).toBe('host')
  })

  it('set menulis ke meta', () => {
    const { meta, sync } = setup()
    sync.set('guest')
    expect(meta.get('subject')).toBe('guest')
    expect(sync.subject.value).toBe('guest')
  })
})
