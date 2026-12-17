import { AppError, type ErrorKind } from '@/lib/errors'

/** Pesan dari server perantara. Payload selalu berupa string (terenkripsi atau kode presence). */
export interface SignalMessage {
  type: string
  payload: string
}

/** Kode penutupan dari Worker (lihat worker/src/protocol.ts). */
const CLOSE_KIND: Record<number, ErrorKind> = {
  4003: 'session-full',
  4004: 'session-not-found',
  4006: 'join-rejected',
  4007: 'session-ended',
}

export interface SignalOptions {
  baseUrl: string
  kode: string
  role: 'host' | 'guest'
  /** Hash penanda pembuat, hanya untuk host. */
  hostHash?: string
  onMessage: (message: SignalMessage) => void
  onOpen: () => void
  /** Dipanggil sekali saat koneksi tertutup. error null berarti tutup normal. */
  onClose: (error: AppError | null) => void
}

export interface SignalLink {
  send: (message: SignalMessage) => void
  close: () => void
}

export function signalUrl(
  baseUrl: string,
  kode: string,
  role: 'host' | 'guest',
  hostHash?: string,
): string {
  const url = new URL(`/ws/${kode}`, baseUrl)
  url.protocol = url.protocol === 'http:' ? 'ws:' : 'wss:'
  url.searchParams.set('role', role)
  if (hostHash) url.searchParams.set('token', hostHash)
  return url.toString()
}

export function connectSignal(options: SignalOptions): SignalLink {
  const socket = new WebSocket(
    signalUrl(options.baseUrl, options.kode, options.role, options.hostHash),
  )
  let closed = false

  socket.addEventListener('open', () => options.onOpen())
  socket.addEventListener('message', (event) => {
    if (typeof event.data !== 'string') return
    try {
      const parsed = JSON.parse(event.data) as SignalMessage
      if (typeof parsed.type === 'string' && typeof parsed.payload === 'string') {
        options.onMessage(parsed)
      }
    } catch {
      // Pesan yang bukan JSON dari server diabaikan.
    }
  })
  socket.addEventListener('close', (event) => {
    if (closed) return
    closed = true
    const kind = CLOSE_KIND[event.code]
    if (kind) {
      options.onClose(new AppError(kind))
    } else if (event.code === 1000 || event.code === 1005) {
      options.onClose(null)
    } else {
      options.onClose(new AppError('signal-unavailable', { original: event.code }))
    }
  })
  socket.addEventListener('error', () => {
    // Error jaringan selalu diikuti event close, jadi penanganannya ada di sana.
  })

  return {
    send(message) {
      if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message))
    },
    close() {
      closed = true
      socket.close(1000, 'selesai')
    },
  }
}
