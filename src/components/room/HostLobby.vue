<script setup lang="ts">
import { computed } from 'vue'
import { ArrowRight } from '@lucide/vue'
import CameraStage from './CameraStage.vue'
import InviteCard from './InviteCard.vue'
import type { CameraController } from '@/composables/useCamera'

const props = defineProps<{
  camera: CameraController
  inviteLink: string
  inviteAvailable: boolean
  remoteStream: MediaStream | null
}>()

defineEmits<{ next: [] }>()

// Saat sendirian, foto diambil dari kamera sendiri, jadi kamera harus menyala.
const canContinue = computed(() => props.camera.status === 'ready')
</script>

<template>
  <div
    class="mx-auto grid w-full max-w-6xl gap-6 px-4 pt-2 pb-10 sm:px-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:min-h-[calc(100dvh-8rem)] lg:grid-rows-[auto_auto_auto] lg:content-center lg:gap-x-10"
  >
    <div class="lg:col-start-2 lg:row-start-1">
      <p class="text-sm font-semibold text-accent">Lobby</p>
      <h1 class="mt-1 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">Siap foto?</h1>
      <p class="mt-2 leading-relaxed text-ink-soft">
        Cek kamera dan mikrofon, undang teman kalau mau, lalu lanjut pilih layout.
      </p>
    </div>

    <CameraStage
      :camera="camera"
      :remote-stream="remoteStream"
      class="lg:col-start-1 lg:row-span-3 lg:row-start-1"
    />

    <InviteCard
      :available="inviteAvailable"
      :link="inviteLink"
      class="lg:col-start-2 lg:row-start-2"
    />

    <div class="lg:col-start-2 lg:row-start-3">
      <button
        type="button"
        class="flex w-full items-center justify-center gap-2 rounded-full bg-accent px-6 py-3.5 font-semibold text-white shadow-sm shadow-accent/30 transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:bg-line disabled:text-ink-soft disabled:shadow-none"
        :disabled="!canContinue"
        @click="$emit('next')"
      >
        Lanjut Pilih Layout
        <ArrowRight class="size-5" aria-hidden="true" />
      </button>
      <p v-if="!canContinue" class="mt-2 text-center text-sm text-ink-soft">
        Kamera perlu menyala untuk lanjut.
      </p>
    </div>
  </div>
</template>
