import * as Y from 'yjs'
import type { FilterId } from '@/data/filters'
import type { FontId } from '@/data/fonts'
import type { StickerId } from '@/data/stickers'
import { THEMES, type ThemeId } from '@/data/themes'

/**
 * Dokumen desain ruangan (SPEC bagian 9 dan 16.1). Semua perubahan desain lewat sini,
 * jadi mode sendiri dan berdua memakai kode yang sama. Gambar tidak disimpan di Yjs.
 */

/** Origin untuk perubahan dari pengguna ini. Undo hanya membatalkan origin ini. */
export const LOCAL_ORIGIN = 'local'

export const DEFAULT_THEME: ThemeId = 'klasik-putih'

interface ElementBase {
  id: string
  /** Urutan tumpuk: angka lebih besar berada di atas. */
  z: number
  x: number
  y: number
  width: number
  height: number
  rotation: number
}

/** Stiker bawaan (stickerId) atau gambar sendiri (src, data URL PNG/JPG/WebP). Tepat salah satu. */
export interface StickerElement extends ElementBase {
  kind: 'sticker'
  stickerId?: StickerId
  src?: string
}

export type TextAlign = 'left' | 'center' | 'right'

export interface TextElement extends ElementBase {
  kind: 'text'
  text: string
  fontId: FontId
  fontSize: number
  color: string
  align: TextAlign
}

export type DesignElement = StickerElement | TextElement

/** Perubahan parsial untuk elemen. Jenis dan id tidak bisa diubah. */
export type ElementPatch = Partial<Omit<TextElement, 'id' | 'z' | 'kind'>>

export type NewElement =
  | {
      kind: 'sticker'
      stickerId?: StickerId
      src?: string
      x: number
      y: number
      width: number
      height: number
    }
  | {
      kind: 'text'
      text: string
      fontId: FontId
      fontSize: number
      color: string
      align: TextAlign
      x: number
      y: number
      width: number
      height: number
    }

export interface DesignDoc {
  doc: Y.Doc
  /** Pengaturan global: tema, filter, dan nomor urut z berikutnya. */
  meta: Y.Map<unknown>
  /** Elemen tempel (stiker dan teks), dengan id sebagai kunci. */
  elements: Y.Map<DesignElement>
}

export function createDesignDoc(doc: Y.Doc = new Y.Doc()): DesignDoc {
  return {
    doc,
    meta: doc.getMap<unknown>('meta'),
    elements: doc.getMap<DesignElement>('elements'),
  }
}

export function readTheme(meta: Y.Map<unknown>): ThemeId {
  const value = meta.get('theme')
  return typeof value === 'string' ? (value as ThemeId) : DEFAULT_THEME
}

export function readFilter(meta: Y.Map<unknown>): FilterId {
  const value = meta.get('filter')
  return typeof value === 'string' ? (value as FilterId) : 'normal'
}

/** Urutan lapisan (SPEC bagian 9.2): stiker di bawah teks. Di dalam jenis yang sama, z menentukan. */
const KIND_LAYER: Record<DesignElement['kind'], number> = { sticker: 0, text: 1 }

export function sortedElements(elements: Y.Map<DesignElement>): DesignElement[] {
  return [...elements.values()].sort((a, b) => KIND_LAYER[a.kind] - KIND_LAYER[b.kind] || a.z - b.z)
}

/** Menyalin elemen dengan id baru, digeser sedikit supaya terlihat. Mengembalikan id baru. */
export function duplicateElement(design: DesignDoc, id: string): string | null {
  const source = design.elements.get(id)
  if (!source) return null
  const copyId = newElementId()
  design.doc.transact(() => {
    const copy = {
      ...source,
      id: copyId,
      z: takeNextZ(design.meta),
      x: source.x + 40,
      y: source.y + 40,
    }
    design.elements.set(copyId, copy)
  }, LOCAL_ORIGIN)
  return copyId
}

export function newElementId(): string {
  return `el-${crypto.randomUUID()}`
}

/** Mengambil nomor z berikutnya dan menaikkannya. Harus dipanggil di dalam transaksi. */
function takeNextZ(meta: Y.Map<unknown>): number {
  const current = typeof meta.get('nextZ') === 'number' ? (meta.get('nextZ') as number) : 1
  meta.set('nextZ', current + 1)
  return current
}

export function addElement(design: DesignDoc, input: NewElement): string {
  const id = newElementId()
  design.doc.transact(() => {
    const base = {
      id,
      z: takeNextZ(design.meta),
      x: input.x,
      y: input.y,
      width: input.width,
      height: input.height,
      rotation: 0,
    }
    const element: DesignElement =
      input.kind === 'sticker'
        ? {
            ...base,
            kind: 'sticker',
            // Field yang kosong tidak ditulis, supaya dokumen Yjs tidak menyimpan undefined.
            ...(input.stickerId ? { stickerId: input.stickerId } : {}),
            ...(input.src ? { src: input.src } : {}),
          }
        : {
            ...base,
            kind: 'text',
            text: input.text,
            fontId: input.fontId,
            fontSize: input.fontSize,
            color: input.color,
            align: input.align,
          }
    design.elements.set(id, element)
  }, LOCAL_ORIGIN)
  return id
}

/** Menggabungkan perubahan ke elemen. Id dan jenis elemen tidak bisa diubah. */
export function patchElement(design: DesignDoc, id: string, patch: ElementPatch): void {
  const current = design.elements.get(id)
  if (!current) return
  const next = { ...current, ...patch } as DesignElement
  design.doc.transact(() => design.elements.set(id, next), LOCAL_ORIGIN)
}

export function removeElement(design: DesignDoc, id: string): void {
  design.doc.transact(() => design.elements.delete(id), LOCAL_ORIGIN)
}

/**
 * Mengganti tema. Teks yang masih memakai warna bawaan tema lama ikut berganti ke warna
 * bawaan tema baru. Teks dengan warna pilihan sendiri tidak diubah. Semuanya satu transaksi.
 */
export function setTheme(design: DesignDoc, theme: ThemeId): void {
  const previous = readTheme(design.meta)
  if (previous === theme) return
  const oldText = THEMES[previous].textColor
  const newText = THEMES[theme].textColor
  design.doc.transact(() => {
    design.meta.set('theme', theme)
    for (const [id, element] of design.elements.entries()) {
      if (element.kind === 'text' && element.color === oldText) {
        design.elements.set(id, { ...element, color: newText })
      }
    }
  }, LOCAL_ORIGIN)
}

/** Gambar latar penuh (data URL), atau null untuk kembali ke latar tema. */
export function setBackground(design: DesignDoc, dataUrl: string | null): void {
  design.doc.transact(() => design.meta.set('background', dataUrl), LOCAL_ORIGIN)
}

/** Frame berlubang (data URL PNG seukuran layout), atau null. */
export function setFrame(design: DesignDoc, dataUrl: string | null): void {
  design.doc.transact(() => design.meta.set('frame', dataUrl), LOCAL_ORIGIN)
}

/** Mengosongkan desain: semua elemen dan pengaturan kembali ke awal. Satu transaksi. */
export function clearDesign(design: DesignDoc): void {
  design.doc.transact(() => {
    for (const id of Array.from(design.elements.keys())) design.elements.delete(id)
    for (const key of ['theme', 'filter', 'background', 'frame', 'nextZ']) design.meta.delete(key)
  }, LOCAL_ORIGIN)
}

export function readBackground(meta: Y.Map<unknown>): string | null {
  const value = meta.get('background')
  return typeof value === 'string' ? value : null
}

export function readFrame(meta: Y.Map<unknown>): string | null {
  const value = meta.get('frame')
  return typeof value === 'string' ? value : null
}

export function setFilter(design: DesignDoc, filter: FilterId): void {
  design.doc.transact(() => design.meta.set('filter', filter), LOCAL_ORIGIN)
}
