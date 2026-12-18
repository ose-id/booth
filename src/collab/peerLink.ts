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
  /** Kamera dan mikrofon kita. Boleh null kalau belum ada. */
  localStream: MediaStream | null
  /** Video dan suara teman. Null kalau tidak ada lagi. */
  onRemoteStream: (stream: MediaStream | null) => void
  /** Foto dari teman, dengan indeks slot di layout. */
  onPhoto: (index: number, blob: Blob) => void
  /** Channel file sudah terbuka, jadi foto yang sudah ada bisa dikirim sekarang. */
  onFileOpen: () => void
  /** Mengirim pesan ke server perantara. */
  send: (message: SignalMessage) => void
  onStatus: (status: LinkStatus) => void
}

/** Ukuran potongan di DataChannel. Di bawah batas aman 256 KB milik browser. */
const CHUNK_BYTES = 60_000
const HEADER_BYTES = 8
/** Di atas ambang ini, pengiriman menunggu buffer turun (backpressure). */
const BUFFER_HIGH_BYTES = 4 * 1024 * 1024
const BUFFER_LOW_BYTES = 1024 * 1024
/** Batas foto yang diterima. Foto JPEG penuh dari kamera jauh di bawah ini. */
const MAX_PHOTO_BYTES = 15 * 1024 * 1024
const MAX_SLOTS = 64

type Assembly = { total: number; parts: (Uint8Array | undefined)[] }

/** Menggabungkan potongan dari satu channel menjadi pesan utuh. */
class Reassembler {
  private readonly pending = new Map<number, Assembly>()

  push(frame: Uint8Array): Uint8Array | null {
    if (frame.byteLength < HEADER_BYTES) return null
    const view = new DataView(frame.buffer, frame.byteOffset, frame.byteLength)
    const id = view.getUint32(0)
    const index = view.getUint16(4)
    const total = view.getUint16(6)
    if (total === 0 || index >= total) return null

    let entry = this.pending.get(id)
    if (!entry) {
      entry = { total, parts: Array.from({ length: total }, () => undefined) }
      this.pending.set(id, entry)
    }
    entry.parts[index] = frame.slice(HEADER_BYTES)
    if (entry.parts.some((part) => part === undefined)) return null

    this.pending.delete(id)
    return concat(entry.parts as Uint8Array[])
  }

  clear(): void {
    this.pending.clear()
  }
}

/**
 * Satu koneksi WebRTC ke teman. Dua DataChannel:
 * - `doc` untuk update Yjs,
 * - `file` untuk foto, dengan backpressure.
 * Sinyal (offer, answer, ICE) dikirim lewat server perantara dalam bentuk terenkripsi.
 * Host selalu yang membuat offer, supaya tidak terjadi dua offer bersamaan.
 */
export class PeerLink {
  private pc: RTCPeerConnection | null = null
  private docChannel: RTCDataChannel | null = null
  private fileChannel: RTCDataChannel | null = null
  private pendingIce: RTCIceCandidateInit[] = []
  private nextMessageId = 1
  private readonly docIn = new Reassembler()
  private readonly fileIn = new Reassembler()

  private readonly onDocUpdate = (update: Uint8Array, origin: unknown) => {
    if (origin === REMOTE_ORIGIN || !this.docChannel || this.docChannel.readyState !== 'open')
      return
    void this.send(this.docChannel, update)
  }

  private iceServers: RTCIceServer[]
  private localStream: MediaStream | null
  private remoteStream: MediaStream | null = null

  constructor(private readonly options: PeerOptions) {
    this.iceServers = options.iceServers
    this.localStream = options.localStream
    options.doc.on('update', this.onDocUpdate)
  }

  /** Daftar server ICE untuk koneksi berikutnya (misalnya setelah TURN dari Worker tiba). */
  setIceServers(servers: RTCIceServer[]): void {
    this.iceServers = servers
  }

  /** Mengganti kamera atau mikrofon tanpa negosiasi ulang: track diganti lewat replaceTrack. */
  setLocalStream(stream: MediaStream | null): void {
    this.localStream = stream
    if (this.pc) this.attachLocal(this.pc)
  }

  /**
   * Mengirim foto ke teman. Kalau channel belum terbuka, foto dilewatkan;
   * saat channel terbuka, pemanggil mengirim ulang semua foto lewat onFileOpen.
   */
  sendPhoto(index: number, blob: Blob): void {
    const channel = this.fileChannel
    if (!channel || channel.readyState !== 'open') return
    void blob.arrayBuffer().then((buffer) => {
      const plain = new Uint8Array(2 + buffer.byteLength)
      new DataView(plain.buffer).setUint16(0, index)
      plain.set(new Uint8Array(buffer), 2)
      return this.send(channel, plain)
    })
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
    // Slot media dibuat di offer, jadi tidak perlu negosiasi ulang saat kamera berganti.
    pc.addTransceiver('audio', { direction: 'sendrecv' })
    pc.addTransceiver('video', { direction: 'sendrecv' })
    this.attachLocal(pc)
    this.setupChannel(pc.createDataChannel('doc', { ordered: true }))
    this.setupChannel(pc.createDataChannel('file', { ordered: true }))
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
    this.attachLocal(pc)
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
    pc.addEventListener('track', (event) => {
      // MediaStream baru tiap ada track, supaya elemen video pasti memakai sumber terbaru.
      const tracks = this.remoteStream ? this.remoteStream.getTracks() : []
      this.remoteStream = new MediaStream([...tracks, event.track])
      this.options.onRemoteStream(this.remoteStream)
    })
    pc.addEventListener('connectionstatechange', () => {
      if (pc.connectionState === 'connected') void capVideoBitrate(pc)
      if (pc.connectionState === 'failed') {
        this.reset()
        this.options.onStatus('failed')
      }
    })
    this.pc = pc
    return pc
  }

  private setupChannel(channel: RTCDataChannel): void {
    channel.binaryType = 'arraybuffer'
    if (channel.label === 'file') {
      this.setupFileChannel(channel)
      return
    }
    this.docChannel = channel
    channel.addEventListener('open', () => {
      this.options.onStatus('linked')
      // Kirim seluruh dokumen supaya teman langsung melihat keadaan yang sama.
      void this.send(channel, Y.encodeStateAsUpdate(this.options.doc))
    })
    channel.addEventListener('close', () => {
      if (this.docChannel === channel) this.options.onStatus('waiting')
    })
    channel.addEventListener('message', (event) => {
      if (!(event.data instanceof ArrayBuffer)) return
      const message = this.docIn.push(new Uint8Array(event.data))
      if (!message) return
      void openBytes(this.options.key, message).then((plain) => {
        if (plain) Y.applyUpdate(this.options.doc, plain, REMOTE_ORIGIN)
      })
    })
  }

  private setupFileChannel(channel: RTCDataChannel): void {
    this.fileChannel = channel
    channel.bufferedAmountLowThreshold = BUFFER_LOW_BYTES
    channel.addEventListener('open', () => this.options.onFileOpen())
    channel.addEventListener('close', () => {
      if (this.fileChannel === channel) this.fileChannel = null
    })
    channel.addEventListener('message', (event) => {
      if (!(event.data instanceof ArrayBuffer)) return
      const message = this.fileIn.push(new Uint8Array(event.data))
      if (!message) return
      void this.receivePhoto(message)
    })
  }

  private async receivePhoto(sealed: Uint8Array): Promise<void> {
    const plain = await openBytes(this.options.key, sealed)
    if (!plain || plain.byteLength < 3 || plain.byteLength > MAX_PHOTO_BYTES) return
    const index = new DataView(plain.buffer, plain.byteOffset, plain.byteLength).getUint16(0)
    if (index >= MAX_SLOTS) return
    this.options.onPhoto(index, new Blob([plain.slice(2)], { type: 'image/jpeg' }))
  }

  /**
   * Mengenkripsi lalu memecah pesan menjadi potongan.
   * Header: id pesan (4 byte), indeks dan total (2 byte masing-masing).
   * Menunggu kalau buffer channel sudah penuh, supaya tidak kehilangan data.
   */
  private async send(channel: RTCDataChannel, plain: Uint8Array): Promise<void> {
    const sealed = await sealBytes(this.options.key, plain)
    if (channel.readyState !== 'open') return
    const id = this.nextMessageId++
    const total = Math.max(1, Math.ceil(sealed.byteLength / CHUNK_BYTES))
    for (let index = 0; index < total; index++) {
      if (channel.bufferedAmount > BUFFER_HIGH_BYTES) await waitForDrain(channel)
      if (channel.readyState !== 'open') return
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
    this.docChannel?.close()
    this.fileChannel?.close()
    this.pc?.close()
    this.docChannel = null
    this.fileChannel = null
    this.pc = null
    this.pendingIce = []
    this.docIn.clear()
    this.fileIn.clear()
    if (this.remoteStream) {
      this.remoteStream = null
      this.options.onRemoteStream(null)
    }
  }

  /** Mengirim track kamera dan mikrofon kita ke slot yang sudah dibuat. */
  private attachLocal(pc: RTCPeerConnection): void {
    for (const transceiver of pc.getTransceivers()) {
      const kind = transceiver.receiver.track.kind
      const track = this.localStream?.getTracks().find((item) => item.kind === kind) ?? null
      transceiver.direction = 'sendrecv'
      transceiver.sender.replaceTrack(track).catch(() => undefined)
    }
  }
}

function waitForDrain(channel: RTCDataChannel): Promise<void> {
  return new Promise((resolve) => {
    const done = () => {
      channel.removeEventListener('bufferedamountlow', done)
      resolve()
    }
    channel.addEventListener('bufferedamountlow', done)
  })
}

/** Batas bitrate video teman. Kamera tetap 1080p secara lokal, hanya kiriman yang dibatasi. */
const VIDEO_MAX_BITRATE = 1_000_000

async function capVideoBitrate(pc: RTCPeerConnection): Promise<void> {
  for (const sender of pc.getSenders()) {
    if (sender.track?.kind !== 'video') continue
    const params = sender.getParameters()
    const encoding = params.encodings[0]
    if (!encoding) continue
    encoding.maxBitrate = VIDEO_MAX_BITRATE
    await sender.setParameters(params).catch(() => undefined)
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
