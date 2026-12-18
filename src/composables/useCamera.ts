import { computed, onScopeDispose, reactive, ref, shallowRef, watch } from 'vue'
import { AppError, toAppError } from '@/lib/errors'
import { logDev } from '@/lib/log'

export type CameraStatus = 'off' | 'starting' | 'ready' | 'error'

// `ideal`, bukan `exact`: kamera tetap menyala di perangkat yang tidak mendukung
// resolusi ini. Foto resolusi penuh nanti diambil dari stream yang sama.
const VIDEO: MediaTrackConstraints = { width: { ideal: 1920 }, height: { ideal: 1080 } }
const AUDIO: MediaTrackConstraints = {
  echoCancellation: true,
  noiseSuppression: true,
  autoGainControl: true,
}

function stopTracks(stream: MediaStream | null | undefined): void {
  stream?.getTracks().forEach((track) => track.stop())
}

/**
 * Kamera dan mikrofon milik ruangan. Dibuat sekali di RoomView, supaya video call
 * tidak terputus saat pindah langkah (SPEC bagian 5.3 dan 7).
 * Nyalakan atau matikan lewat `camera.active`.
 */
export function useCamera() {
  // MediaStream wajib di shallowRef: proxy Vue membuat video.srcObject error.
  const stream = shallowRef<MediaStream | null>(null)
  const status = ref<CameraStatus>('off')
  const error = shallowRef<AppError | null>(null)
  const micError = shallowRef<AppError | null>(null)
  const muted = ref(false)
  // Kamera dimatikan sementara (layar hitam di teman). Foto tidak bisa diambil saat mati.
  const videoOff = ref(false)
  const mirrored = ref(true)
  const cameraCount = ref(0)
  const switching = ref(false)
  const active = ref(false)

  // Setiap start atau stop menaikkan angka ini, supaya hasil permintaan kamera
  // yang sudah tidak dibutuhkan langsung dimatikan.
  let generation = 0

  const hasMic = computed(() => (stream.value?.getAudioTracks().length ?? 0) > 0)
  const canSwitch = computed(() => cameraCount.value > 1)

  function mediaDevices(): MediaDevices | undefined {
    return typeof navigator === 'undefined' ? undefined : navigator.mediaDevices
  }

  function fail(gen: number, appError: AppError): void {
    if (gen !== generation) return
    logDev('Kamera bermasalah:', appError.kind, appError.original)
    error.value = appError
    status.value = 'error'
  }

  function useStream(next: MediaStream): void {
    for (const track of next.getAudioTracks()) track.enabled = !muted.value
    for (const track of next.getVideoTracks()) track.enabled = !videoOff.value
    const video = next.getVideoTracks()[0]
    if (video) {
      // Kamera laptop biasanya tidak melaporkan arahnya, jadi dianggap kamera depan.
      mirrored.value = video.getSettings().facingMode !== 'environment'
      const gen = generation
      // Event `ended` tidak muncul saat kita sendiri memanggil stop(), hanya saat
      // kamera dicabut atau izinnya dicabut.
      video.addEventListener('ended', () => {
        if (gen !== generation || stream.value?.getVideoTracks()[0] !== video) return
        stopTracks(stream.value)
        stream.value = null
        fail(gen, new AppError('camera-ended'))
      })
    }
    stream.value = next
  }

  async function refreshCameraCount(): Promise<void> {
    try {
      const devices = (await mediaDevices()?.enumerateDevices()) ?? []
      cameraCount.value = devices.filter((device) => device.kind === 'videoinput').length
    } catch {
      cameraCount.value = 0
    }
  }

  async function start(): Promise<void> {
    if (status.value === 'starting' || status.value === 'ready') return
    const gen = ++generation
    status.value = 'starting'
    error.value = null
    micError.value = null

    const devices = mediaDevices()
    if (!devices?.getUserMedia) {
      // Juga terjadi di HP yang membuka alamat http biasa lewat IP jaringan lokal.
      logDev('getUserMedia tidak tersedia. isSecureContext =', window.isSecureContext)
      fail(gen, new AppError('unsupported-browser'))
      return
    }

    let next: MediaStream
    try {
      next = await devices.getUserMedia({ video: { ...VIDEO, facingMode: 'user' }, audio: AUDIO })
    } catch (withAudio) {
      // Kamera dan mikrofon diminta sekaligus supaya cukup satu pertanyaan izin.
      // Kalau gagal, coba kamera saja: user tetap bisa lanjut tanpa suara (SPEC 5.1).
      logDev('Kamera dan mikrofon gagal, mencoba kamera saja:', withAudio)
      try {
        next = await devices.getUserMedia({ video: { ...VIDEO, facingMode: 'user' } })
      } catch (videoOnly) {
        fail(gen, toAppError(videoOnly, 'camera'))
        return
      }
      if (gen === generation) micError.value = new AppError('mic-denied', { original: withAudio })
    }

    if (gen !== generation) {
      stopTracks(next)
      return
    }
    useStream(next)
    status.value = 'ready'
    void refreshCameraCount()
  }

  function stop(): void {
    generation++
    stopTracks(stream.value)
    stream.value = null
    status.value = 'off'
    error.value = null
    switching.value = false
  }

  function toggleVideo(): void {
    videoOff.value = !videoOff.value
    for (const track of stream.value?.getVideoTracks() ?? []) track.enabled = !videoOff.value
  }

  function toggleMute(): void {
    muted.value = !muted.value
    for (const track of stream.value?.getAudioTracks() ?? []) track.enabled = !muted.value
  }

  /** "Coba Lagi" pada pesan mikrofon: minta izin mikrofon saja, kamera tidak diganggu. */
  async function retryMic(): Promise<void> {
    const devices = mediaDevices()
    const current = stream.value
    if (!devices?.getUserMedia || !current) return
    const gen = generation
    try {
      const audio = await devices.getUserMedia({ audio: AUDIO })
      const track = audio.getAudioTracks()[0]
      if (gen !== generation || stream.value !== current || !track) {
        stopTracks(audio)
        return
      }
      // User baru saja meminta mikrofon, jadi langsung aktif (tidak di-mute).
      muted.value = false
      stream.value = new MediaStream([...current.getVideoTracks(), track])
      micError.value = null
    } catch (retryError) {
      micError.value = new AppError('mic-denied', { original: retryError })
    }
  }

  /** "Lanjut" pada pesan mikrofon: lanjut tanpa suara. */
  function dismissMicError(): void {
    micError.value = null
  }

  /** Ganti antara kamera depan dan belakang, atau ke kamera berikutnya di laptop. */
  async function switchCamera(): Promise<void> {
    const devices = mediaDevices()
    const current = stream.value
    if (!devices?.getUserMedia || !current || switching.value) return

    const oldVideo = current.getVideoTracks()[0]
    const settings = oldVideo?.getSettings() ?? {}
    const cameras = (await devices.enumerateDevices()).filter((d) => d.kind === 'videoinput')

    const candidates: MediaTrackConstraints[] = []
    if (settings.facingMode === 'user' || settings.facingMode === 'environment') {
      const facing = settings.facingMode === 'user' ? 'environment' : 'user'
      candidates.push({ ...VIDEO, facingMode: { exact: facing } })
    }
    const index = cameras.findIndex((camera) => camera.deviceId === settings.deviceId)
    const nextCamera = cameras[(index + 1) % Math.max(cameras.length, 1)]
    if (nextCamera?.deviceId && nextCamera.deviceId !== settings.deviceId) {
      candidates.push({ ...VIDEO, deviceId: { exact: nextCamera.deviceId } })
    }
    // Kalau semua gagal, kembali ke kamera semula.
    if (settings.deviceId) candidates.push({ ...VIDEO, deviceId: { exact: settings.deviceId } })

    const gen = generation
    switching.value = true
    // Banyak HP tidak bisa membuka dua kamera sekaligus.
    oldVideo?.stop()

    for (const video of candidates) {
      try {
        const next = await devices.getUserMedia({ video })
        const track = next.getVideoTracks()[0]
        if (gen !== generation || !track) {
          stopTracks(next)
          return
        }
        useStream(new MediaStream([track, ...current.getAudioTracks()]))
        switching.value = false
        return
      } catch (switchError) {
        logDev('Gagal membuka kamera lain:', switchError)
      }
    }

    if (gen !== generation) return
    switching.value = false
    stopTracks(current)
    stream.value = null
    fail(gen, new AppError('camera-in-use'))
  }

  watch(active, (on) => (on ? void start() : stop()))

  // Matikan kamera saat halaman ditinggalkan, nyalakan lagi kalau halaman
  // dikembalikan dari cache browser.
  const onPageHide = () => stop()
  const onPageShow = (event: PageTransitionEvent) => {
    if (event.persisted && active.value) void start()
  }
  const onDeviceChange = () => {
    if (status.value === 'ready') void refreshCameraCount()
  }
  window.addEventListener('pagehide', onPageHide)
  window.addEventListener('pageshow', onPageShow)
  mediaDevices()?.addEventListener?.('devicechange', onDeviceChange)

  onScopeDispose(() => {
    stop()
    window.removeEventListener('pagehide', onPageHide)
    window.removeEventListener('pageshow', onPageShow)
    mediaDevices()?.removeEventListener?.('devicechange', onDeviceChange)
  })

  return reactive({
    stream,
    status,
    error,
    micError,
    muted,
    videoOff,
    mirrored,
    cameraCount,
    switching,
    active,
    hasMic,
    canSwitch,
    start,
    stop,
    toggleMute,
    toggleVideo,
    retryMic,
    dismissMicError,
    switchCamera,
  })
}

export type CameraController = ReturnType<typeof useCamera>
