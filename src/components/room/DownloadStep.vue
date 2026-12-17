<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useTemplateRef } from 'vue'
import { ArrowLeft, Download, RotateCcw } from '@lucide/vue'
import DesignCanvas from '@/components/decorate/DesignCanvas.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import type { Design } from '@/composables/useDesign'
import type { Shot } from '@/composables/usePhotos'
import type { Layout } from '@/data/layouts'
import { loadDesignFonts } from '@/lib/designFonts'
import { deliverJpeg, isCancelled, resultFileName } from '@/lib/exportFile'
import { AppError } from '@/lib/errors'
import { notifyError } from '@/lib/notices'

const props = defineProps<{
  layout: Layout
  shots: readonly (Shot | null)[]
  design: Design
}>()

const emit = defineEmits<{ back: []; restart: [] }>()

const { themeId, filterId, background, frame, elements } = props.design
const canvas = useTemplateRef<InstanceType<typeof DesignCanvas>>('canvas')
const photoUrls = computed(() => props.shots.flatMap((shot) => (shot ? [shot.url] : [])))

const fontsReady = ref(false)
const busy = ref(false)
const downloaded = ref(false)
const confirmRestart = ref(false)

onMounted(async () => {
  await loadDesignFonts()
  fontsReady.value = true
  window.addEventListener('beforeunload', warnBeforeLeave)
})

onBeforeUnmount(() => window.removeEventListener('beforeunload', warnBeforeLeave))

/** Hasil yang belum di-download akan hilang saat halaman ditutup atau di-refresh. */
function warnBeforeLeave(event: BeforeUnloadEvent): void {
  if (downloaded.value) return
  event.preventDefault()
  event.returnValue = ''
}

async function save(): Promise<void> {
  if (busy.value || !canvas.value) return
  busy.value = true
  try {
    const blob = await canvas.value.exportBlob()
    await deliverJpeg(blob, resultFileName(new Date()))
    downloaded.value = true
  } catch (error) {
    if (isCancelled(error)) return
    notifyError(
      error instanceof AppError ? error : new AppError('export-failed', { original: error }),
    )
  } finally {
    busy.value = false
  }
}

function restart(): void {
  emit('restart')
}
</script>

<template>
  <div class="mx-auto flex w-full max-w-5xl flex-col gap-8 lg:flex-row lg:items-start">
    <div class="w-full lg:flex-1">
      <p class="text-sm font-semibold text-accent">Download</p>
      <h1 class="mt-1 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
        Hasil kamu sudah siap
      </h1>
      <div
        class="mt-6 mx-auto pointer-events-none"
        :style="{ maxWidth: `min(100%, calc(74dvh * ${layout.width / layout.height}))` }"
      >
        <DesignCanvas
          v-if="fontsReady"
          ref="canvas"
          :layout="layout"
          :theme-id="themeId"
          :filter-id="filterId"
          :photos="photoUrls"
          :background="background"
          :frame="frame"
          :elements="elements"
          :selected-id="null"
        />
        <div
          v-else
          class="grid aspect-[1200/1500] place-items-center rounded-2xl bg-white text-sm text-ink-soft"
        >
          Menyiapkan hasil...
        </div>
      </div>
    </div>

    <aside class="flex w-full flex-col gap-4 lg:w-80">
      <div class="rounded-2xl bg-white p-5 ring-1 ring-line">
        <p class="text-sm font-semibold text-ink">Format file</p>
        <p class="mt-1 text-sm leading-relaxed text-ink-soft">
          JPG kualitas 92%, ukuran {{ layout.width }} × {{ layout.height }} px. Hanya hasil gabungan
          yang diunduh.
        </p>
        <button
          type="button"
          class="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-accent px-6 py-3.5 text-base font-semibold text-white shadow-sm shadow-accent/30 transition hover:bg-accent-hover disabled:opacity-60"
          :disabled="busy || !fontsReady"
          @click="save"
        >
          <Download class="size-5" aria-hidden="true" />
          {{ busy ? 'Menyiapkan file...' : 'Download JPG' }}
        </button>
        <p v-if="downloaded" class="mt-3 text-center text-sm text-ink-soft">
          Sudah di-download. Kamu bisa mulai lagi kapan saja.
        </p>
      </div>

      <div class="flex flex-col gap-3">
        <button
          type="button"
          class="inline-flex items-center justify-center gap-2 rounded-full bg-white px-6 py-3 text-base font-semibold text-ink ring-1 ring-line transition hover:bg-surface"
          @click="emit('back')"
        >
          <ArrowLeft class="size-4" aria-hidden="true" />
          Kembali ke Dekorasi
        </button>
        <button
          type="button"
          class="inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-base font-semibold text-ink-soft transition hover:text-ink"
          @click="confirmRestart = true"
        >
          <RotateCcw class="size-4" aria-hidden="true" />
          Mulai Lagi
        </button>
      </div>
    </aside>

    <ConfirmDialog
      v-model:open="confirmRestart"
      title="Mulai lagi?"
      message="Foto dan desain sekarang dihapus, lalu kamu kembali ke Pilih Layout. Hasil yang belum di-download akan hilang."
      confirm-label="Mulai Lagi"
      @confirm="restart"
    />
  </div>
</template>
