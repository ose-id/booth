/**
 * Data layout (docs/SPEC.md bagian 6). Angka di sini adalah satu-satunya acuan
 * untuk editor, template frame, dan pengecekan frame upload.
 */

export const CANVAS_WIDTH = 1200
export const MARGIN = 60
export const GAP = 30

export type LayoutId = 'strip-3' | 'strip-4' | 'grid-2x2' | 'grid-2x3' | 'polaroid'

export interface Rect {
  x: number
  y: number
  width: number
  height: number
}

export interface Layout {
  id: LayoutId
  name: string
  width: number
  height: number
  /** Kotak foto, urut kiri ke kanan lalu atas ke bawah. */
  slots: Rect[]
  /** Ruang di bawah foto, selalu diisi hiasan tema. */
  bottomArea: Rect
}

interface GridSpec {
  id: LayoutId
  name: string
  height: number
  columns: number
  rows: number
  slotWidth: number
  slotHeight: number
}

function buildLayout(spec: GridSpec): Layout {
  const slots: Rect[] = []
  for (let row = 0; row < spec.rows; row++) {
    for (let column = 0; column < spec.columns; column++) {
      slots.push({
        x: MARGIN + column * (spec.slotWidth + GAP),
        y: MARGIN + row * (spec.slotHeight + GAP),
        width: spec.slotWidth,
        height: spec.slotHeight,
      })
    }
  }
  const photosBottom = MARGIN + spec.rows * spec.slotHeight + (spec.rows - 1) * GAP
  return {
    id: spec.id,
    name: spec.name,
    width: CANVAS_WIDTH,
    height: spec.height,
    slots,
    bottomArea: {
      x: 0,
      y: photosBottom,
      width: CANVAS_WIDTH,
      height: spec.height - photosBottom,
    },
  }
}

export const LAYOUTS: Record<LayoutId, Layout> = {
  'strip-3': buildLayout({
    id: 'strip-3',
    name: 'Strip 3',
    height: 3000,
    columns: 1,
    rows: 3,
    slotWidth: 1080,
    slotHeight: 810,
  }),
  'strip-4': buildLayout({
    id: 'strip-4',
    name: 'Strip 4',
    height: 3840,
    columns: 1,
    rows: 4,
    slotWidth: 1080,
    slotHeight: 810,
  }),
  'grid-2x2': buildLayout({
    id: 'grid-2x2',
    name: 'Grid 2×2',
    height: 1500,
    columns: 2,
    rows: 2,
    slotWidth: 525,
    slotHeight: 525,
  }),
  'grid-2x3': buildLayout({
    id: 'grid-2x3',
    name: 'Grid 2×3',
    height: 1800,
    columns: 2,
    rows: 3,
    slotWidth: 525,
    slotHeight: 420,
  }),
  polaroid: buildLayout({
    id: 'polaroid',
    name: 'Polaroid',
    height: 1500,
    columns: 1,
    rows: 1,
    slotWidth: 1080,
    slotHeight: 1080,
  }),
}

export function getLayout(id: LayoutId): Layout {
  return LAYOUTS[id]
}

/** Urutan tampil di halaman Pilih Layout. */
export const LAYOUT_LIST: Layout[] = [
  LAYOUTS['strip-3'],
  LAYOUTS['strip-4'],
  LAYOUTS['grid-2x2'],
  LAYOUTS['grid-2x3'],
  LAYOUTS.polaroid,
]

export function slotRatio(layout: Layout, index: number): number {
  const slot = layout.slots[index]
  if (!slot) throw new RangeError(`Layout ${layout.id} tidak punya foto ke-${index + 1}`)
  return slot.width / slot.height
}

export function columnCount(layout: Layout): number {
  return new Set(layout.slots.map((slot) => slot.x)).size
}
