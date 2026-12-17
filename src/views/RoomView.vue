<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import BrandMark from '@/components/BrandMark.vue'
import ErrorCard from '@/components/ui/ErrorCard.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import StepBoundary from '@/components/ui/StepBoundary.vue'
import RoomHeader from '@/components/room/RoomHeader.vue'
import HostLobby from '@/components/room/HostLobby.vue'
import GuestLobby from '@/components/room/GuestLobby.vue'
import LayoutPicker from '@/components/room/LayoutPicker.vue'
import SessionStep from '@/components/room/SessionStep.vue'
import ReviewStep from '@/components/room/ReviewStep.vue'
import StepPlaceholder from '@/components/room/StepPlaceholder.vue'
import DecorateStep from '@/components/room/DecorateStep.vue'
import DownloadStep from '@/components/room/DownloadStep.vue'
import { isRoomCode, isRoomKey } from '@/collab/ids'
import { clearHostToken, createSession, getHostToken } from '@/collab/session'
import { isInviteAvailable } from '@/collab/signal'
import { useCamera } from '@/composables/useCamera'
import { usePhotos } from '@/composables/usePhotos'
import { useDesign } from '@/composables/useDesign'
import { useCollab } from '@/composables/useCollab'
import type { LayoutId } from '@/data/layouts'
import { STEP_LABELS, stepNeedsCamera, type RoomStep } from '@/data/steps'
import { buildInviteLink } from '@/lib/invite'
import { AppError } from '@/lib/errors'
import { notify, notifyError } from '@/lib/notices'

// App.vue memberi key per alamat, jadi setiap ruangan mendapat komponen baru.
const route = useRoute()
const router = useRouter()

const kode = String(route.params.kode ?? '')
const kunci = String(route.params.kunci ?? '')
const valid = isRoomCode(kode) && isRoomKey(kunci)
const role: 'host' | 'guest' = valid && getHostToken(kode) ? 'host' : 'guest'

const inviteLink = valid ? buildInviteLink(kode, kunci) : ''
const inviteAvailable = isInviteAvailable()

// Langkah aktif. Nanti disimpan di dokumen Yjs supaya tersinkron saat berdua.
const step = ref<RoomStep>('lobby')
const confirmEnd = ref(false)

// Kamera milik ruangan, bukan milik Lobby, supaya video call tidak putus
// saat pindah langkah. Saat sendirian, kamera hanya menyala di Lobby dan Sesi Foto.
const camera = useCamera()
const cameraWanted = computed(() => valid && stepNeedsCamera(step.value))
watch(cameraWanted, (wanted) => (camera.active = wanted), { immediate: true })

// Foto dan layout sesi ini. Hilang saat RoomView dilepas (keluar atau akhiri sesi).
const photos = usePhotos()
const { layoutId, layout, shots, total, complete, hasShots } = photos

// Desain (tema, filter, stiker, teks) ada di dokumen Yjs. Dibuat sekali per ruangan.
const design = useDesign()

// Sambungan ke teman. Hanya aktif kalau alamat server perantara sudah diatur.
const collab = valid ? useCollab({ doc: design.design.doc, kode, kunci, role }) : null
if (collab) {
  watch(collab.status, (next, previous) => {
    if (next === 'linked' && previous !== 'linked')
      notify({ tone: 'success', text: 'Teman sudah terhubung' })
    if (next === 'failed') notifyError(new AppError('peer-connect-failed'))
    if (next === 'offline' && collab.error.value) notifyError(collab.error.value)
  })
}

// Null kalau sedang mengambil foto baru, angka kalau mengambil ulang satu foto.
const retakeIndex = ref<number | null>(null)

/** Mulai lagi: foto dan desain dihapus, lalu kembali ke Pilih Layout di perangkat ini. */
function restart(): void {
  design.reset()
  photos.reset()
  retakeIndex.value = null
  step.value = 'layout'
}
const sessionIndex = computed(() => retakeIndex.value ?? photos.nextIndex.value)

function chooseLayout(id: LayoutId) {
  photos.chooseLayout(id)
}

function goToSessionOrReview() {
  step.value = complete.value ? 'review' : 'session'
}

function onShot(blob: Blob) {
  photos.setShot(sessionIndex.value, blob)
  retakeIndex.value = null
  step.value = complete.value ? 'review' : 'session'
}

function startRetake(index: number) {
  retakeIndex.value = index
  step.value = 'session'
}

function cancelRetake() {
  retakeIndex.value = null
  step.value = 'review'
}

function endSession() {
  clearHostToken(kode)
  router.replace({ name: 'landing' })
}

function leave() {
  router.replace({ name: 'landing' })
}

function startSolo() {
  const session = createSession()
  router.replace({ name: 'room', params: { kode: session.kode, kunci: session.kunci } })
}

// Kalau langkah berganti selagi mengambil ulang, batalkan mode ambil ulang.
watch(step, (next) => {
  if (next !== 'session') retakeIndex.value = null
})
</script>

<template>
  <div class="flex min-h-dvh flex-col bg-surface">
    <template v-if="valid">
      <RoomHeader :role="role" @end="confirmEnd = true" @leave="leave" />

      <main class="flex-1">
        <StepBoundary :key="step">
          <template v-if="step === 'lobby'">
            <HostLobby
              v-if="role === 'host'"
              :camera="camera"
              :invite-link="inviteLink"
              :invite-available="inviteAvailable"
              @next="step = 'layout'"
            />
            <GuestLobby
              v-else
              :camera="camera"
              :invite-available="inviteAvailable"
              @solo="startSolo"
            />
          </template>

          <LayoutPicker
            v-else-if="step === 'layout'"
            :current="layoutId"
            :has-shots="hasShots"
            :complete="complete"
            @choose="chooseLayout"
            @next="goToSessionOrReview"
            @back="step = 'lobby'"
          />

          <SessionStep
            v-else-if="step === 'session' && layout"
            :camera="camera"
            :layout="layout"
            :index="sessionIndex"
            :total="total"
            :retake="retakeIndex !== null"
            @shot="onShot"
            @back="step = 'layout'"
            @cancel="cancelRetake"
          />

          <ReviewStep
            v-else-if="step === 'review' && layout"
            :layout="layout"
            :shots="shots"
            @retake="startRetake"
            @next="step = 'decorate'"
            @back="step = 'layout'"
          />

          <DecorateStep
            v-else-if="step === 'decorate' && layout && complete"
            :layout="layout"
            :shots="shots"
            :design="design"
            @back="step = 'review'"
            @next="step = 'download'"
          />

          <DownloadStep
            v-else-if="step === 'download' && layout && complete"
            :layout="layout"
            :shots="shots"
            :design="design"
            @back="step = 'decorate'"
            @restart="restart"
          />

          <StepPlaceholder
            v-else
            :title="STEP_LABELS[step]"
            back-label="Kembali ke Review"
            @back="step = 'review'"
          />
        </StepBoundary>
      </main>

      <ConfirmDialog
        v-model:open="confirmEnd"
        title="Akhiri sesi?"
        message="Foto dan desain di sesi ini akan hilang. Kalau temanmu sudah bergabung, ia juga akan keluar."
        confirm-label="Akhiri Sesi"
        @confirm="endSession"
      />
    </template>

    <template v-else>
      <header class="mx-auto flex h-16 w-full max-w-6xl items-center px-4 sm:px-8">
        <RouterLink to="/" aria-label="Kembali ke beranda">
          <BrandMark />
        </RouterLink>
      </header>
      <main class="flex-1 px-4 py-16">
        <ErrorCard error="session-not-found" />
      </main>
    </template>
  </div>
</template>
