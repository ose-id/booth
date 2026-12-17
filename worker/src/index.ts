import { isAllowedOrigin, isValidHostToken, isValidRoomId } from './protocol'
import type { RoomEnv } from './room'

export { Room } from './room'

/** Batas upgrade WebSocket per alamat IP per menit. Hitungannya per isolate Worker. */
const RATE_WINDOW_MS = 60_000
const RATE_LIMIT = 30
const hits = new Map<string, { count: number; start: number }>()

function overRateLimit(ip: string, now: number): boolean {
  const entry = hits.get(ip)
  if (!entry || now - entry.start >= RATE_WINDOW_MS) {
    hits.set(ip, { count: 1, start: now })
    return false
  }
  entry.count += 1
  return entry.count > RATE_LIMIT
}

export default {
  async fetch(request: Request, env: RoomEnv): Promise<Response> {
    const url = new URL(request.url)
    const match = /^\/ws\/([^/]+)$/.exec(url.pathname)
    if (!match) return new Response('Tidak ditemukan', { status: 404 })

    const allowed = env.ALLOWED_ORIGINS.split(',').map((item) => item.trim())
    if (!isAllowedOrigin(request.headers.get('Origin'), allowed)) {
      return new Response('Origin tidak diizinkan', { status: 403 })
    }
    const roomId = match[1]
    if (!isValidRoomId(roomId)) return new Response('Kode ruangan salah', { status: 400 })

    const role = url.searchParams.get('role')
    const token = url.searchParams.get('token')
    if (role === 'host' && !isValidHostToken(token)) {
      return new Response('Token pembuat salah', { status: 400 })
    }

    const ip = request.headers.get('CF-Connecting-IP') ?? 'unknown'
    if (overRateLimit(ip, Date.now())) return new Response('Terlalu sering', { status: 429 })

    const stub = env.ROOMS.get(env.ROOMS.idFromName(roomId))
    return stub.fetch(request)
  },
}
