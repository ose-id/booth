<script setup lang="ts">
import { Mic, MicOff, SwitchCamera, Video, VideoOff } from '@lucide/vue'

defineProps<{
  muted: boolean
  hasMic: boolean
  canSwitch: boolean
  switching: boolean
  videoOff: boolean
}>()

defineEmits<{ toggleMute: []; toggleVideo: []; switchCamera: [] }>()
</script>

<template>
  <div class="flex items-center justify-center gap-3">
    <button
      type="button"
      class="grid size-12 place-items-center rounded-full shadow-md backdrop-blur transition disabled:cursor-not-allowed"
      :class="
        muted || !hasMic
          ? 'bg-danger text-white hover:brightness-95 disabled:opacity-80'
          : 'bg-white/90 text-ink hover:bg-white'
      "
      :disabled="!hasMic"
      :aria-pressed="hasMic ? muted : undefined"
      :aria-label="
        !hasMic ? 'Mikrofon tidak aktif' : muted ? 'Nyalakan mikrofon' : 'Matikan mikrofon'
      "
      :title="!hasMic ? 'Mikrofon tidak aktif' : muted ? 'Nyalakan mikrofon' : 'Matikan mikrofon'"
      @click="$emit('toggleMute')"
    >
      <MicOff v-if="muted || !hasMic" class="size-5" aria-hidden="true" />
      <Mic v-else class="size-5" aria-hidden="true" />
    </button>

    <button
      type="button"
      class="grid size-12 place-items-center rounded-full shadow-md backdrop-blur transition"
      :class="
        videoOff
          ? 'bg-danger text-white hover:brightness-95'
          : 'bg-white/90 text-ink hover:bg-white'
      "
      :aria-pressed="videoOff"
      :aria-label="videoOff ? 'Nyalakan kamera' : 'Matikan kamera'"
      :title="videoOff ? 'Nyalakan kamera' : 'Matikan kamera'"
      @click="$emit('toggleVideo')"
    >
      <VideoOff v-if="videoOff" class="size-5" aria-hidden="true" />
      <Video v-else class="size-5" aria-hidden="true" />
    </button>

    <button
      v-if="canSwitch"
      type="button"
      class="grid size-12 place-items-center rounded-full bg-white/90 text-ink shadow-md backdrop-blur transition hover:bg-white disabled:opacity-60"
      :disabled="switching"
      aria-label="Ganti kamera"
      title="Ganti kamera"
      @click="$emit('switchCamera')"
    >
      <SwitchCamera class="size-5" aria-hidden="true" />
    </button>
  </div>
</template>
