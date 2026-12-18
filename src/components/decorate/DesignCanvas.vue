<script setup lang="ts">
import Konva from 'konva'
import { nextTick, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from 'vue'
import type { DesignElement, TextAlign, TextElement } from '@/collab/design'
import { fontFamily } from '@/data/fonts'
import type { FilterId } from '@/data/filters'
import type { Layout } from '@/data/layouts'
import { THEMES, type ThemeId } from '@/data/themes'
import { elementNode, roundRectPath } from '@/lib/konva/elementNodes'
import { applyPhotoFilter } from '@/lib/konva/photoFilters'
import { themeBackground, themeOrnaments } from '@/lib/konva/themeNodes'
import { coverCanvas } from '@/lib/imageUpload'
import { logDev } from '@/lib/log'

/** Perubahan dari satu elemen. Hanya field yang berubah yang dikirim. */
export interface ElementChange {
  x?: number
  y?: number
  width?: number
  height?: number
  rotation?: number
  text?: string
}

const props = defineProps<{
  layout: Layout
  themeId: ThemeId
  filterId: FilterId
  photos: string[]
  /** Latar buatan user (data URL), atau null untuk latar tema. */
  background: string | null
  /** Frame berlubang (data URL), atau null. Menggantikan hiasan tema. */
  frame: string | null
  elements: DesignElement[]
  selectedId: string | null
  /** Elemen yang dipilih teman: dikunci di sini (tidak bisa dipilih, digeser, atau diedit) dan diberi tanda "Teman". */
  lockedId?: string | null
}>()

const emit = defineEmits<{
  select: [id: string | null]
  change: [id: string, change: ElementChange]
}>()

const root = useTemplateRef<HTMLDivElement>('root')
// Konva mengosongkan isi wadahnya saat dibuat, jadi wadahnya tidak boleh berisi
// node yang dikelola Vue. Karena itu Konva memakai elemen khusus di dalam root.
const stageHost = useTemplateRef<HTMLDivElement>('stageHost')
const textarea = useTemplateRef<HTMLTextAreaElement>('textarea')

/** Editor teks yang sedang terbuka di atas kanvas (dalam piksel layar). */
interface TextEditor {
  id: string
  left: number
  top: number
  width: number
  height: number
  fontSize: number
  fontFamily: string
  color: string
  align: TextAlign
  value: string
}
const editor = ref<TextEditor | null>(null)

// Tiga lapisan: foto (jarang berubah), elemen (sering berubah), dan UI transformer.
// Drag atau edit teks hanya menggambar ulang lapisan elemen, tidak memproses foto lagi.
let stage: Konva.Stage | null = null
let photoLayer: Konva.Layer | null = null
let elementLayer: Konva.Layer | null = null
let ui: Konva.Layer | null = null
// Transformer Konva digambar dalam piksel layar, tidak ikut skala kanvas, jadi ukuran di bawah
// tidak perlu dibagi skala.
/** Kotak di sisi dan sudut. */
const ANCHOR_PX = 3
/** Titik putar berbentuk lingkaran kecil; ikon tidak muat di ukuran ini. */
const ROTATE_ANCHOR_PX = 4
/** Area sentuh tiap titik pegangan. Lebih besar dari gambarnya supaya mudah dipegang di HP. */
const ANCHOR_HIT_PX = 20

function styleAnchor(anchor: Konva.Rect): void {
  if (anchor.name().includes('rotater')) {
    anchor.size({ width: ROTATE_ANCHOR_PX, height: ROTATE_ANCHOR_PX })
    anchor.offsetX(ROTATE_ANCHOR_PX / 2)
    anchor.offsetY(ROTATE_ANCHOR_PX / 2)
    anchor.cornerRadius(ROTATE_ANCHOR_PX / 2)
  }
  anchor.hitFunc((context, shape) => {
    const center = shape.width() / 2
    context.beginPath()
    context.rect(
      center - ANCHOR_HIT_PX / 2,
      center - ANCHOR_HIT_PX / 2,
      ANCHOR_HIT_PX,
      ANCHOR_HIT_PX,
    )
    context.closePath()
    context.fillStrokeShape(shape)
  })
}

let transformer: Konva.Transformer | null = null
let scale = 1
let resizeObserver: ResizeObserver | null = null
let photoRenderId = 0
const imageCache = new Map<string, Promise<HTMLImageElement>>()
let lastClick: { id: string; time: number } | null = null
const DOUBLE_CLICK_MS = 400

function loadImage(url: string): Promise<HTMLImageElement> {
  let pending = imageCache.get(url)
  if (!pending) {
    pending = new Promise((resolve, reject) => {
      const img = new Image()
      img.onload = () => resolve(img)
      img.onerror = () => reject(new Error('Gambar foto tidak bisa dibaca'))
      img.src = url
    })
    imageCache.set(url, pending)
  }
  return pending
}

function pruneImages(): void {
  const keep = new Set([...props.photos, props.background, props.frame])
  for (const url of imageCache.keys()) {
    if (!keep.has(url)) imageCache.delete(url)
  }
}

/** Latar atau frame boleh gagal dimuat; kanvas tetap tampil tanpa itu. */
function loadOptional(url: string | null): Promise<HTMLImageElement | null> {
  if (!url) return Promise.resolve(null)
  return loadImage(url).catch((error: unknown) => {
    logDev('Gagal memuat latar atau frame:', error)
    return null
  })
}

/** Menyesuaikan ukuran stage dengan lebar wadah. Koordinat tetap memakai ukuran layout. */
function fit(): void {
  const el = root.value
  if (!el || !stage || el.clientWidth === 0) return
  scale = el.clientWidth / props.layout.width
  stage.width(el.clientWidth)
  stage.height(props.layout.height * scale)
  stage.scale({ x: scale, y: scale })
  ui?.batchDraw()
  // Tanda "Teman" berukuran tetap di layar, jadi digambar ulang saat skala berubah.
  if (props.lockedId) redrawElements()
}

function findNode(id: string): Konva.Node | undefined {
  return elementLayer?.findOne((node: Konva.Node) => node.id() === id)
}

function attachSelection(): void {
  if (!transformer) return
  const node = props.selectedId ? findNode(props.selectedId) : undefined
  transformer.nodes(node ? [node] : [])
  ui?.batchDraw()
}

/** Lapisan foto: latar tema, foto dengan filter, dan hiasan tema. */
async function redrawPhotos(): Promise<void> {
  const id = ++photoRenderId
  let images: HTMLImageElement[]
  let background: HTMLImageElement | null
  let frame: HTMLImageElement | null
  try {
    ;[images, background, frame] = await Promise.all([
      Promise.all(props.photos.map(loadImage)),
      loadOptional(props.background),
      loadOptional(props.frame),
    ])
  } catch (error) {
    logDev('Gagal memuat foto untuk kanvas:', error)
    return
  }
  if (id !== photoRenderId || !photoLayer) return
  pruneImages()

  const layer = photoLayer
  layer.destroyChildren()
  const theme = THEMES[props.themeId]
  const layout = props.layout

  if (background) {
    // Latar buatan user mengisi seluruh kanvas dengan crop tengah.
    layer.add(
      new Konva.Image({
        image: coverCanvas(background, layout.width, layout.height),
        width: layout.width,
        height: layout.height,
        listening: false,
      }),
    )
  } else {
    layer.add(themeBackground(theme, layout))
  }

  layout.slots.forEach((slot, index) => {
    const img = images[index]
    if (!img) return
    const clip = new Konva.Group({
      listening: false,
      clipFunc: (ctx) =>
        roundRectPath(ctx, slot.x, slot.y, slot.width, slot.height, theme.photoRadius),
    })
    const factor = Math.max(slot.width / img.naturalWidth, slot.height / img.naturalHeight)
    const width = img.naturalWidth * factor
    const height = img.naturalHeight * factor
    const photo = new Konva.Image({
      image: img,
      x: slot.x + (slot.width - width) / 2,
      y: slot.y + (slot.height - height) / 2,
      width,
      height,
      listening: false,
    })
    photo.cache()
    applyPhotoFilter(photo, props.filterId)
    clip.add(photo)
    layer.add(clip)
  })

  if (frame) {
    // Frame menutupi foto lewat lubangnya. Latar tema di belakangnya tetap ada.
    layer.add(
      new Konva.Image({
        image: frame,
        width: layout.width,
        height: layout.height,
        listening: false,
      }),
    )
  } else {
    layer.add(themeOrnaments(theme, layout))
  }
  layer.batchDraw()
}

/**
 * Warna tanda teman: aksen utama palet (SPEC 11.1). Teks putih di atasnya kontrasnya sekitar 5,2:1.
 * Bedanya dari pilihan sendiri ada di garis putus-putus dan label "Teman".
 */
const FRIEND_COLOR = '#6d5bd0'

/**
 * Tanda elemen yang sedang dipilih teman (SPEC 9.1): garis putus-putus dan label "Teman".
 * Ukurannya dihitung dalam piksel layar supaya tetap terbaca walau kanvas diperkecil.
 */
function friendMark(element: DesignElement): Konva.Group {
  const px = 1 / scale
  const mark = new Konva.Group({ listening: false })
  mark.add(
    new Konva.Rect({
      width: element.width,
      height: element.height,
      stroke: FRIEND_COLOR,
      strokeWidth: 2 * px,
      dash: [6 * px, 4 * px],
    }),
  )
  const label = new Konva.Label({ y: -22 * px })
  label.add(new Konva.Tag({ fill: FRIEND_COLOR, cornerRadius: 4 * px }))
  label.add(
    new Konva.Text({
      text: 'Teman',
      fontSize: 11 * px,
      fontFamily: 'Poppins',
      fontStyle: 'bold',
      fill: '#ffffff',
      padding: 4 * px,
    }),
  )
  mark.add(label)
  return mark
}

/** Lapisan elemen: stiker dan teks, dalam urutan lapisan dari props. */
function redrawElements(): void {
  if (!elementLayer) return
  const layer = elementLayer
  layer.destroyChildren()
  for (const element of props.elements) {
    const group = elementNode(element)
    const locked = element.id === props.lockedId
    group.draggable(!locked)
    if (locked) group.add(friendMark(element))
    // Elemen yang dipilih teman tidak bisa dipilih di sini, jadi tidak bisa diubah ukuran atau dihapus.
    group.on('mousedown touchstart', () => {
      if (!locked) emit('select', element.id)
    })
    group.on('dragend', () => {
      if (group.x() === element.x && group.y() === element.y) return
      emit('change', element.id, { x: group.x(), y: group.y() })
    })
    layer.add(group)
  }
  layer.batchDraw()
  attachSelection()
}

function onTransformEnd(): void {
  const node = transformer?.nodes()[0]
  const id = node?.id()
  if (!node || !id) return
  emit('change', id, {
    x: node.x(),
    y: node.y(),
    width: Math.max(20, node.width() * node.scaleX()),
    height: Math.max(20, node.height() * node.scaleY()),
    rotation: node.rotation(),
  })
}

/** Mencari id elemen dari node yang diklik. Transformer dianggap milik elemen yang dipilih. */
function elementIdFrom(target: Konva.Node): string | null {
  let node: Konva.Node | null = target
  while (node && node !== stage) {
    if (node instanceof Konva.Transformer) return transformer?.nodes()[0]?.id() ?? null
    const id = node.id()
    if (id && props.elements.some((element) => element.id === id)) return id
    node = node.getParent()
  }
  return null
}

/**
 * Dobel klik dihitung sendiri, bukan dari event dblclick Konva. Klik pertama bisa
 * memilih elemen dan memindahkan klik kedua ke transformer, sehingga event bawaan
 * tidak terpicu. Dua klik pada elemen yang sama dalam DOUBLE_CLICK_MS membuka editor.
 */
function onElementClick(target: Konva.Node): void {
  const id = elementIdFrom(target)
  if (!id) {
    lastClick = null
    return
  }
  const now = Date.now()
  const isDouble = lastClick?.id === id && now - lastClick.time < DOUBLE_CLICK_MS
  lastClick = isDouble ? null : { id, time: now }
  if (!isDouble) return
  const element = props.elements.find((item) => item.id === id)
  if (element?.kind === 'text' && id !== props.lockedId) openEditor(element)
}

function openEditor(element: TextElement): void {
  const node = findNode(element.id)
  if (!node) return
  const rect = node.getClientRect()
  editor.value = {
    id: element.id,
    left: rect.x,
    top: rect.y,
    width: Math.max(rect.width, 120),
    height: Math.max(rect.height, 40),
    fontSize: element.fontSize * scale,
    fontFamily: fontFamily(element.fontId),
    color: element.color,
    align: element.align,
    value: element.text,
  }
  void nextTick(() => textarea.value?.focus())
}

function finishEditor(): void {
  const current = editor.value
  editor.value = null
  if (!current) return
  const element = props.elements.find((item) => item.id === current.id)
  if (element?.kind === 'text' && element.text !== current.value) {
    emit('change', current.id, { text: current.value })
  }
}

/**
 * Hasil gabungan dalam ukuran penuh layout (SPEC bagian 10). Transformer tidak ikut.
 * Kanvas di layar diperkecil, jadi pixelRatio dibalik skalanya untuk kembali ke 1200 px lebar.
 */
async function exportBlob(quality = 0.92): Promise<Blob> {
  if (!stage || !ui) throw new Error('Kanvas belum siap')
  const wasVisible = ui.visible()
  ui.visible(false)
  transformer?.nodes([])
  try {
    await nextTick()
    const canvas = stage.toCanvas({
      x: 0,
      y: 0,
      width: stage.width(),
      height: stage.height(),
      pixelRatio: 1 / scale,
    })
    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error('Ekspor gambar gagal'))),
        'image/jpeg',
        quality,
      )
    })
  } finally {
    ui.visible(wasVisible)
    attachSelection()
  }
}

defineExpose({ exportBlob })

onMounted(() => {
  if (!root.value || !stageHost.value) return
  stage = new Konva.Stage({ container: stageHost.value, width: 1, height: 1 })
  photoLayer = new Konva.Layer()
  elementLayer = new Konva.Layer()
  ui = new Konva.Layer()
  transformer = new Konva.Transformer({
    rotateEnabled: true,
    anchorStyleFunc: styleAnchor,
    keepRatio: false,
    borderStroke: '#6d5bd0',
    borderStrokeWidth: 1.5,
    anchorStroke: '#6d5bd0',
    anchorStrokeWidth: 1.5,
    anchorFill: '#ffffff',
    anchorSize: ANCHOR_PX,
    anchorCornerRadius: 1,
    rotateAnchorOffset: 28,
    boundBoxFunc: (oldBox, newBox) => (newBox.width < 20 || newBox.height < 20 ? oldBox : newBox),
  })
  transformer.on('transformend', onTransformEnd)
  ui.add(transformer)
  stage.add(photoLayer)
  stage.add(elementLayer)
  stage.add(ui)
  stage.on('mousedown touchstart', (event) => {
    if (event.target === stage) emit('select', null)
  })
  stage.on('click tap', (event) => {
    if (event.target !== stage) onElementClick(event.target)
  })
  resizeObserver = new ResizeObserver(() => fit())
  resizeObserver.observe(root.value)
  fit()
  void redrawPhotos()
  redrawElements()
})

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  stage?.destroy()
  imageCache.clear()
  stage = null
})

watch(
  [
    () => props.layout,
    () => props.themeId,
    () => props.filterId,
    () => props.photos,
    () => props.background,
    () => props.frame,
  ],
  () => void redrawPhotos(),
)

watch([() => props.elements, () => props.lockedId], () => redrawElements())

// Teman memilih elemen yang sedang kita pilih (hampir bersamaan): pilihan kita dilepas.
// Teks yang sedang diketik tetap disimpan.
watch(
  () => props.lockedId,
  (id) => {
    if (!id || id !== props.selectedId) return
    if (editor.value?.id === id) finishEditor()
    emit('select', null)
  },
)

watch(
  () => props.selectedId,
  () => attachSelection(),
)
</script>

<template>
  <div
    ref="root"
    class="relative w-full overflow-hidden rounded-2xl bg-white shadow-sm"
    :style="{ aspectRatio: `${layout.width} / ${layout.height}` }"
  >
    <div ref="stageHost" class="absolute inset-0" />
    <textarea
      v-if="editor"
      ref="textarea"
      v-model="editor.value"
      aria-label="Isi teks"
      class="absolute z-10 resize-none overflow-hidden rounded-md border border-accent bg-white/90 p-1 leading-tight outline-none"
      :style="{
        left: `${editor.left}px`,
        top: `${editor.top}px`,
        width: `${editor.width}px`,
        minHeight: `${editor.height}px`,
        fontFamily: editor.fontFamily,
        fontSize: `${editor.fontSize}px`,
        color: editor.color,
        textAlign: editor.align,
      }"
      @blur="finishEditor"
      @keydown.esc.prevent.stop="finishEditor"
    />
  </div>
</template>
