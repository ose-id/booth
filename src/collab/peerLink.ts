import * as Y from 'yjs'
import { openBytes, openJson, sealBytes, sealJson } from './crypto'
import type { SignalMessage } from './signalClient'

/** Origin untuk perubahan yang datang dari teman. Tidak ikut dicatat undo milik kita. */
export const REMOTE_ORIGIN = 'remote'

export type LinkStatus = 'waiting' | 'linking' | 'linked' | 'failed'

/** Pesan yang dikirim di dalam sinyal terenkripsi. */
type SignalKind =
  | { kind: 'hello' }
  | { kind: 'offer'; sdp: string }
  | { kind: 'answer'; sdp: string }
  | { kind: 'ice'; candidate: RTCIceCandidateInit }

export interface PeerOptions {
  doc: Y.Doc
  key: CryptoKey
  role: 'host' | 'guest'
  iceServers: RTCIceServer[]
  /** Mengirim pesan ke server perantara. */
  send: (message: SignalMessage) => void
  onStatus: (status: LinkStatus) => void
}

/** Ukuran potongan di DataChannel. Di bawah batas aman 256 KB milik browser. */
const CHUNK_BYTES = 60_000
const HEADER_BYTES = 8

/**
 * Satu koneksi WebRTC ke teman, dengan DataChannel untuk sinkron dokumen Yjs.
 * Sinyal (offer, answer, ICE) dikirim lewat server perantara dalam bentuk terenkripsi.
 * Host selalu yang membuat offer, supaya tidak terjadi dua offer bersamaan.
 */
export class PeerLink {
  private pc: RTCPeerConnection | null = null
  private channel: RTCDataChannel | null = null
  private pendingIce: RTCIceCandidateInit[] = []
  private nextMessageId = 1
  private readonly assembling = new Map<
    number,
    { total: number; parts: (Uint8Array | undefined)[] }
  >()

  private readonly onDocUpdate = (update: Uint8Array, origin: unknown) => {
    if (origin === REMOTE_ORIGIN || !this.channel || this.channel.readyState !== 'open') return
    void this.sendBytes(update)
  }

  private iceServers: RTCIceServer[]

  constructor(private readonly options: PeerOptions) {
    this.iceServers = options.iceServers
    options.doc.on('update', this.onDocUpdate)
  }

  /** Daftar server ICE untuk koneksi berikutnya (misalnya setelah TURN dari Worker tiba). */
  setIceServers(servers: RTCIceServer[]): void {
    this.iceServers = servers
  }

  /** Presence dari server: host-joined, guest-joined, host-left, guest-left. */
  handlePresence(payload: string): void {
    if (this.options.role === 'host' && payload === 'guest-joined') {
      void this.startOffer()
    } else if (this.options.role === 'guest' && payload === 'host-joined') {
      this.reset()
      this.options.onStatus('waiting')
      void this.sendSignal({ kind: 'hello' })
    } else if (payload === 'host-left' || payload === 'guest-left') {
      this.reset()
      this.options.onStatus('waiting')
    }
  }

  /** Sinyal terenkripsi dari teman. Yang tidak bisa dibuka diabaikan. */
  async handleSignal(sealed: string): Promise<void> {
    const message = (await openJson(this.options.key, sealed)) as SignalKind | null
    if (!message || typeof message !== 'object' || !('kind' in message)) return

    if (message.kind === 'hello' && this.options.role === 'host') {
      await this.startOffer()
    } else if (message.kind === 'offer' && this.options.role === 'guest') {
      await this.acceptOffer(message.sdp)
    } else if (message.kind === 'answer' && this.options.role === 'host') {
      await this.pc?.setRemoteDescription({ type: 'answer', sdp: message.sdp })
      await this.flushIce()
    } else if (message.kind === 'ice') {
      if (!this.pc) return
      if (this.pc.remoteDescription) {
        await this.pc.addIceCandidate(message.candidate).catch(() => undefined)
      } else {
        this.pendingIce.push(message.candidate)
      }
    }
  }

  destroy(): void {
    this.options.doc.off('update', this.onDocUpdate)
    this.reset()
  }

  private async startOffer(): Promise<void> {
    this.reset()
    this.options.onStatus('linking')
    const pc = this.createPeer()
    this.setupChannel(pc.createDataChannel('doc', { ordered: true }))
    const offer = await pc.createOffer()
    await pc.setLocalDescription(offer)
    await this.sendSignal({ kind: 'offer', sdp: offer.sdp ?? '' })
  }

  private async acceptOffer(sdp: string): Promise<void> {
    this.reset()
    this.options.onStatus('linking')
    const pc = this.createPeer()
    pc.addEventListener('datachannel', (event) => this.setupChannel(event.channel))
    await pc.setRemoteDescription({ type: 'offer', sdp })
    await this.flushIce()
    const answer = await pc.createAnswer()
    await pc.setLocalDescription(answer)
    await this.sendSignal({ kind: 'answer', sdp: answer.sdp ?? '' })
  }

  private createPeer(): RTCPeerConnection {
    const pc = new RTCPeerConnection({ iceServers: this.iceServers })
    pc.addEventListener('icecandidate', (event) => {
      if (event.candidate)
        void this.sendSignal({ kind: 'ice', candidate: event.candidate.toJSON() })
    })
    pc.addEventListener('connectionstatechange', () => {
      if (pc.connectionState === 'failed') {
        this.reset()
        this.options.onStatus('failed')
      }
    })
    this.pc = pc
    return pc
  }

  private setupChannel(channel: RTCDataChannel): void {
    this.channel = channel
    channel.binaryType = 'arraybuffer'
    channel.addEventListener('open', () => {
      this.options.onStatus('linked')
      // Kirim seluruh dokumen supaya teman langsung melihat keadaan yang sama.
      void this.sendBytes(Y.encodeStateAsUpdate(this.options.doc))
    })
    channel.addEventListener('close', () => {
      if (this.channel === channel) this.options.onStatus('waiting')
    })
    channel.addEventListener('message', (event) => {
      if (event.data instanceof ArrayBuffer) void this.receiveChunk(new Uint8Array(event.data))
    })
  }

  /** Mengenkripsi lalu memecah pesan menjadi potongan. Header: id pesan (4 byte), indeks dan total (2 byte masing-masing). */
  private async sendBytes(plain: Uint8Array): Promise<void> {
    const sealed = await sealBytes(this.options.key, plain)
    const channel = this.channel
    if (!channel || channel.readyState !== 'open') return
    const id = this.nextMessageId++
    const total = Math.max(1, Math.ceil(sealed.byteLength / CHUNK_BYTES))
    for (let index = 0; index < total; index++) {
      const body = sealed.subarray(index * CHUNK_BYTES, (index + 1) * CHUNK_BYTES)
      const frame = new Uint8Array(HEADER_BYTES + body.byteLength)
      const view = new DataView(frame.buffer)
      view.setUint32(0, id)
      view.setUint16(4, index)
      view.setUint16(6, total)
      frame.set(body, HEADER_BYTES)
      channel.send(frame)
    }
  }

  private async receiveChunk(frame: Uint8Array): Promise<void> {
    if (frame.byteLength < HEADER_BYTES) return
    const view = new DataView(frame.buffer, frame.byteOffset, frame.byteLength)
    const id = view.getUint32(0)
    const index = view.getUint16(4)
    const total = view.getUint16(6)
    if (total === 0 || index >= total) return

    let entry = this.assembling.get(id)
    if (!entry) {
      entry = { total, parts: Array.from({ length: total }, () => undefined) }
      this.assembling.set(id, entry)
    }
    entry.parts[index] = frame.slice(HEADER_BYTES)
    if (entry.parts.some((part) => part === undefined)) return

    this.assembling.delete(id)
    const sealed = concat(entry.parts as Uint8Array[])
    const plain = await openBytes(this.options.key, sealed)
    if (plain) Y.applyUpdate(this.options.doc, plain, REMOTE_ORIGIN)
  }

  private async sendSignal(message: SignalKind): Promise<void> {
    const payload = await sealJson(this.options.key, message)
    this.options.send({ type: 'sig', payload })
  }

  private async flushIce(): Promise<void> {
    const pc = this.pc
    if (!pc) return
    for (const candidate of this.pendingIce.splice(0)) {
      await pc.addIceCandidate(candidate).catch(() => undefined)
    }
  }

  private reset(): void {
    this.channel?.close()
    this.pc?.close()
    this.channel = null
    this.pc = null
    this.pendingIce = []
    this.assembling.clear()
  }
}

function concat(parts: Uint8Array[]): Uint8Array {
  const size = parts.reduce((total, part) => total + part.byteLength, 0)
  const out = new Uint8Array(size)
  let offset = 0
  for (const part of parts) {
    out.set(part, offset)
    offset += part.byteLength
  }
  return out
}
