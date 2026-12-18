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
import RemoteVideo from '@/components/room/RemoteVideo.vue'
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
import { useSharedNav } from '@/composables/useSharedNav'
import { useSharedCountdown } from '@/composables/useSharedCountdown'
import { useSharedSubject } from '@/composables/useSharedSubject'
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

// Foto dan layout sesi ini. Hilang saat RoomView dilepas (keluar atau akhiri sesi).
const photos = usePhotos()
const { layoutId, layout, shots, total, complete, hasShots } = photos

// Desain (tema, filter, stiker, teks) ada di dokumen Yjs. Dibuat sekali per ruangan.
const design = useDesign()

// Sambungan ke teman. Hanya aktif kalau alamat server perantara sudah diatur.
// Countdown Ambil Foto bersama. Tekanan pertama yang dipakai (SPEC bagian 7).
const shotSync = useSharedCountdown(design.design.doc, design.design.meta)
// Siapa yang difoto. Foto diambil di perangkatnya (SPEC bagian 7).
const subjectSync = useSharedSubject(design.design.doc, design.design.meta)
const subject = subjectSync.subject

/** Foto dari teman masuk ke slot yang sama. Indeks di luar layout kita diabaikan. */
function receivePhoto(index: number, blob: Blob) {
  if (!layout.value || index >= total.value) return
  photos.setShot(index, blob)
}

const collab = valid
  ? useCollab({
      doc: design.design.doc,
      kode,
      kunci,
      role,
      onPhoto: receivePhoto,
      // Teman yang baru masuk menerima foto yang sudah ada.
      onFileReady: () => {
        shots.value.forEach((shot, index) => {
          if (shot) collab?.sendPhoto(index, shot.blob)
        })
      },
    })
  : null
// Kamera tetap menyala selama berdua (SPEC bagian 5.3), walaupun langkahnya tidak membutuhkan kamera.
const linked = computed(() => collab?.status.value === 'linked')
const cameraWanted = computed(() => valid && (stepNeedsCamera(step.value) || linked.value))
watch(cameraWanted, (wanted) => (camera.active = wanted), { immediate: true })
// Kamera bisa diganti (switchCamera, retryMic). Track baru langsung dikirim ke teman.
if (collab) {
  const sendLocal = collab.setLocalStream
  watch(
    () => camera.stream,
    (stream: MediaStream | null) => sendLocal(stream),
    { immediate: true },
  )
}
if (collab) {
  watch(collab.status, (next, previous) => {
    if (next === 'linked' && previous !== 'linked')
      notify({ tone: 'success', text: 'Teman sudah terhubung' })
    if (next === 'failed') notifyError(new AppError('peer-connect-failed'))
    if (next === 'offline' && collab.error.value) notifyError(collab.error.value)
  })
}

// Langkah dan layout disamakan lewat dokumen Yjs. Foto belum ikut (belum ada transfer file).
useSharedNav({
  doc: design.design.doc,
  meta: design.design.meta,
  step,
  layoutId,
  canShow: (next) => {
    if (next === 'lobby' || next === 'layout') return true
    if (next === 'session') return layout.value !== null
    return layout.value !== null && complete.value
  },
  setLayout: (id) => {
    // Teman mengganti layout dari layarnya, jadi foto di sini ikut terhapus. Beri tahu dulu.
    if (hasShots.value) {
      notify({ tone: 'success', text: 'Teman mengganti layout. Foto yang sudah diambil dihapus.' })
    }
    photos.chooseLayout(id)
  },
  clearLayout: () => photos.reset(),
})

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
  const index = sessionIndex.value
  photos.setShot(index, blob)
  collab?.sendPhoto(index, blob)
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

      <div
        v-if="role === 'host' && collab?.knock.value"
        class="fixed inset-x-0 top-16 z-30 mx-auto flex w-fit items-center gap-3 rounded-2xl border border-line bg-white px-4 py-3 shadow-lg"
        role="alertdialog"
        aria-live="assertive"
      >
        <p class="text-sm font-medium text-ink">Ada teman yang ingin bergabung</p>
        <button
          type="button"
          class="rounded-full bg-accent px-4 py-1.5 text-sm font-semibold text-white hover:bg-accent-hover"
          @click="collab?.approve()"
        >
          Izinkan
        </button>
        <button
          type="button"
          class="rounded-full border border-line px-4 py-1.5 text-sm font-semibold text-ink-soft hover:text-ink"
          @click="collab?.reject()"
        >
          Tolak
        </button>
      </div>

      <main class="flex-1">
        <!-- Posisi tetap ada di pembungkus, supaya class relative di RemoteVideo tidak menimpanya. -->
        <div
          v-if="collab?.remoteStream.value && step !== 'lobby' && step !== 'session'"
          class="fixed right-3 bottom-3 z-20"
        >
          <RemoteVideo :stream="collab.remoteStream.value" />
        </div>
        <StepBoundary :key="step">
          <template v-if="step === 'lobby'">
            <HostLobby
              v-if="role === 'host'"
              :camera="camera"
              :invite-link="inviteLink"
              :invite-available="inviteAvailable"
              :remote-stream="collab?.remoteStream.value ?? null"
              @next="step = 'layout'"
            />
            <GuestLobby
              v-else
              :camera="camera"
              :invite-available="inviteAvailable"
              :remote-stream="collab?.remoteStream.value ?? null"
              :join-status="collab?.status.value ?? 'connecting'"
              @join="collab?.join()"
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
            :sync="shotSync"
            :role="role"
            :subject="subject"
            :remote-stream="collab?.remoteStream.value ?? null"
            :can-swap="role === 'host' && subject !== role && !collab?.remoteStream.value"
            @swap="subjectSync.set(role)"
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
            :remote-focus="collab?.remoteFocus.value ?? null"
            @focus="collab?.sendFocus($event)"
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
