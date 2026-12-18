import { onScopeDispose, shallowRef } from 'vue'
import * as Y from 'yjs'
import {
  addElement,
  clearDesign,
  createDesignDoc,
  duplicateElement,
  LOCAL_ORIGIN,
  patchElement,
  readBackground,
  readFilter,
  readFrame,
  readTheme,
  removeElement,
  setBackground,
  setFilter,
  setFrame,
  setTheme,
  sortedElements,
  type DesignElement,
  type ElementPatch,
  type NewElement,
} from '@/collab/design'
import type { FilterId } from '@/data/filters'
import type { ThemeId } from '@/data/themes'

/**
 * Keadaan desain untuk Vue. Data utamanya ada di dokumen Yjs; ref ini hanya salinan
 * yang diperbarui setiap kali dokumen berubah.
 */
export function useDesign() {
  const design = createDesignDoc()
  const { doc, meta, elements } = design

  // Undo hanya mencatat perubahan dari origin lokal, jadi perubahan teman nanti tidak ikut dibatalkan.
  // captureTimeout 0: setiap aksi (ganti font, geser, ketik teks) jadi satu langkah undo sendiri,
  // tidak digabung dengan aksi yang terjadi dalam 500 ms.
  const undoManager = new Y.UndoManager([meta, elements], {
    trackedOrigins: new Set([LOCAL_ORIGIN]),
    captureTimeout: 0,
  })

  const themeId = shallowRef<ThemeId>(readTheme(meta))
  const filterId = shallowRef<FilterId>(readFilter(meta))
  const background = shallowRef<string | null>(readBackground(meta))
  const frame = shallowRef<string | null>(readFrame(meta))
  const elementList = shallowRef<DesignElement[]>(sortedElements(elements))
  const canUndo = shallowRef(false)
  const canRedo = shallowRef(false)

  function refresh(): void {
    themeId.value = readTheme(meta)
    filterId.value = readFilter(meta)
    background.value = readBackground(meta)
    frame.value = readFrame(meta)
    elementList.value = sortedElements(elements)
  }

  function refreshStacks(): void {
    canUndo.value = undoManager.undoStack.length > 0
    canRedo.value = undoManager.redoStack.length > 0
  }

  meta.observe(refresh)
  elements.observe(refresh)
  undoManager.on('stack-item-added', refreshStacks)
  undoManager.on('stack-item-popped', refreshStacks)

  function undo(): void {
    undoManager.undo()
  }

  /** Mulai dari awal. Riwayat undo ikut dihapus karena desain lama sudah tidak ada. */
  function reset(): void {
    clearDesign(design)
    clearHistory()
  }

  /** Teman menekan Mulai Lagi: desain sudah dihapus lewat dokumen, riwayat undo di sini ikut dihapus. */
  function clearHistory(): void {
    undoManager.clear()
    refreshStacks()
  }

  function redo(): void {
    undoManager.redo()
  }

  onScopeDispose(() => {
    meta.unobserve(refresh)
    elements.unobserve(refresh)
    undoManager.destroy()
    doc.destroy()
  })

  return {
    themeId,
    filterId,
    background,
    frame,
    elements: elementList,
    canUndo,
    canRedo,
    design,
    setTheme: (id: ThemeId) => setTheme(design, id),
    setFilter: (id: FilterId) => setFilter(design, id),
    setBackground: (dataUrl: string | null) => setBackground(design, dataUrl),
    setFrame: (dataUrl: string | null) => setFrame(design, dataUrl),
    addElement: (input: NewElement) => addElement(design, input),
    patchElement: (id: string, patch: ElementPatch) => patchElement(design, id, patch),
    duplicateElement: (id: string) => duplicateElement(design, id),
    removeElement: (id: string) => removeElement(design, id),
    undo,
    redo,
    reset,
    clearHistory,
  }
}

export type Design = ReturnType<typeof useDesign>
