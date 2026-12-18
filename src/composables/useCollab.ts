import { onScopeDispose, shallowRef } from 'vue'
import type * as Y from 'yjs'
import { hashHostToken, deriveRoomKey } from '@/collab/crypto'
import { PeerLink, type LinkStatus } from '@/collab/peerLink'
import { connectSignal, type SignalLink, type SignalMessage } from '@/collab/signalClient'
import { getApprovedGuests, getHostToken, rememberApprovedGuest } from '@/collab/session'
import { collabBaseUrl } from '@/collab/signal'
import { AppError } from '@/lib/errors'

export type CollabStatus = LinkStatus | 'connecting' | 'offline'

/** Server STUN publik sebagai cadangan kalau TURN dari Worker belum tersedia. */
const STUN_SERVER: RTCIceServer = { urls: 'stun:stun.cloudflare.com:3478' }
const TURN_TIMEOUT_MS = 3000

export interface CollabOptions {
  doc: Y.Doc
  kode: string
  kunci: string
  role: 'host' | 'guest'
  /** Foto yang diterima dari teman, dengan indeks slot. */
  onPhoto: (index: number, blob: Blob) => void
  /** Channel foto siap. Pemanggil mengirim ulang foto yang sudah ada lewat sendPhoto. */
  onFileReady: () => void
}

/** Penanda teman yang tetap sama selama tab yang sama, supaya izin tidak perlu diulang saat refresh. */
function guestIdFor(kode: string): string {
  const key = 'booth.guest.' + kode
  const saved = sessionStorage.getItem(key)
  if (saved) return saved
  const id = crypto.randomUUID()
  sessionStorage.setItem(key, id)
  return id
}

/**
 * Menyambungkan dokumen desain ke teman lewat server perantara dan WebRTC.
 * Dipanggil sekali per ruangan. Kalau alamat server belum diatur, status langsung offline.
 */
export function useCollab(options: CollabOptions) {
  const status = shallowRef<CollabStatus>('connecting')
  const error = shallowRef<AppError | null>(null)
  const remoteStream = shallowRef<MediaStream | null>(null)
  /** Id teman yang menunggu izin (hanya pembuat). */
  const knock = shallowRef<string | null>(null)
  /** Elemen yang sedang dipilih teman. */
  const remoteFocus = shallowRef<string | null>(null)
  let localStream: MediaStream | null = null
  let signal: SignalLink | null = null
  let peer: PeerLink | null = null
  let stopped = false

  /** Kamera dan mikrofon kita. Dipanggil tiap kali stream kamera berganti. */
  function setLocalStream(stream: MediaStream | null): void {
    localStream = stream
    peer?.setLocalStream(stream)
  }

  const baseUrl = collabBaseUrl()
  if (!baseUrl) {
    status.value = 'offline'
    error.value = new AppError('signal-unavailable')
  } else {
    void start(baseUrl)
  }

  async function start(url: string): Promise<void> {
    const key = await deriveRoomKey(options.kunci)
    const hostToken = options.role === 'host' ? getHostToken(options.kode) : null
    const hostHash = hostToken ? await hashHostToken(hostToken) : undefined
    if (stopped) return

    let resolveTurn: (servers: RTCIceServer[]) => void = () => undefined
    const turnReady = new Promise<RTCIceServer[]>((resolve) => (resolveTurn = resolve))
    const timer = setTimeout(() => resolveTurn([]), TURN_TIMEOUT_MS)

    let sendSignal: (message: SignalMessage) => void = () => undefined
    peer = new PeerLink({
      doc: options.doc,
      key,
      role: options.role,
      guestId: guestIdFor(options.kode),
      iceServers: [STUN_SERVER],
      localStream,
      onRemoteStream: (stream) => (remoteStream.value = stream),
      onKnock: (id) => (knock.value = id),
      onFocus: (id) => (remoteFocus.value = id),
      onPhoto: options.onPhoto,
      onFileOpen: options.onFileReady,
      approvedGuests: options.role === 'host' ? getApprovedGuests(options.kode) : [],
      onApproved: (id) => rememberApprovedGuest(options.kode, id),
      send: (message) => sendSignal(message),
      onStatus: (next: LinkStatus) => {
        status.value = next
        // Teman terputus: kunci elemen yang ia pilih dilepas (SPEC 9.1).
        if (next !== 'linked') remoteFocus.value = null
      },
    })

    signal = connectSignal({
      baseUrl: url,
      kode: options.kode,
      role: options.role,
      hostHash,
      onOpen: () => {
        status.value = 'waiting'
        signal?.send({ type: 'turn-request', payload: '' })
      },
      onMessage: (message) => {
        if (message.type === 'turn') {
          clearTimeout(timer)
          resolveTurn(parseIceServers(message.payload))
        } else if (message.type === 'presence') {
          peer?.handlePresence(message.payload)
        } else if (message.type === 'sig') {
          void peer?.handleSignal(message.payload)
        }
      },
      onClose: (closeError) => {
        if (stopped) return
        status.value = 'offline'
        error.value = closeError
        remoteFocus.value = null
        peer?.destroy()
      },
    })
    sendSignal = (message) => signal?.send(message)

    const turnServers = await turnReady
    if (stopped || !peer) return
    // TURN dipasang setelah koneksi sinyal siap. Peer memakai daftar ini untuk offer berikutnya.
    peer.setIceServers([STUN_SERVER, ...turnServers])
  }

  function stop(): void {
    stopped = true
    peer?.destroy()
    signal?.close()
    peer = null
    signal = null
    remoteStream.value = null
  }

  onScopeDispose(stop)

  /** Mengirim foto ke teman. Diabaikan kalau belum tersambung. */
  function sendPhoto(index: number, blob: Blob): void {
    peer?.sendPhoto(index, blob)
  }

  /** Memberi tahu teman elemen mana yang sedang dipilih. */
  function sendFocus(id: string | null): void {
    peer?.sendFocus(id)
  }

  /** Tamu menekan Gabung: mengetuk pintu pembuat. */
  function join(): void {
    peer?.knock()
  }

  /** Pembuat mengizinkan atau menolak teman yang menunggu. */
  function approve(): void {
    peer?.approve()
  }
  function reject(): void {
    peer?.reject()
  }

  return {
    status,
    error,
    remoteStream,
    knock,
    setLocalStream,
    sendPhoto,
    join,
    sendFocus,
    remoteFocus,
    approve,
    reject,
    stop,
  }
}

/** Mengubah balasan TURN dari Worker menjadi daftar RTCIceServer. Balasan rusak menghasilkan daftar kosong. */
export function parseIceServers(payload: string): RTCIceServer[] {
  try {
    const value: unknown = JSON.parse(payload)
    const list = Array.isArray(value) ? value : [value]
    return list.filter(
      (item): item is RTCIceServer => typeof item === 'object' && item !== null && 'urls' in item,
    )
  } catch {
    return []
  }
}
