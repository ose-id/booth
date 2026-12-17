import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope, nextTick } from 'vue'
import { useCamera } from '../useCamera'

class FakeTrack {
  enabled = true
  readyState: 'live' | 'ended' = 'live'
  private listeners: Record<string, (() => void)[]> = {}

  constructor(
    readonly kind: 'video' | 'audio',
    private readonly settings: MediaTrackSettings = {},
  ) {}

  getSettings() {
    return this.settings
  }
  stop() {
    this.readyState = 'ended'
  }
  addEventListener(type: string, listener: () => void) {
    ;(this.listeners[type] ??= []).push(listener)
  }
  /** Meniru kamera yang dicabut. */
  unplug() {
    this.readyState = 'ended'
    this.listeners.ended?.forEach((listener) => listener())
  }
}

class FakeStream {
  constructor(private readonly tracks: FakeTrack[] = []) {}
  getTracks() {
    return this.tracks
  }
  getVideoTracks() {
    return this.tracks.filter((track) => track.kind === 'video')
  }
  getAudioTracks() {
    return this.tracks.filter((track) => track.kind === 'audio')
  }
}

function domError(name: string): Error {
  const error = new Error(name)
  error.name = name
  return error
}

function streamFor(constraints: MediaStreamConstraints): FakeStream {
  const tracks: FakeTrack[] = []
  if (constraints.video) tracks.push(new FakeTrack('video', { facingMode: 'user', deviceId: 'a' }))
  if (constraints.audio) tracks.push(new FakeTrack('audio'))
  return new FakeStream(tracks)
}

const getUserMedia = vi.fn<(constraints: MediaStreamConstraints) => Promise<FakeStream>>()
const enumerateDevices = vi.fn<() => Promise<{ kind: string; deviceId: string }[]>>()

function mountCamera() {
  const scope = effectScope()
  const camera = scope.run(() => useCamera())!
  return { camera, scope }
}

/** Menunggu semua promise di dalam start() selesai. */
async function settle() {
  for (let i = 0; i < 5; i++) await Promise.resolve()
  await nextTick()
}

beforeEach(() => {
  vi.stubGlobal('MediaStream', FakeStream)
  getUserMedia.mockReset()
  enumerateDevices.mockReset().mockResolvedValue([
    { kind: 'videoinput', deviceId: 'a' },
    { kind: 'audioinput', deviceId: 'm' },
  ])
  Object.defineProperty(navigator, 'mediaDevices', {
    configurable: true,
    value: {
      getUserMedia,
      enumerateDevices,
      addEventListener: vi.fn<() => void>(),
      removeEventListener: vi.fn<() => void>(),
    },
  })
})

afterEach(() => {
  vi.unstubAllGlobals()
  Reflect.deleteProperty(navigator, 'mediaDevices')
})

describe('useCamera', () => {
  it('menyalakan kamera dan mikrofon sekaligus', async () => {
    getUserMedia.mockImplementation(async (c: MediaStreamConstraints) => streamFor(c))
    const { camera, scope } = mountCamera()

    await camera.start()
    await settle()

    expect(camera.status).toBe('ready')
    expect(camera.hasMic).toBe(true)
    expect(camera.mirrored).toBe(true)
    expect(camera.cameraCount).toBe(1)
    expect(camera.canSwitch).toBe(false)
    expect(getUserMedia).toHaveBeenCalledTimes(1)
    const constraints = getUserMedia.mock.calls[0]![0] as MediaStreamConstraints
    expect(constraints.audio).toMatchObject({ echoCancellation: true, noiseSuppression: true })
    scope.stop()
  })

  it('tetap lanjut tanpa suara kalau mikrofon ditolak', async () => {
    getUserMedia.mockImplementation(async (c: MediaStreamConstraints) => {
      if (c.audio) throw domError('NotAllowedError')
      return streamFor(c)
    })
    const { camera, scope } = mountCamera()

    await camera.start()

    expect(camera.status).toBe('ready')
    expect(camera.hasMic).toBe(false)
    expect(camera.micError?.kind).toBe('mic-denied')

    camera.dismissMicError()
    expect(camera.micError).toBeNull()
    scope.stop()
  })

  it('Coba Lagi pada mikrofon menambahkan suara yang langsung aktif', async () => {
    let allowMic = false
    getUserMedia.mockImplementation(async (c: MediaStreamConstraints) => {
      if (c.audio && !allowMic) throw domError('NotAllowedError')
      return streamFor(c)
    })
    const { camera, scope } = mountCamera()
    await camera.start()
    camera.toggleMute()
    const video = camera.stream!.getVideoTracks()[0]

    allowMic = true
    await camera.retryMic()

    expect(camera.micError).toBeNull()
    expect(camera.hasMic).toBe(true)
    expect(camera.muted).toBe(false)
    expect(camera.stream!.getAudioTracks()[0]!.enabled).toBe(true)
    expect(camera.stream!.getVideoTracks()[0]).toBe(video)
    scope.stop()
  })

  it.each([
    ['NotAllowedError', 'camera-denied'],
    ['NotFoundError', 'camera-not-found'],
    ['NotReadableError', 'camera-in-use'],
  ])('kalau kamera gagal dengan %s, tampil pesan %s', async (name, kind) => {
    getUserMedia.mockRejectedValue(domError(name))
    const { camera, scope } = mountCamera()

    await camera.start()

    expect(camera.status).toBe('error')
    expect(camera.error?.kind).toBe(kind)
    expect(camera.stream).toBeNull()
    scope.stop()
  })

  it('browser tanpa getUserMedia mendapat pesan browser belum didukung', async () => {
    Reflect.deleteProperty(navigator, 'mediaDevices')
    const { camera, scope } = mountCamera()

    await camera.start()

    expect(camera.error?.kind).toBe('unsupported-browser')
    scope.stop()
  })

  it('mute hanya mematikan track suara, tidak menghentikannya', async () => {
    getUserMedia.mockImplementation(async (c: MediaStreamConstraints) => streamFor(c))
    const { camera, scope } = mountCamera()
    await camera.start()
    const audio = camera.stream!.getAudioTracks()[0]!

    camera.toggleMute()
    expect(camera.muted).toBe(true)
    expect(audio.enabled).toBe(false)
    expect(audio.readyState).toBe('live')

    camera.toggleMute()
    expect(audio.enabled).toBe(true)
    scope.stop()
  })

  it('stop menghentikan semua track', async () => {
    getUserMedia.mockImplementation(async (c: MediaStreamConstraints) => streamFor(c))
    const { camera, scope } = mountCamera()
    await camera.start()
    const tracks = camera.stream!.getTracks()

    camera.stop()

    expect(camera.status).toBe('off')
    expect(camera.stream).toBeNull()
    for (const track of tracks) expect(track.readyState).toBe('ended')
    scope.stop()
  })

  it('kamera yang selesai dibuka setelah dimatikan langsung dihentikan', async () => {
    let resolve!: (stream: FakeStream) => void
    getUserMedia.mockImplementation(() => new Promise((r) => (resolve = r)))
    const { camera, scope } = mountCamera()

    const starting = camera.start()
    camera.stop()
    const late = streamFor({ video: true, audio: true })
    resolve(late)
    await starting

    expect(camera.status).toBe('off')
    expect(camera.stream).toBeNull()
    for (const track of late.getTracks()) expect(track.readyState).toBe('ended')
    scope.stop()
  })

  it('kamera yang dicabut memunculkan pesan kamera terputus', async () => {
    getUserMedia.mockImplementation(async (c: MediaStreamConstraints) => streamFor(c))
    const { camera, scope } = mountCamera()
    await camera.start()
    const video = camera.stream!.getVideoTracks()[0] as unknown as FakeTrack

    video.unplug()

    expect(camera.status).toBe('error')
    expect(camera.error?.kind).toBe('camera-ended')
    scope.stop()
  })

  it('active menyalakan dan mematikan kamera, dan scope.stop mematikannya', async () => {
    getUserMedia.mockImplementation(async (c: MediaStreamConstraints) => streamFor(c))
    const { camera, scope } = mountCamera()

    camera.active = true
    await settle()
    expect(camera.status).toBe('ready')
    const tracks = camera.stream!.getTracks()

    camera.active = false
    await settle()
    expect(camera.status).toBe('off')

    camera.active = true
    await settle()
    expect(camera.status).toBe('ready')
    const second = camera.stream!.getTracks()

    scope.stop()
    for (const track of [...tracks, ...second]) expect(track.readyState).toBe('ended')
  })
})
