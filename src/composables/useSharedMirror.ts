import { onScopeDispose, shallowRef, watch } from 'vue'
import type * as Y from 'yjs'
import { NAV_ORIGIN } from './useSharedNav'

type Role = 'host' | 'guest'

const KEYS: Record<Role, string> = { host: 'mirrorHost', guest: 'mirrorGuest' }

/**
 * Apakah kamera tiap orang dicerminkan (kamera depan). Dibagi lewat meta Yjs supaya sisi teman
 * tampil dan tersimpan dengan arah yang sama seperti di layarnya sendiri (SPEC bagian 7),
 * siapa pun yang mengambil foto.
 */
export function useSharedMirror(
  doc: Y.Doc,
  meta: Y.Map<unknown>,
  role: Role,
  ownMirrored: () => boolean,
) {
  const friendKey = KEYS[role === 'host' ? 'guest' : 'host']
  const ownKey = KEYS[role]
  // Belum ada kabar dari teman: anggap kamera depan, yang paling umum.
  const friendMirrored = shallowRef(true)

  function apply(): void {
    const value = meta.get(friendKey)
    friendMirrored.value = typeof value === 'boolean' ? value : true
  }

  meta.observe(apply)
  onScopeDispose(() => meta.unobserve(apply))
  apply()

  watch(
    ownMirrored,
    (value) => {
      if (meta.get(ownKey) !== value) doc.transact(() => meta.set(ownKey, value), NAV_ORIGIN)
    },
    { immediate: true },
  )

  return { friendMirrored }
}
