import { describe, expect, it } from 'vitest'
import { createRoomKey } from '@/collab/ids'
import {
  deriveRoomKey,
  hashHostToken,
  openBytes,
  openJson,
  sealBytes,
  sealJson,
} from '@/collab/crypto'

describe('enkripsi sesi', () => {
  it('pesan JSON bisa dibuka dengan kunci yang sama', async () => {
    const key = await deriveRoomKey(createRoomKey())
    const sealed = await sealJson(key, { kind: 'ice', data: 'x' })
    await expect(openJson(key, sealed)).resolves.toEqual({ kind: 'ice', data: 'x' })
  })

  it('kunci lain tidak bisa membuka pesan', async () => {
    const first = await deriveRoomKey(createRoomKey())
    const other = await deriveRoomKey(createRoomKey())
    const sealed = await sealJson(first, { ok: true })
    await expect(openJson(other, sealed)).resolves.toBeNull()
  })

  it('bytes yang dirusak ditolak', async () => {
    const key = await deriveRoomKey(createRoomKey())
    const sealed = await sealBytes(key, new Uint8Array([1, 2, 3]))
    sealed[sealed.length - 1] = (sealed[sealed.length - 1] ?? 0) ^ 0xff
    await expect(openBytes(key, sealed)).resolves.toBeNull()
  })

  it('hash penanda pembuat berukuran 43 karakter base64url', async () => {
    const hash = await hashHostToken('contoh-token')
    expect(hash).toMatch(/^[A-Za-z0-9_-]{43}$/)
  })
})
