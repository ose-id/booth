<script setup lang="ts">
import { ShieldCheck, WifiOff } from '@lucide/vue'
import CameraStage from './CameraStage.vue'
import { ERROR_CATALOG } from '@/lib/errors'
import type { CameraController } from '@/composables/useCamera'
import type { CollabStatus } from '@/composables/useCollab'

defineProps<{
  camera: CameraController
  inviteAvailable: boolean
  remoteStream: MediaStream | null
  joinStatus: CollabStatus
}>()

defineEmits<{ join: []; solo: [] }>()
</script>

<template>
  <div
    class="mx-auto grid w-full max-w-6xl gap-6 px-4 pt-2 pb-10 sm:px-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:min-h-[calc(100dvh-8rem)] lg:grid-rows-[auto_auto] lg:content-center lg:gap-x-10"
  >
    <div class="lg:col-start-2 lg:row-start-1">
      <p class="text-sm font-semibold text-accent">Undangan</p>
      <h1 class="mt-1 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
        Kamu diundang ke Booth
      </h1>
      <p class="mt-2 leading-relaxed text-ink-soft">
        Temanmu mengajak foto bareng. Cek kamera dan mikrofonmu dulu, lalu tekan Gabung.
      </p>
    </div>

    <CameraStage
      :camera="camera"
      :remote-stream="remoteStream"
      class="lg:col-start-1 lg:row-span-2 lg:row-start-1"
    />

    <section
      class="self-start rounded-3xl bg-white p-6 ring-1 ring-line lg:col-start-2 lg:row-start-2"
    >
      <template v-if="inviteAvailable">
        <p v-if="joinStatus === 'asking'" class="text-center font-medium text-ink">
          Menunggu izin dari pembuat sesi...
        </p>
        <p v-else-if="joinStatus === 'linking'" class="text-center font-medium text-ink">
          Diizinkan. Menyambungkan...
        </p>
        <p v-else-if="joinStatus === 'linked'" class="text-center font-medium text-ink">
          Sudah tersambung. Tunggu pembuat sesi memilih layout.
        </p>
        <p v-if="joinStatus === 'rejected'" class="mb-4 text-sm leading-relaxed text-ink-soft">
          {{ ERROR_CATALOG['join-rejected'].message }}
        </p>
        <button
          v-if="!['asking', 'linking', 'linked'].includes(joinStatus)"
          type="button"
          class="w-full rounded-full bg-accent px-6 py-3.5 font-semibold text-white shadow-sm shadow-accent/30 transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:bg-line disabled:text-ink-soft disabled:shadow-none"
          :disabled="camera.status !== 'ready' || joinStatus === 'connecting'"
          @click="$emit('join')"
        >
          Gabung
        </button>
        <p class="mt-4 flex items-start gap-2 text-sm leading-relaxed text-ink-soft">
          <ShieldCheck class="mt-0.5 size-4 shrink-0 text-accent" aria-hidden="true" />
          Kamera kalian baru saling terlihat setelah pembuat sesi mengizinkan kamu masuk.
        </p>
      </template>

      <template v-else>
        <p class="flex items-start gap-2 text-sm leading-relaxed text-ink-soft">
          <WifiOff class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {{ ERROR_CATALOG['signal-unavailable'].message }}
        </p>
        <button
          type="button"
          disabled
          class="mt-4 w-full cursor-not-allowed rounded-full bg-line px-6 py-3.5 font-semibold text-ink-soft"
        >
          Gabung
        </button>
        <button
          type="button"
          class="mt-3 w-full rounded-full bg-white px-6 py-3.5 font-semibold text-ink ring-1 ring-line transition hover:ring-accent-line"
          @click="$emit('solo')"
        >
          Foto Sendiri
        </button>
      </template>
    </section>
  </div>
</template>
