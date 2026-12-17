<script setup lang="ts">
import { useTemplateRef, watch } from 'vue'
import { AppError } from '@/lib/errors'
import { centerCrop } from '@/lib/crop'
import { logDev } from '@/lib/log'

const props = defineProps<{
  stream: MediaStream | null
  mirrored: boolean
  label: string
}>()

const emit = defineEmits<{ aspect: [value: number] }>()

const video = useTemplateRef<HTMLVideoElement>('video')

watch(
  [video, () => props.stream],
  ([element, stream]) => {
    if (!element || element.srcObject === stream) return
    element.srcObject = stream
    // play() bisa ditolak browser (misalnya saat tab di belakang). Bukan error untuk user.
    if (stream) element.play().catch((error: unknown) => logDev('Video belum bisa diputar:', error))
  },
  { immediate: true, flush: 'post' },
)

function reportAspect() {
  const element = video.value
  if (element && element.videoWidth > 0 && element.videoHeight > 0) {
    emit('aspect', element.videoWidth / element.videoHeight)
  }
}

/**
 * Mengambil foto dari frame video yang sedang tampil, dengan resolusi penuh kamera
 * (SPEC bagian 7). Kalau kamera depan, hasilnya dicerminkan seperti preview.
 */
async function capture(ratio: number): Promise<Blob> {
  const element = video.value
  if (!element || element.readyState < 2 || element.videoWidth === 0) {
    throw new AppError('capture-failed')
  }
  const box = centerCrop({ width: element.videoWidth, height: element.videoHeight }, ratio)
  const canvas = document.createElement('canvas')
  canvas.width = box.width
  canvas.height = box.height
  const context = canvas.getContext('2d')
  if (!context) throw new AppError('capture-failed')

  if (props.mirrored) {
    context.translate(canvas.width, 0)
    context.scale(-1, 1)
  }
  context.drawImage(element, box.x, box.y, box.width, box.height, 0, 0, box.width, box.height)

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/jpeg', 0.92),
  )
  if (!blob) throw new AppError('capture-failed')
  return blob
}

defineExpose({ capture })
</script>

<template>
  <!-- muted: suara sendiri tidak diputar ulang. playsinline: wajib di iPhone. -->
  <video
    ref="video"
    autoplay
    muted
    playsinline
    :aria-label="label"
    class="size-full object-cover"
    :class="{ '-scale-x-100': mirrored }"
    @loadedmetadata="reportAspect"
    @resize="reportAspect"
  />
</template>
