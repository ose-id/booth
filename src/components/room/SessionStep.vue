<script setup lang="ts">
import { computed, onBeforeUnmount, ref, shallowRef, useTemplateRef, watch } from 'vue'
import { ArrowLeft, Camera, LoaderCircle, X } from '@lucide/vue'
import CallControls from './CallControls.vue'
import ShotPanel from './ShotPanel.vue'
import ErrorCard from '@/components/ui/ErrorCard.vue'
import type { CameraController } from '@/composables/useCamera'
import type { CountdownSync } from '@/composables/useSharedCountdown'
import type { Layout } from '@/data/layouts'
import { slotRatio } from '@/data/layouts'
import { beep, unlockAudio } from '@/lib/beep'
import { countdown } from '@/lib/countdown'
import { AppError, toAppError, type ErrorAction } from '@/lib/errors'
import { logDev } from '@/lib/log'

const props = defineProps<{
  camera: CameraController
  sync: CountdownSync
  layout: Layout
  /** Foto yang sedang diambil (0-based). */
  index: number
  total: number
  /** true saat mengambil ulang satu foto dari Review. */
  retake: boolean
  /** Peran perangkat ini, dan siapa yang sedang difoto. */
  role: 'host' | 'guest'
  subject: 'host' | 'guest'
  /** Video teman. Kalau ada, kedua orang masuk foto berdampingan. */
  remoteStream: MediaStream | null
  /** Teman memakai kamera depan, jadi sisinya dicerminkan seperti di layarnya sendiri. */
  friendMirrored: boolean
  /** Pembuat sesi boleh mengambil alih kalau teman yang difoto sudah keluar. */
  canSwap: boolean
}>()

const emit = defineEmits<{ shot: [blob: Blob]; back: []; cancel: []; swap: [] }>()

const isSubject = computed(() => props.subject === props.role)
/**
 * Berdua: kedua layar menampilkan dua panel dengan susunan sama seperti hasil foto,
 * pembuat sesi di kiri dan teman di kanan. Masing-masing punya panduan crop dan countdown.
 */
const duo = computed(() => props.remoteStream !== null)
const showOwn = computed(() => duo.value || isSubject.value)
const showFriend = computed(() => duo.value || !isSubject.value)
const ownOrder = computed(() => (props.role === 'host' ? 'order-1' : 'order-2'))
const friendOrder = computed(() => (props.role === 'host' ? 'order-2' : 'order-1'))

const ownPanel = useTemplateRef<InstanceType<typeof ShotPanel>>('ownPanel')
const friendPanel = useTemplateRef<InstanceType<typeof ShotPanel>>('friendPanel')

// Foto terakhir dari teman bisa tiba sebelum layar pindah ke Review, sehingga indeks sempat -1.
const ratio = computed(() =>
  slotRatio(props.layout, Math.min(Math.max(props.index, 0), props.layout.slots.length - 1)),
)
// Berdua, setiap orang mendapat setengah lebar slot.
const panelRatio = computed(() => (duo.value ? ratio.value / 2 : ratio.value))
const ownStream = computed(() => (props.camera.status === 'ready' ? props.camera.stream : null))
const ownPlaceholder = computed(() =>
  props.camera.status === 'error' ? 'Kamera belum menyala' : 'Menyalakan kamera...',
)

const heading = computed(() =>
  props.retake
    ? `Ambil ulang foto ${props.index + 1}`
    : `Foto ${props.index + 1} dari ${props.total}`,
)
const description = computed(() => {
  if (props.retake)
    return 'Foto ini akan menggantikan foto sebelumnya. Setelah itu kamu kembali ke Review.'
  if (!isSubject.value) return 'Teman yang difoto. Tekan Ambil Foto untuk mulai hitung mundur.'
  return 'Tekan Ambil Foto. Hitungan mundur 3 detik, lalu foto diambil.'
})

const busy = ref(false)
const count = ref<number | null>(null)
const flash = ref(false)
const shotError = shallowRef<AppError | null>(null)
let controller: AbortController | null = null

// Foto diambil di perangkat yang difoto, jadi kamera hanya wajib siap di sana.
const canShoot = computed(
  () =>
    !busy.value &&
    (!isSubject.value || (props.camera.status === 'ready' && !props.camera.videoOff)),
)

// Setiap countdown punya nomor. Yang lama tidak boleh membereskan keadaan yang baru.
let runId = 0
const startedByFriend = ref(false)

/**
 * Countdown 3-2-1 di kedua layar. Hanya perangkat yang menekan yang mengambil foto;
 * perangkat teman hanya ikut hitung mundur dan beep.
 */
async function run(byFriend: boolean): Promise<void> {
  const local = !byFriend
  const current = ++runId
  busy.value = true
  startedByFriend.value = byFriend
  shotError.value = null
  controller = new AbortController()
  const { signal } = controller
  try {
    if (local) {
      // Tunggu audio siap supaya beep pertama tidak hilang, tapi jangan lebih dari 300 ms.
      await Promise.race([unlockAudio(), new Promise((resolve) => setTimeout(resolve, 300))])
    }
    if (signal.aborted) return
    const finished = await countdown(
      3,
      (remaining) => {
        count.value = remaining
        beep()
      },
      signal,
    )
    if (!finished) return
    count.value = null
    // Kilat di kedua layar (SPEC bagian 7).
    beep(1320, 260)
    flash.value = true
    window.setTimeout(() => (flash.value = false), 350)

    // Yang difoto yang mengambil foto. Perangkat lain hanya ikut hitung mundur.
    if (!isSubject.value) return
    if (!ownPanel.value) throw new AppError('capture-failed')
    // Teman ikut masuk foto. Host selalu di kiri supaya kedua perangkat menghasilkan susunan yang sama.
    const friendVideo = duo.value ? (friendPanel.value?.element() ?? null) : null
    const partner = friendVideo
      ? { element: friendVideo, onLeft: props.role === 'guest', mirrored: props.friendMirrored }
      : null
    const blob = await ownPanel.value.capture(ratio.value, partner)
    if (signal.aborted) return
    emit('shot', blob)
  } catch (error) {
    logDev('Gagal mengambil foto:', error)
    shotError.value = toAppError(error)
  } finally {
    if (current === runId) {
      busy.value = false
      count.value = null
      controller = null
      startedByFriend.value = false
      if (local) props.sync.finish()
    }
  }
}

function shoot() {
  if (!canShoot.value) return
  props.sync.start(props.role)
  void run(false)
}

// Teman menekan Ambil Foto: ikut countdown. Kalau tekanan kita lebih awal, tekanan kita yang dipakai.
watch(
  () => props.sync.remote.value,
  (next) => {
    if (!next) return
    const mine = props.sync.pending()
    if (mine && mine.at <= next.at) return
    controller?.abort()
    void run(next.by !== props.role)
  },
)

function onCameraAction(action: ErrorAction) {
  if (action === 'retry') void props.camera.start()
}

function onShotAction(action: ErrorAction) {
  if (action === 'retry') shotError.value = null
}

onBeforeUnmount(() => controller?.abort())
</script>

<template>
  <div
    class="mx-auto grid w-full max-w-6xl gap-6 px-4 pt-2 pb-10 sm:px-8 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-x-10"
  >
    <div class="lg:col-start-2 lg:row-start-1">
      <p class="text-sm font-semibold text-accent">{{ retake ? 'Ambil ulang' : 'Sesi Foto' }}</p>
      <h1 class="mt-1 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">{{ heading }}</h1>
      <p class="mt-2 leading-relaxed text-ink-soft">{{ description }}</p>
      <p v-if="startedByFriend" class="mt-1 text-sm font-semibold text-accent">
        Dimulai oleh teman
      </p>
    </div>

    <section class="min-w-0 lg:col-start-1 lg:row-span-2 lg:row-start-1">
      <div
        v-if="isSubject && camera.status === 'error' && camera.error"
        class="grid min-h-72 place-items-center rounded-3xl bg-white px-4 py-8 ring-1 ring-line"
      >
        <ErrorCard :error="camera.error" @action="onCameraAction" />
      </div>

      <div v-else :class="duo ? 'grid items-start gap-3 sm:grid-cols-2' : ''">
        <ShotPanel
          v-if="showOwn"
          ref="ownPanel"
          :class="ownOrder"
          :stream="ownStream"
          :mirrored="camera.mirrored"
          :muted="true"
          label="Preview kamera untuk foto"
          :ratio="panelRatio"
          :count="count"
          :flash="flash"
          :tag="duo ? 'Kamu' : undefined"
          :placeholder="ownPlaceholder"
        />
        <ShotPanel
          v-if="showFriend"
          ref="friendPanel"
          :class="friendOrder"
          :stream="remoteStream"
          :mirrored="friendMirrored"
          :muted="false"
          label="Video teman"
          :ratio="panelRatio"
          :count="count"
          :flash="flash"
          :tag="duo ? 'Teman' : undefined"
          placeholder="Menunggu video teman..."
        />
      </div>

      <!-- Di bawah preview, supaya tidak menutupi bidikan. -->
      <CallControls
        v-if="camera.status === 'ready'"
        class="mt-4"
        :muted="camera.muted"
        :has-mic="camera.hasMic"
        :can-switch="camera.canSwitch"
        :switching="camera.switching || busy"
        @toggle-mute="camera.toggleMute()"
        @toggle-video="camera.toggleVideo()"
        :video-off="camera.videoOff"
        @switch-camera="camera.switchCamera()"
      />
    </section>

    <div class="flex flex-col gap-4 lg:col-start-2 lg:row-start-2">
      <button
        type="button"
        class="flex w-full items-center justify-center gap-2 rounded-full bg-accent px-6 py-4 text-lg font-semibold text-white shadow-sm shadow-accent/30 transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:bg-line disabled:text-ink-soft disabled:shadow-none"
        :disabled="!canShoot"
        @click="shoot"
      >
        <LoaderCircle v-if="busy" class="size-5 animate-spin" aria-hidden="true" />
        <Camera v-else class="size-5" aria-hidden="true" />
        {{ busy ? 'Mengambil foto...' : 'Ambil Foto' }}
      </button>

      <button
        v-if="canSwap"
        type="button"
        class="inline-flex items-center justify-center gap-2 rounded-full bg-white px-6 py-3 font-semibold text-ink ring-1 ring-line transition hover:ring-accent-line"
        @click="emit('swap')"
      >
        Tukar: saya yang difoto
      </button>

      <ErrorCard
        v-if="shotError"
        :error="shotError"
        variant="inline"
        :actions="['retry']"
        @action="onShotAction"
      />

      <button
        v-if="retake"
        type="button"
        class="inline-flex items-center justify-center gap-2 rounded-full bg-white px-6 py-3 font-semibold text-ink ring-1 ring-line transition hover:ring-accent-line disabled:opacity-60"
        :disabled="busy"
        @click="emit('cancel')"
      >
        <X class="size-5" aria-hidden="true" />
        Batal
      </button>
      <button
        v-else
        type="button"
        class="inline-flex items-center justify-center gap-2 rounded-full bg-white px-6 py-3 font-semibold text-ink ring-1 ring-line transition hover:ring-accent-line disabled:opacity-60"
        :disabled="busy"
        @click="emit('back')"
      >
        <ArrowLeft class="size-5" aria-hidden="true" />
        Ganti Layout
      </button>
    </div>
  </div>
</template>
