<script setup lang="ts">
import { computed, shallowRef, useTemplateRef, watch } from 'vue'
import CameraPreview, { type Partner } from './CameraPreview.vue'
import { cropGuide } from '@/lib/crop'

const props = defineProps<{
  stream: MediaStream | null
  mirrored: boolean
  /** Suara sendiri dimatikan supaya tidak menggema. Suara teman diputar. */
  muted: boolean
  label: string
  /** Rasio bagian foto milik panel ini (lebar dibagi tinggi). */
  ratio: number
  count: number | null
  flash: boolean
  /** Label kecil di pojok, misalnya "Kamu" atau "Teman". */
  tag?: string
  /** Teks saat belum ada video. */
  placeholder: string
}>()

const preview = useTemplateRef<InstanceType<typeof CameraPreview>>('preview')

// Rasio kamera dibaca dari frame yang sebenarnya, supaya panduan crop pas.
const measured = shallowRef<number | null>(null)
const fallback = computed(() => {
  const settings = props.stream?.getVideoTracks()[0]?.getSettings()
  return settings?.width && settings.height ? settings.width / settings.height : 16 / 9
})
watch(
  () => props.stream,
  () => (measured.value = null),
)
const aspect = computed(() => measured.value ?? fallback.value)
const guide = computed(() => cropGuide(aspect.value, props.ratio))

/** Mengambil foto dari video panel ini, digabung dengan video teman kalau ada. */
function capture(ratio: number, partner: Partner | null): Promise<Blob> {
  if (!preview.value) return Promise.reject(new Error('Preview belum siap'))
  return preview.value.capture(ratio, partner)
}

defineExpose({ capture, element: () => preview.value?.element() ?? null })
</script>

<template>
  <div
    class="relative mx-auto w-full overflow-hidden rounded-3xl bg-ink"
    :style="{ aspectRatio: String(aspect), maxWidth: `calc(68vh * ${aspect})` }"
  >
    <template v-if="stream">
      <CameraPreview
        ref="preview"
        :stream="stream"
        :mirrored="mirrored"
        :muted="muted"
        :label="label"
        class="absolute inset-0"
        @aspect="measured = $event"
      />
      <!-- Area di luar kotak ini digelapkan, jadi yang tersimpan sama dengan yang terlihat. -->
      <div
        class="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 border-2 border-dashed border-white/80 shadow-[0_0_0_9999px_rgba(30,27,46,0.55)]"
        :style="{ width: `${guide.width}%`, height: `${guide.height}%` }"
        aria-hidden="true"
      />
    </template>
    <p v-else class="absolute inset-0 grid place-items-center px-6 text-center text-white/80">
      {{ placeholder }}
    </p>

    <span
      v-if="tag"
      class="absolute top-3 left-3 rounded-full bg-white/90 px-2.5 py-1 text-xs font-semibold text-ink"
    >
      {{ tag }}
    </span>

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
</template>
