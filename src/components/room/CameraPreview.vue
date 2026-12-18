<script setup lang="ts">
import { useTemplateRef, watch } from 'vue'
import { AppError } from '@/lib/errors'
import { centerCrop } from '@/lib/crop'
import { logDev } from '@/lib/log'

const props = withDefaults(
  defineProps<{
    stream: MediaStream | null
    mirrored: boolean
    label: string
    /** Suara sendiri dimatikan supaya tidak menggema. Video teman memutar suaranya. */
    muted?: boolean
  }>(),
  { muted: true },
)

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
 * Video teman yang ikut difoto. onLeft: teman di sisi kiri (kalau tidak, di kanan).
 * mirrored: teman memakai kamera depan, jadi sisinya dicerminkan seperti di layarnya.
 */
export interface Partner {
  element: HTMLVideoElement
  onLeft: boolean
  mirrored: boolean
}

/**
 * Menggambar bagian tengah `source` ke area (x, 0, width, height) pada kanvas.
 * Dicerminkan kalau perlu, supaya sama seperti preview.
 */
function drawSide(
  context: CanvasRenderingContext2D,
  source: HTMLVideoElement,
  mirrored: boolean,
  x: number,
  width: number,
  height: number,
): void {
  const crop = centerCrop({ width: source.videoWidth, height: source.videoHeight }, width / height)
  context.save()
  if (mirrored) {
    context.translate(x + width, 0)
    context.scale(-1, 1)
    context.drawImage(source, crop.x, crop.y, crop.width, crop.height, 0, 0, width, height)
  } else {
    context.drawImage(source, crop.x, crop.y, crop.width, crop.height, x, 0, width, height)
  }
  context.restore()
}

/**
 * Mengambil foto dari frame video yang sedang tampil, dengan resolusi penuh kamera
 * (SPEC bagian 7). Kalau ada video teman yang siap, keduanya digabung berdampingan
 * dalam satu foto dengan ukuran slot yang sama. Kalau kamera depan, sisi kita dicerminkan.
 */
async function capture(ratio: number, partner: Partner | null = null): Promise<Blob> {
  const element = video.value
  if (!element || element.readyState < 2 || element.videoWidth === 0) {
    throw new AppError('capture-failed')
  }
  const friend =
    partner && partner.element.readyState >= 2 && partner.element.videoWidth > 0 ? partner : null
  const box = centerCrop({ width: element.videoWidth, height: element.videoHeight }, ratio)
  const canvas = document.createElement('canvas')
  canvas.width = box.width
  canvas.height = box.height
  const context = canvas.getContext('2d')
  if (!context) throw new AppError('capture-failed')

  if (friend) {
    const half = box.width / 2
    const ownX = friend.onLeft ? half : 0
    const friendX = friend.onLeft ? 0 : half
    drawSide(context, element, props.mirrored, ownX, half, box.height)
    drawSide(context, friend.element, friend.mirrored, friendX, half, box.height)
  } else {
    drawSide(context, element, props.mirrored, 0, box.width, box.height)
  }

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/jpeg', 0.92),
  )
  if (!blob) throw new AppError('capture-failed')
  return blob
}

defineExpose({ capture, element: () => video.value })
</script>

<template>
  <!-- playsinline: wajib di iPhone. -->
  <video
    ref="video"
    autoplay
    :muted="muted"
    playsinline
    :aria-label="label"
    class="size-full object-cover"
    :class="{ '-scale-x-100': mirrored }"
    @loadedmetadata="reportAspect"
    @resize="reportAspect"
  />
</template>
