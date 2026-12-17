<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ArrowLeft, ArrowRight, Check } from '@lucide/vue'
import LayoutPreview from '@/components/preview/LayoutPreview.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import { LAYOUT_LIST, type LayoutId } from '@/data/layouts'
import {
  SAMPLE_LOOKS_A,
  SAMPLE_LOOKS_B,
  SAMPLE_LOOKS_C,
  type PersonLook,
} from '@/data/illustrations'
import { THEMES, type ThemeId } from '@/data/themes'

const props = defineProps<{
  current: LayoutId | null
  hasShots: boolean
  /** Lanjut ke Review kalau semua foto sudah ada, kalau belum ke Sesi Foto. */
  complete: boolean
}>()

const emit = defineEmits<{ choose: [id: LayoutId]; next: []; back: [] }>()

// Tema dan ilustrasi tetap per layout supaya pratinjaunya konsisten.
const PREVIEW: Record<LayoutId, { theme: ThemeId; looks: PersonLook[] }> = {
  'strip-3': { theme: 'sakura', looks: SAMPLE_LOOKS_C },
  'strip-4': { theme: 'retro-film', looks: SAMPLE_LOOKS_A },
  'grid-2x2': { theme: 'pink-polkadot', looks: SAMPLE_LOOKS_B },
  'grid-2x3': { theme: 'pastel-bintang', looks: SAMPLE_LOOKS_A },
  polaroid: { theme: 'klasik-putih', looks: [SAMPLE_LOOKS_B[0]!] },
}

const pending = ref<LayoutId | null>(null)
const confirmOpen = ref(false)

const canContinue = computed(() => props.current !== null)
const nextLabel = computed(() => (props.complete ? 'Lanjut ke Review' : 'Lanjut ke Sesi Foto'))

function pick(id: LayoutId) {
  if (id === props.current) return
  // Mengganti layout menghapus foto yang sudah diambil, jadi minta konfirmasi dulu.
  if (props.hasShots) {
    pending.value = id
    confirmOpen.value = true
    return
  }
  emit('choose', id)
}

function confirmChange() {
  if (pending.value) emit('choose', pending.value)
  pending.value = null
}

watch(confirmOpen, (open) => {
  if (!open) pending.value = null
})

function sizeText(width: number, height: number): string {
  return `${width} × ${height} px`
}
</script>

<template>
  <div class="mx-auto w-full max-w-6xl px-4 pt-2 pb-10 sm:px-8">
    <div class="max-w-2xl">
      <p class="text-sm font-semibold text-accent">Pilih Layout</p>
      <h1 class="mt-1 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
        Mau foto dengan gaya apa?
      </h1>
      <p class="mt-2 leading-relaxed text-ink-soft">
        Ukuran hasil di bawah sudah termasuk area bawah untuk hiasan. Hasil akhirnya dikirim sebagai
        satu gambar gabungan.
      </p>
    </div>

    <ul class="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
      <li v-for="layout in LAYOUT_LIST" :key="layout.id">
        <button
          type="button"
          class="flex h-full w-full flex-col rounded-3xl bg-white p-4 text-left ring-1 transition"
          :class="
            current === layout.id
              ? 'ring-2 ring-accent shadow-md shadow-accent/10'
              : 'ring-line hover:ring-accent-line'
          "
          :aria-pressed="current === layout.id"
          @click="pick(layout.id)"
        >
          <div class="flex h-72 w-full items-center justify-center rounded-2xl bg-surface p-3">
            <LayoutPreview
              :layout-id="layout.id"
              :theme-id="PREVIEW[layout.id].theme"
              :looks="PREVIEW[layout.id].looks"
              :label="`Contoh layout ${layout.name}`"
              class="h-full w-auto max-w-full drop-shadow"
            />
          </div>

          <div class="mt-4 flex items-start justify-between gap-2">
            <div>
              <p class="font-semibold text-ink">{{ layout.name }}</p>
              <p class="mt-0.5 text-sm text-ink-soft">
                {{ layout.slots.length }} foto · {{ THEMES[PREVIEW[layout.id].theme].name }}
              </p>
            </div>
            <span
              v-if="current === layout.id"
              class="grid size-7 shrink-0 place-items-center rounded-full bg-accent text-white"
            >
              <Check class="size-4" aria-hidden="true" />
            </span>
          </div>
          <p class="mt-2 text-xs text-ink-soft">{{ sizeText(layout.width, layout.height) }}</p>
        </button>
      </li>
    </ul>

    <div class="mt-10 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
      <button
        type="button"
        class="inline-flex items-center justify-center gap-2 rounded-full bg-white px-6 py-3 font-semibold text-ink ring-1 ring-line transition hover:ring-accent-line"
        @click="emit('back')"
      >
        <ArrowLeft class="size-5" aria-hidden="true" />
        Kembali ke Lobby
      </button>
      <button
        type="button"
        class="inline-flex items-center justify-center gap-2 rounded-full bg-accent px-7 py-3 font-semibold text-white shadow-sm shadow-accent/30 transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:bg-line disabled:text-ink-soft disabled:shadow-none"
        :disabled="!canContinue"
        @click="emit('next')"
      >
        {{ nextLabel }}
        <ArrowRight class="size-5" aria-hidden="true" />
      </button>
    </div>

    <ConfirmDialog
      v-model:open="confirmOpen"
      title="Ganti layout?"
      message="Foto yang sudah diambil akan hilang."
      confirm-label="Ganti Layout"
      @confirm="confirmChange"
    />
  </div>
</template>
