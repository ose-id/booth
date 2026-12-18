import { onScopeDispose, shallowRef } from 'vue'
import type * as Y from 'yjs'
import { NAV_ORIGIN } from './useSharedNav'

export type Subject = 'host' | 'guest'

function isSubject(value: unknown): value is Subject {
  return value === 'host' || value === 'guest'
}

/**
 * Siapa yang sedang difoto. Foto selalu diambil di perangkat orang ini (SPEC bagian 7).
 * Kalau belum ada yang memilih, pembuat sesi yang difoto.
 */
export function useSharedSubject(doc: Y.Doc, meta: Y.Map<unknown>) {
  const subject = shallowRef<Subject>('host')

  function apply(): void {
    const value = meta.get('subject')
    subject.value = isSubject(value) ? value : 'host'
  }

  meta.observe(apply)
  onScopeDispose(() => meta.unobserve(apply))
  apply()

  function set(next: Subject): void {
    doc.transact(() => meta.set('subject', next), NAV_ORIGIN)
  }

  return { subject, set }
}

export type SubjectSync = ReturnType<typeof useSharedSubject>
