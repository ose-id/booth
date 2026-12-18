import { describe, expect, it, vi } from 'vitest'
import * as Y from 'yjs'
import { deriveRoomKey, openJson, sealJson } from '@/collab/crypto'
import { createRoomKey } from '@/collab/ids'
import { PeerLink, type LinkStatus } from '@/collab/peerLink'
import type { SignalMessage } from '@/collab/signalClient'

async function guest() {
  const key = await deriveRoomKey(createRoomKey())
  const sent: SignalMessage[] = []
  const onStatus = vi.fn<(status: LinkStatus) => void>()
  const link = new PeerLink({
    doc: new Y.Doc(),
    key,
    role: 'guest',
    guestId: 'tamu-1',
    iceServers: [],
    localStream: null,
    onRemoteStream: () => undefined,
    onKnock: () => undefined,
    onFocus: () => undefined,
    onPhoto: () => undefined,
    onFileOpen: () => undefined,
    send: (message) => sent.push(message),
    onStatus,
  })
  const kinds = async () =>
    Promise.all(
      sent.map(async (message) => (await openJson(key, message.payload)) as { kind: string }),
    )
  return { key, link, sent, kinds, onStatus }
}

/** Menunggu pesan sinyal yang dienkripsi secara asinkron. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 20))

describe('tamu saat pembuat kembali', () => {
  it('belum menekan Gabung: tidak mengetuk', async () => {
    const { link, sent } = await guest()
    link.handlePresence('host-joined')
    await settle()
    expect(sent).toHaveLength(0)
  })

  it('sudah menekan Gabung: mengetuk lagi setelah pembuat terputus lalu kembali', async () => {
    const { link, kinds } = await guest()
    link.knock()
    link.handlePresence('host-left')
    link.handlePresence('host-joined')
    await settle()
    expect((await kinds()).map((item) => item.kind)).toEqual(['hello', 'hello'])
  })

  it('ditolak: tidak mengetuk lagi', async () => {
    const { key, link, kinds, onStatus } = await guest()
    link.knock()
    await link.handleSignal(await sealJson(key, { kind: 'rejected' }))
    expect(onStatus).toHaveBeenLastCalledWith('rejected')
    link.handlePresence('host-joined')
    await settle()
    expect((await kinds()).map((item) => item.kind)).toEqual(['hello'])
  })
})
