<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from 'vue'
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowLeft,
  ArrowRight,
  Copy,
  Download,
  Frame,
  ImageOff,
  ImagePlus,
  Redo2,
  Trash2,
  Undo2,
  Upload,
} from '@lucide/vue'
import DesignCanvas, { type ElementChange } from '@/components/decorate/DesignCanvas.vue'
import type { TextAlign } from '@/collab/design'
import type { Design } from '@/composables/useDesign'
import type { Shot } from '@/composables/usePhotos'
import { FILTERS } from '@/data/filters'
import { DEFAULT_FONT, FONTS, type FontId } from '@/data/fonts'
import type { Layout } from '@/data/layouts'
import { STICKERS, type StickerId } from '@/data/stickers'
import { THEME_LIST, THEMES, type ThemeId } from '@/data/themes'
import { loadDesignFonts } from '@/lib/designFonts'
import { AppError, toAppError } from '@/lib/errors'
import {
  coverCanvas,
  drawToCanvas,
  fitWithin,
  loadImage,
  UPLOAD_ACCEPT,
  validateUpload,
} from '@/lib/imageUpload'
import { countOpaqueHoles, fitFrame, frameTargetSize } from '@/lib/frameRules'
import { downloadFrameTemplate } from '@/lib/frameTemplate'
import { notifyError, notify } from '@/lib/notices'

const props = defineProps<{
  layout: Layout
  shots: readonly (Shot | null)[]
  design: Design
  /** Elemen yang sedang dipilih teman, dikunci dari digeser di sini. */
  remoteFocus?: string | null
}>()

const emit = defineEmits<{ back: []; next: []; focus: [id: string | null] }>()

const { themeId, filterId, background, frame, elements, canUndo, canRedo } = props.design

const fontsReady = ref(false)
const selectedId = ref<string | null>(null)
watch(selectedId, (id) => emit('focus', id))
const photoUrls = computed(() => props.shots.flatMap((shot) => (shot ? [shot.url] : [])))
const previewUrl = computed(() => photoUrls.value[0] ?? '')
const selected = computed(() => elements.value.find((item) => item.id === selectedId.value) ?? null)
const selectedText = computed(() => (selected.value?.kind === 'text' ? selected.value : null))
const stageWidth = computed(
  () => `min(100%, calc(74dvh * ${props.layout.width / props.layout.height}))`,
)

const TEXT_COLORS = ['#1e1b2e', '#ffffff', '#ee6f94', '#5b49bd', '#c9a45c', '#b44c6e']
const ALIGNS: { id: TextAlign; label: string; icon: typeof AlignLeft }[] = [
  { id: 'left', label: 'Rata kiri', icon: AlignLeft },
  { id: 'center', label: 'Rata tengah', icon: AlignCenter },
  { id: 'right', label: 'Rata kanan', icon: AlignRight },
]

onMounted(async () => {
  await loadDesignFonts()
  fontsReady.value = true
  window.addEventListener('keydown', onKeydown)
})

onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))

// Kalau elemen yang dipilih hilang (misalnya karena undo), lepaskan pilihan.
watch(elements, () => {
  if (selectedId.value && !selected.value) selectedId.value = null
})

function themeSwatch(id: ThemeId): string {
  const theme = THEMES[id]
  if (theme.background.kind === 'solid') return theme.background.color
  return `linear-gradient(135deg, ${theme.background.stops.join(', ')})`
}

type UploadKind = 'background' | 'sticker' | 'frame'
const uploadKind = ref<UploadKind>('sticker')
const uploadInput = useTemplateRef<HTMLInputElement>('uploadInput')

/** Satu input file untuk tiga jenis upload; jenisnya dipilih lewat tombol. */
function pickUpload(kind: UploadKind): void {
  uploadKind.value = kind
  uploadInput.value?.click()
}

async function onUpload(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  try {
    validateUpload(file)
    const img = await loadImage(file)
    if (uploadKind.value === 'background') applyBackground(img)
    else if (uploadKind.value === 'sticker') addCustomSticker(img)
    else applyFrame(img)
  } catch (error) {
    notifyError(toAppError(error))
  }
}

/** Latar mengisi kanvas dengan crop tengah dan disimpan sebagai JPEG supaya dokumen tetap ringan. */
function applyBackground(img: HTMLImageElement): void {
  const canvas = coverCanvas(img, props.layout.width, props.layout.height)
  props.design.setBackground(canvas.toDataURL('image/jpeg', 0.9))
}

function addCustomSticker(img: HTMLImageElement): void {
  const size = fitWithin(img.naturalWidth, img.naturalHeight, 220)
  const stored = fitWithin(img.naturalWidth, img.naturalHeight, 800)
  const canvas = drawToCanvas(img, stored.width, stored.height)
  selectedId.value = props.design.addElement({
    kind: 'sticker',
    src: canvas.toDataURL('image/png'),
    x: (props.layout.width - size.width) / 2,
    y: (props.layout.height - size.height) / 2,
    width: size.width,
    height: size.height,
  })
}

/**
 * Frame harus sesuai ukuran layout. Rasio sama tapi ukuran beda diskalakan. Lubang yang
 * tidak transparan hanya diberi peringatan; user tetap boleh lanjut.
 */
function applyFrame(img: HTMLImageElement): void {
  const target = frameTargetSize(props.layout)
  const fit = fitFrame(img.naturalWidth, img.naturalHeight, props.layout)
  if (fit === 'reject') {
    throw new AppError('frame-size', {
      params: {
        layout: props.layout.name,
        width: String(target.width),
        height: String(target.height),
      },
    })
  }
  const canvas = drawToCanvas(img, target.width, target.height)
  const pixels = canvas.getContext('2d')?.getImageData(0, 0, target.width, target.height).data
  if (!pixels) throw new Error('Kanvas tidak tersedia')
  const opaque = countOpaqueHoles(
    props.layout,
    (x, y) => pixels[(y * target.width + x) * 4 + 3] ?? 0,
  )
  props.design.setFrame(canvas.toDataURL('image/png'))
  if (opaque > 0) {
    notify({
      tone: 'error',
      text: `Foto akan tertutup di ${opaque} lubang yang tidak transparan. Kamu tetap bisa lanjut.`,
    })
  }
}

function addSticker(id: StickerId): void {
  const size = 220
  selectedId.value = props.design.addElement({
    kind: 'sticker',
    stickerId: id,
    x: (props.layout.width - size) / 2,
    y: (props.layout.height - size) / 2,
    width: size,
    height: size,
  })
}

function addText(): void {
  const width = Math.round(props.layout.width * 0.7)
  const height = 110
  const area = props.layout.bottomArea
  selectedId.value = props.design.addElement({
    kind: 'text',
    text: 'Tulis di sini',
    fontId: DEFAULT_FONT,
    fontSize: 72,
    color: THEMES[themeId.value].textColor,
    align: 'center',
    x: (props.layout.width - width) / 2,
    y: area.y + (area.height - height) / 2,
    width,
    height,
  })
}

function onChange(id: string, change: ElementChange): void {
  props.design.patchElement(id, change)
}

function duplicateSelected(): void {
  if (!selectedId.value) return
  const copy = props.design.duplicateElement(selectedId.value)
  if (copy) selectedId.value = copy
}

function removeSelected(): void {
  if (!selectedId.value) return
  props.design.removeElement(selectedId.value)
  selectedId.value = null
}

function setFont(fontId: FontId): void {
  if (selectedText.value) props.design.patchElement(selectedText.value.id, { fontId })
}

function setColor(color: string): void {
  if (selectedText.value) props.design.patchElement(selectedText.value.id, { color })
}

function setAlign(align: TextAlign): void {
  if (selectedText.value) props.design.patchElement(selectedText.value.id, { align })
}

function onKeydown(event: KeyboardEvent): void {
  const target = event.target as HTMLElement | null
  if (target?.closest('textarea, input, select')) return
  const mod = event.ctrlKey || event.metaKey
  const key = event.key.toLowerCase()
  if (mod && key === 'z' && !event.shiftKey) {
    event.preventDefault()
    props.design.undo()
  } else if (mod && (key === 'y' || (key === 'z' && event.shiftKey))) {
    event.preventDefault()
    props.design.redo()
  } else if (mod && key === 'd') {
    event.preventDefault()
    duplicateSelected()
  } else if ((event.key === 'Delete' || event.key === 'Backspace') && selectedId.value) {
    event.preventDefault()
    removeSelected()
  } else if (event.key === 'Escape' && selectedId.value) {
    // Escape melepas pilihan, seperti klik di area kosong kanvas.
    selectedId.value = null
  }
}
</script>

<template>
  <section
    class="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 pt-2 pb-10 sm:px-8 lg:flex-row lg:gap-10"
  >
    <div class="flex min-w-0 flex-1 flex-col gap-4 lg:sticky lg:top-4 lg:self-start">
      <div>
        <p class="text-sm font-semibold text-accent">Dekorasi</p>
        <h1 class="mt-1 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
          Biar hasilnya makin kamu
        </h1>
        <p class="mt-2 text-sm leading-relaxed text-ink-soft">
          Geser elemen untuk memindahkannya. Ketuk dua kali teks untuk mengubah isinya. Titik di
          sudut dipakai untuk mengubah ukuran dan memutar.
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <button
          type="button"
          class="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-2 text-sm font-semibold text-ink ring-1 ring-line transition hover:bg-surface disabled:opacity-40"
          :disabled="!canUndo"
          aria-label="Urungkan"
          @click="design.undo()"
        >
          <Undo2 class="size-4" aria-hidden="true" />
          Urungkan
        </button>
        <button
          type="button"
          class="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-2 text-sm font-semibold text-ink ring-1 ring-line transition hover:bg-surface disabled:opacity-40"
          :disabled="!canRedo"
          aria-label="Ulangi"
          @click="design.redo()"
        >
          <Redo2 class="size-4" aria-hidden="true" />
          Ulangi
        </button>
        <button
          type="button"
          class="ml-auto inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-2 text-sm font-semibold text-ink ring-1 ring-line transition hover:bg-surface disabled:opacity-40"
          :disabled="!selected"
          aria-label="Salin elemen"
          @click="duplicateSelected"
        >
          <Copy class="size-4" aria-hidden="true" />
          Salin
        </button>
        <button
          type="button"
          class="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-2 text-sm font-semibold text-danger ring-1 ring-line transition hover:bg-surface disabled:opacity-40"
          :disabled="!selected"
          @click="removeSelected"
        >
          <Trash2 class="size-4" aria-hidden="true" />
          Hapus
        </button>
      </div>

      <div class="mx-auto w-full" :style="{ maxWidth: stageWidth }">
        <DesignCanvas
          v-if="fontsReady"
          :layout="layout"
          :theme-id="themeId"
          :filter-id="filterId"
          :photos="photoUrls"
          :background="background"
          :frame="frame"
          :elements="elements"
          :selected-id="selectedId"
          :locked-id="remoteFocus ?? null"
          @select="selectedId = $event"
          @change="onChange"
        />
        <div
          v-else
          class="flex w-full items-center justify-center rounded-2xl bg-white text-sm text-ink-soft"
          :style="{ aspectRatio: `${layout.width} / ${layout.height}` }"
        >
          Menyiapkan kanvas...
        </div>
      </div>

      <div class="flex items-center justify-between gap-3">
        <button
          type="button"
          class="inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-semibold text-ink ring-1 ring-line transition hover:bg-white"
          @click="emit('back')"
        >
          <ArrowLeft class="size-4" aria-hidden="true" />
          Kembali ke Review
        </button>
        <button
          type="button"
          class="inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-accent-hover"
          @click="emit('next')"
        >
          Lanjut ke Download
          <ArrowRight class="size-4" aria-hidden="true" />
        </button>
      </div>
    </div>

    <aside
      class="flex w-full flex-col gap-6 lg:sticky lg:top-4 lg:max-h-[calc(100dvh-2rem)] lg:w-80 lg:self-start lg:overflow-y-auto lg:pr-1"
    >
      <div>
        <h2 class="text-sm font-semibold text-ink">Tema</h2>
        <div class="mt-3 grid grid-cols-3 gap-2">
          <button
            v-for="theme in THEME_LIST"
            :key="theme.id"
            type="button"
            class="flex flex-col items-center gap-1.5 rounded-xl p-1.5 text-xs text-ink-soft transition hover:bg-white"
            :class="themeId === theme.id ? 'ring-2 ring-accent bg-white' : ''"
            :aria-pressed="themeId === theme.id"
            @click="design.setTheme(theme.id)"
          >
            <span
              class="block h-10 w-full rounded-lg ring-1 ring-line"
              :style="{ background: themeSwatch(theme.id) }"
            />
            {{ theme.name }}
          </button>
        </div>
      </div>

      <div>
        <h2 class="text-sm font-semibold text-ink">Filter</h2>
        <p class="mt-1 text-xs text-ink-soft">Berlaku untuk semua foto.</p>
        <div class="mt-3 flex gap-2 overflow-x-auto pb-1">
          <button
            v-for="filter in FILTERS"
            :key="filter.id"
            type="button"
            class="flex shrink-0 flex-col items-center gap-1.5 text-xs text-ink-soft"
            :aria-pressed="filterId === filter.id"
            @click="design.setFilter(filter.id)"
          >
            <span
              class="block size-14 overflow-hidden rounded-lg bg-surface ring-1 ring-line"
              :class="filterId === filter.id ? 'ring-2 ring-accent' : ''"
            >
              <img
                v-if="previewUrl"
                :src="previewUrl"
                alt=""
                class="size-full object-cover"
                :style="{ filter: filter.preview }"
              />
            </span>
            {{ filter.name }}
          </button>
        </div>
      </div>

      <div>
        <h2 class="text-sm font-semibold text-ink">Latar</h2>
        <p class="mt-1 text-xs text-ink-soft">
          Menggantikan warna latar tema. Hiasan tema tetap tampil.
        </p>
        <div class="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            class="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-2 text-sm font-semibold text-ink ring-1 ring-line transition hover:bg-surface"
            @click="pickUpload('background')"
          >
            <ImagePlus class="size-4" aria-hidden="true" />
            Pasang gambar
          </button>
          <button
            v-if="background"
            type="button"
            class="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-2 text-sm font-semibold text-danger ring-1 ring-line transition hover:bg-surface"
            @click="props.design.setBackground(null)"
          >
            <ImageOff class="size-4" aria-hidden="true" />
            Hapus
          </button>
        </div>
      </div>

      <div>
        <h2 class="text-sm font-semibold text-ink">Frame berlubang</h2>
        <p class="mt-1 text-xs text-ink-soft">
          Frame untuk {{ layout.name }} harus berukuran {{ frameTargetSize(layout).width }} ×
          {{ frameTargetSize(layout).height }} px, format PNG, dengan lubang transparan.
        </p>
        <div class="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            class="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-2 text-sm font-semibold text-ink ring-1 ring-line transition hover:bg-surface"
            @click="downloadFrameTemplate(layout)"
          >
            <Download class="size-4" aria-hidden="true" />
            Download Template
          </button>
          <button
            type="button"
            class="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-2 text-sm font-semibold text-ink ring-1 ring-line transition hover:bg-surface"
            @click="pickUpload('frame')"
          >
            <Frame class="size-4" aria-hidden="true" />
            Pasang frame
          </button>
          <button
            v-if="frame"
            type="button"
            class="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-2 text-sm font-semibold text-danger ring-1 ring-line transition hover:bg-surface"
            @click="props.design.setFrame(null)"
          >
            <ImageOff class="size-4" aria-hidden="true" />
            Hapus
          </button>
        </div>
      </div>

      <div>
        <h2 class="text-sm font-semibold text-ink">Stiker</h2>
        <button
          type="button"
          class="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-2 text-sm font-semibold text-ink ring-1 ring-line transition hover:bg-surface"
          @click="pickUpload('sticker')"
        >
          <Upload class="size-4" aria-hidden="true" />
          Upload stiker sendiri
        </button>
        <div class="mt-3 grid grid-cols-4 gap-2">
          <button
            v-for="sticker in STICKERS"
            :key="sticker.id"
            type="button"
            class="flex aspect-square items-center justify-center rounded-xl bg-white p-2 ring-1 ring-line transition hover:ring-accent"
            :aria-label="`Tambah stiker ${sticker.name}`"
            @click="addSticker(sticker.id)"
          >
            <svg viewBox="0 0 100 100" class="size-full" aria-hidden="true">
              <path :d="sticker.path" :fill="sticker.fill" stroke="#1e1b2e" stroke-width="4" />
              <text
                v-if="sticker.label"
                x="50"
                y="46"
                text-anchor="middle"
                dominant-baseline="middle"
                font-size="22"
                font-weight="700"
                fill="#1e1b2e"
              >
                {{ sticker.label }}
              </text>
            </svg>
          </button>
        </div>
      </div>

      <div>
        <h2 class="text-sm font-semibold text-ink">Teks</h2>
        <button
          type="button"
          class="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-full bg-white px-4 py-2.5 text-sm font-semibold text-accent ring-1 ring-accent-line transition hover:bg-accent-soft"
          @click="addText"
        >
          Tambah Teks
        </button>

        <div v-if="selectedText" class="mt-4 flex flex-col gap-4">
          <div>
            <p class="text-xs font-semibold text-ink-soft">Font</p>
            <div class="mt-2 grid grid-cols-2 gap-2">
              <button
                v-for="font in FONTS"
                :key="font.id"
                type="button"
                class="truncate rounded-lg bg-white px-2 py-2 text-sm text-ink ring-1 ring-line"
                :class="selectedText.fontId === font.id ? 'ring-2 ring-accent' : ''"
                :style="{ fontFamily: font.family }"
                :aria-pressed="selectedText.fontId === font.id"
                @click="setFont(font.id)"
              >
                {{ font.name }}
              </button>
            </div>
          </div>

          <div>
            <p class="text-xs font-semibold text-ink-soft">Warna</p>
            <div class="mt-2 flex flex-wrap gap-2">
              <button
                v-for="color in TEXT_COLORS"
                :key="color"
                type="button"
                class="size-8 rounded-full ring-1 ring-line"
                :class="selectedText.color === color ? 'ring-2 ring-accent' : ''"
                :style="{ background: color }"
                :aria-label="`Warna ${color}`"
                :aria-pressed="selectedText.color === color"
                @click="setColor(color)"
              />
            </div>
          </div>

          <div>
            <p class="text-xs font-semibold text-ink-soft">Perataan</p>
            <div class="mt-2 flex gap-2">
              <button
                v-for="align in ALIGNS"
                :key="align.id"
                type="button"
                class="inline-flex size-10 items-center justify-center rounded-lg bg-white ring-1 ring-line"
                :class="
                  selectedText.align === align.id ? 'ring-2 ring-accent text-accent' : 'text-ink'
                "
                :aria-label="align.label"
                :aria-pressed="selectedText.align === align.id"
                @click="setAlign(align.id)"
              >
                <component :is="align.icon" class="size-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>
      <input
        ref="uploadInput"
        type="file"
        class="hidden"
        :accept="UPLOAD_ACCEPT"
        @change="onUpload"
      />
    </aside>
  </section>
</template>
