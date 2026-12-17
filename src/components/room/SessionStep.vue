<script setup lang="ts">
import { computed, onBeforeUnmount, ref, shallowRef, useTemplateRef, watch } from 'vue'
import { ArrowLeft, Camera, LoaderCircle, X } from '@lucide/vue'
import CameraPreview from './CameraPreview.vue'
import CallControls from './CallControls.vue'
import ErrorCard from '@/components/ui/ErrorCard.vue'
import type { CameraController } from '@/composables/useCamera'
import type { Layout } from '@/data/layouts'
import { slotRatio } from '@/data/layouts'
import { beep, unlockAudio } from '@/lib/beep'
import { countdown } from '@/lib/countdown'
import { cropGuide } from '@/lib/crop'
import { AppError, toAppError, type ErrorAction } from '@/lib/errors'
import { logDev } from '@/lib/log'

const props = defineProps<{
  camera: CameraController
  layout: Layout
  /** Foto yang sedang diambil (0-based). */
  index: number
  total: number
  /** true saat mengambil ulang satu foto dari Review. */
  retake: boolean
}>()

const emit = defineEmits<{ shot: [blob: Blob]; back: []; cancel: [] }>()

const preview = useTemplateRef<InstanceType<typeof CameraPreview>>('preview')

// Rasio kamera dibaca dari frame yang sebenarnya, supaya panduan crop pas.
const measuredAspect = shallowRef<number | null>(null)
const settingsAspect = computed(() => {
  const settings = props.camera.stream?.getVideoTracks()[0]?.getSettings()
  return settings?.width && settings.height ? settings.width / settings.height : 16 / 9
})
const aspect = computed(() => measuredAspect.value ?? settingsAspect.value)
watch(
  () => props.camera.stream,
  () => (measuredAspect.value = null),
)

const ratio = computed(() => slotRatio(props.layout, props.index))
const guide = computed(() => cropGuide(aspect.value, ratio.value))

const heading = computed(() =>
  props.retake
    ? `Ambil ulang foto ${props.index + 1}`
    : `Foto ${props.index + 1} dari ${props.total}`,
)
const description = computed(() =>
  props.retake
    ? 'Foto ini akan menggantikan foto sebelumnya. Setelah itu kamu kembali ke Review.'
    : 'Tekan Ambil Foto. Hitungan mundur 3 detik, lalu foto diambil.',
)

const busy = ref(false)
const count = ref<number | null>(null)
const flash = ref(false)
const shotError = shallowRef<AppError | null>(null)
let controller: AbortController | null = null

const canShoot = computed(() => props.camera.status === 'ready' && !busy.value)

async function shoot() {
  if (!canShoot.value || !preview.value) return
  busy.value = true
  shotError.value = null
  controller = new AbortController()
  const { signal } = controller
  try {
    // Tunggu audio siap supaya beep pertama tidak hilang, tapi jangan lebih dari 300 ms.
    await Promise.race([unlockAudio(), new Promise((resolve) => setTimeout(resolve, 300))])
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
    beep(1320, 260)
    flash.value = true
    window.setTimeout(() => (flash.value = false), 350)

    const blob = await preview.value.capture(ratio.value)
    if (signal.aborted) return
    emit('shot', blob)
  } catch (error) {
    logDev('Gagal mengambil foto:', error)
    shotError.value = toAppError(error)
  } finally {
    busy.value = false
    count.value = null
    controller = null
  }
}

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
    </div>

    <section class="min-w-0 lg:col-start-1 lg:row-span-2 lg:row-start-1">
      <div
        v-if="camera.status === 'error' && camera.error"
        class="grid min-h-72 place-items-center rounded-3xl bg-white px-4 py-8 ring-1 ring-line"
      >
        <ErrorCard :error="camera.error" @action="onCameraAction" />
      </div>

      <div
        v-else-if="camera.status !== 'ready' || !camera.stream"
        class="grid aspect-[4/3] place-items-center rounded-3xl bg-ink text-white"
      >
        <div class="flex flex-col items-center gap-3 text-center">
          <LoaderCircle class="size-8 animate-spin text-accent-line" aria-hidden="true" />
          <p class="font-semibold">Menyalakan kamera...</p>
        </div>
      </div>

      <div
        v-else
        class="mx-auto overflow-hidden rounded-3xl bg-ink"
        :style="{
          aspectRatio: String(aspect),
          width: `min(100%, calc(68vh * ${aspect}))`,
        }"
      >
        <div class="relative size-full">
          <CameraPreview
            ref="preview"
            :stream="camera.stream"
            :mirrored="camera.mirrored"
            label="Preview kamera untuk foto"
            class="absolute inset-0"
            @aspect="measuredAspect = $event"
          />

          <!-- Area di luar kotak ini digelapkan, jadi yang tersimpan sama dengan yang terlihat. -->
          <div
            class="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 border-2 border-dashed border-white/80 shadow-[0_0_0_9999px_rgba(30,27,46,0.55)]"
            :style="{ width: `${guide.width}%`, height: `${guide.height}%` }"
            aria-hidden="true"
          />

          <div
            class="pointer-events-none absolute inset-0 bg-white transition-opacity duration-300"
            :class="flash ? 'opacity-100' : 'opacity-0'"
            aria-hidden="true"
          />

          <div
            v-if="count !== null"
            class="pointer-events-none absolute inset-0 grid place-items-center"
            aria-live="assertive"
          >
            <span class="text-8xl font-semibold text-white drop-shadow-lg">{{ count }}</span>
          </div>
        </div>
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
