<script setup lang="ts">
import { LoaderCircle } from '@lucide/vue'
import CameraPreview from './CameraPreview.vue'
import CallControls from './CallControls.vue'
import RemoteVideo from './RemoteVideo.vue'
import ErrorCard from '@/components/ui/ErrorCard.vue'
import type { CameraController } from '@/composables/useCamera'
import type { ErrorAction } from '@/lib/errors'

const props = defineProps<{ camera: CameraController; remoteStream?: MediaStream | null }>()

function onCameraAction(action: ErrorAction) {
  if (action === 'retry') void props.camera.start()
}

function onMicAction(action: ErrorAction) {
  if (action === 'continue') props.camera.dismissMicError()
  if (action === 'retry') void props.camera.retryMic()
}
</script>

<template>
  <div class="grid gap-3" :class="remoteStream ? 'sm:grid-cols-2' : ''">
    <div
      v-if="camera.status === 'error' && camera.error"
      class="grid min-h-72 place-items-center rounded-3xl bg-white px-4 py-8 ring-1 ring-line"
    >
      <ErrorCard :error="camera.error" @action="onCameraAction" />
    </div>

    <div v-else class="relative aspect-[4/3] w-full overflow-hidden rounded-3xl bg-ink">
      <CameraPreview
        v-if="camera.stream"
        :stream="camera.stream"
        :mirrored="camera.mirrored"
        label="Preview kamera kamu"
        class="absolute inset-0"
      />

      <div
        v-if="camera.status !== 'ready'"
        class="absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center text-white"
      >
        <LoaderCircle class="size-8 animate-spin text-accent-line" aria-hidden="true" />
        <p class="font-semibold">Menyalakan kamera...</p>
        <p class="max-w-xs text-sm text-white/70">
          Izinkan akses kamera dan mikrofon saat browser bertanya.
        </p>
      </div>

      <CallControls
        v-else
        class="absolute inset-x-0 bottom-4"
        :muted="camera.muted"
        :has-mic="camera.hasMic"
        :can-switch="camera.canSwitch"
        :switching="camera.switching"
        @toggle-mute="camera.toggleMute()"
        @toggle-video="camera.toggleVideo()"
        :video-off="camera.videoOff"
        @switch-camera="camera.switchCamera()"
      />
    </div>

    <ErrorCard
      v-if="camera.micError && camera.status === 'ready'"
      :error="camera.micError"
      variant="inline"
      @action="onMicAction"
    />

    <RemoteVideo v-if="remoteStream" fill :stream="remoteStream" />
  </div>
</template>
