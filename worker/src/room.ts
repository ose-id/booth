import { DurableObject } from 'cloudflare:workers'
import { CLOSE, parseRelayMessage } from './protocol'

/** Waktu tunggu saat pembuat terputus sebelum sesi berakhir. */
const HOST_GRACE_MS = 10 * 60 * 1000
/** Masa berlaku kredensial TURN, detik. Hanya untuk koneksi di dalam ruangan. */
const TURN_TTL_SECONDS = 3600

export interface RoomEnv {
  ROOMS: DurableObjectNamespace<Room>
  ALLOWED_ORIGINS: string
  TURN_KEY_ID: string
  TURN_KEY_API_TOKEN: string
}

type Role = 'host' | 'guest'

/**
 * Satu ruangan = satu Durable Object. Hanya meneruskan pesan terenkripsi di antara dua
 * perangkat. Tidak membaca isi payload.
 */
export class Room extends DurableObject<RoomEnv> {
  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url)
    if (request.headers.get('Upgrade') !== 'websocket') {
      return new Response('Expected WebSocket', { status: 426 })
    }
    const role = url.searchParams.get('role') as Role | null
    const token = url.searchParams.get('token')
    if (role !== 'host' && role !== 'guest') return this.rejectSocket(CLOSE.forbidden, 'Peran tidak dikenal')

    const sockets = this.ctx.getWebSockets()
    const active = await this.ctx.storage.get<boolean>('active')
    const hostToken = await this.ctx.storage.get<string>('hostToken')

    if (role === 'host') {
      if (!active) {
        // Ruangan baru hanya dibuat oleh pembuat sesi.
        if (!token) return this.rejectSocket(CLOSE.forbidden, 'Token pembuat tidak ada')
        await this.ctx.storage.put({ active: true, hostToken: token })
      } else if (token !== hostToken) {
        return this.rejectSocket(CLOSE.forbidden, 'Bukan pembuat sesi')
      }
    } else {
      if (!active) return this.rejectSocket(CLOSE.notFound, 'Sesi tidak ditemukan')
    }

    if (sockets.length >= 2) return this.rejectSocket(CLOSE.full, 'Sesi penuh')

    const pair = new WebSocketPair()
    const [client, server] = Object.values(pair)
    this.ctx.acceptWebSocket(server, [role])
    if (role === 'host') await this.ctx.storage.deleteAlarm()
    this.notifyOthers(server, { type: 'presence', payload: role === 'host' ? 'host-joined' : 'guest-joined' })
    return new Response(null, { status: 101, webSocket: client })
  }

  async webSocketMessage(ws: WebSocket, message: string | ArrayBuffer): Promise<void> {
    if (typeof message !== 'string') return this.close(ws, CLOSE.tooLarge, 'Format pesan salah')
    const parsed = parseRelayMessage(message)
    if (!parsed) return this.close(ws, CLOSE.tooLarge, 'Pesan tidak valid atau terlalu besar')

    if (parsed.type === 'turn-request') {
      const iceServers = await this.createTurnCredentials()
      ws.send(JSON.stringify({ type: 'turn', payload: JSON.stringify(iceServers) }))
      return
    }
    if (parsed.type === 'end' && this.ctx.getTags(ws).includes('host')) {
      await this.endSession('Sesi diakhiri oleh pembuat')
      return
    }
    this.notifyOthers(ws, parsed)
  }

  async webSocketClose(ws: WebSocket, code: number): Promise<void> {
    const tags = this.ctx.getTags(ws)
    this.notifyOthers(ws, { type: 'presence', payload: tags.includes('host') ? 'host-left' : 'guest-left' })
    if (code === CLOSE.replaced || code === CLOSE.ended) return
    const hostStillHere = this.ctx.getWebSockets('host').length > 0
    if (!hostStillHere) {
      // Pembuat terputus: beri waktu untuk kembali sebelum sesi berakhir.
      await this.ctx.storage.setAlarm(Date.now() + HOST_GRACE_MS)
    }
  }

  async alarm(): Promise<void> {
    if (this.ctx.getWebSockets('host').length === 0) await this.endSession('Waktu tunggu habis')
  }

  /** Koneksi ditolak tetap di-accept lalu langsung ditutup, supaya browser menerima kode penutupan. */
  private rejectSocket(code: number, reason: string): Response {
    const [client, server] = Object.values(new WebSocketPair())
    server.accept()
    server.close(code, reason)
    return new Response(null, { status: 101, webSocket: client })
  }

  private async endSession(reason: string): Promise<void> {
    for (const ws of this.ctx.getWebSockets()) this.close(ws, CLOSE.ended, reason)
    await this.ctx.storage.deleteAll()
  }

  private notifyOthers(sender: WebSocket, message: { type: string; payload: string }): void {
    const data = JSON.stringify(message)
    for (const ws of this.ctx.getWebSockets()) {
      if (ws !== sender) ws.send(data)
    }
  }

  private close(ws: WebSocket, code: number, reason: string): void {
    try {
      ws.close(code, reason)
    } catch {
      // Socket sudah tertutup, tidak perlu ditangani.
    }
  }

  /** Meminta kredensial TURN sementara dari Cloudflare Realtime. Secret tidak pernah keluar dari sini. */
  private async createTurnCredentials(): Promise<unknown> {
    const response = await fetch(
      `https://rtc.live.cloudflare.com/v1/turn/keys/${this.env.TURN_KEY_ID}/credentials/generate-ice-servers`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.env.TURN_KEY_API_TOKEN}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ ttl: TURN_TTL_SECONDS }),
      },
    )
    if (!response.ok) throw new Error(`TURN gagal: ${response.status}`)
    const body = (await response.json()) as { iceServers: unknown }
    return body.iceServers
  }
}
