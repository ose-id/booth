<script setup lang="ts">
import { computed, ref, useTemplateRef, watch } from 'vue'
import { logDev } from '@/lib/log'

const props = defineProps<{ stream: MediaStream | null; fill?: boolean }>()

const video = useTemplateRef<HTMLVideoElement>('video')

// Track video yang belum mengirim gambar (muted) ditandai, supaya placeholder tampil.
const live = ref(false)

function watchTrack(track: MediaStreamTrack) {
  const update = () => (live.value = !track.muted)
  track.addEventListener('mute', update)
  track.addEventListener('unmute', update)
  update()
}

watch(
  () => props.stream,
  (stream) => {
    live.value = false
    for (const track of stream?.getVideoTracks() ?? []) watchTrack(track)
  },
  { immediate: true },
)

watch(
  [video, () => props.stream],
  ([element, stream]) => {
    if (!element || element.srcObject === stream) return
    element.srcObject = stream
    // Suara teman diputar, jadi elemen ini tidak di-mute. play() bisa ditolak browser sebelum ada klik.
    if (stream)
      element.play().catch((error: unknown) => logDev('Video teman belum diputar:', error))
  },
  { immediate: true, flush: 'post' },
)

const showVideo = computed(() => props.stream !== null && live.value)

/** Elemen video teman, untuk digabung ke foto saat sesi (SPEC bagian 7). */
defineExpose({ element: () => video.value })
</script>

<template>
  <div
    class="relative aspect-[4/3] overflow-hidden rounded-2xl bg-ink ring-1 ring-white/20 shadow-lg"
    :class="fill ? 'w-full' : 'w-40'"
  >
    <video
      v-show="showVideo"
      ref="video"
      autoplay
      playsinline
      aria-label="Video teman"
      class="size-full object-cover"
    />
    <div
      v-if="!showVideo"
      class="absolute inset-0 grid place-items-center px-2 text-center text-xs text-white/80"
    >
      Menunggu video teman
    </div>
  </div>
</template>
