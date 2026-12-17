import { effectScope } from 'vue'
import { describe, expect, it } from 'vitest'
import * as Y from 'yjs'
import {
  addElement,
  createDesignDoc,
  DEFAULT_THEME,
  duplicateElement,
  readBackground,
  readFrame,
  setBackground,
  setFrame,
  LOCAL_ORIGIN,
  patchElement,
  readFilter,
  readTheme,
  removeElement,
  setFilter,
  setTheme,
  sortedElements,
} from '@/collab/design'
import { useDesign } from '@/composables/useDesign'
import { THEMES } from '@/data/themes'

const sticker = {
  kind: 'sticker' as const,
  stickerId: 'heart' as const,
  x: 10,
  y: 20,
  width: 200,
  height: 200,
}

describe('dokumen desain', () => {
  it('memakai tema dan filter bawaan saat belum diubah', () => {
    const design = createDesignDoc()
    expect(readTheme(design.meta)).toBe(DEFAULT_THEME)
    expect(readFilter(design.meta)).toBe('normal')
  })

  it('menyimpan tema dan filter yang dipilih', () => {
    const design = createDesignDoc()
    setTheme(design, 'sakura')
    setFilter(design, 'vintage')
    expect(readTheme(design.meta)).toBe('sakura')
    expect(readFilter(design.meta)).toBe('vintage')
  })

  it('teks selalu di atas stiker walau stiker ditambahkan belakangan', () => {
    const design = createDesignDoc()
    const textId = addElement(design, {
      kind: 'text',
      text: 'a',
      fontId: 'poppins',
      fontSize: 72,
      color: '#000000',
      align: 'center',
      x: 0,
      y: 0,
      width: 100,
      height: 100,
    })
    const stickerId = addElement(design, sticker)
    const order = sortedElements(design.elements).map((item) => item.id)
    expect(order).toEqual([stickerId, textId])
  })

  it('menduplikasi elemen dengan id baru dan posisi sedikit bergeser', () => {
    const design = createDesignDoc()
    const id = addElement(design, sticker)
    const copyId = duplicateElement(design, id)
    expect(copyId).not.toBeNull()
    expect(copyId).not.toBe(id)
    expect(design.elements.get(copyId!)).toMatchObject({ kind: 'sticker', x: 50, y: 60 })
    expect(duplicateElement(design, 'tidak-ada')).toBeNull()
  })

  it('menyimpan latar dan frame, lalu bisa dihapus', () => {
    const design = createDesignDoc()
    setBackground(design, 'data:image/jpeg;base64,AAA')
    setFrame(design, 'data:image/png;base64,BBB')
    expect(readBackground(design.meta)).toBe('data:image/jpeg;base64,AAA')
    expect(readFrame(design.meta)).toBe('data:image/png;base64,BBB')
    setBackground(design, null)
    setFrame(design, null)
    expect(readBackground(design.meta)).toBeNull()
    expect(readFrame(design.meta)).toBeNull()
  })

  it('stiker buatan user menyimpan src tanpa field stickerId kosong', () => {
    const design = createDesignDoc()
    const id = addElement(design, {
      kind: 'sticker',
      src: 'data:image/png;base64,CCC',
      x: 0,
      y: 0,
      width: 50,
      height: 50,
    })
    const stored = design.elements.get(id)
    expect(stored).toMatchObject({ kind: 'sticker', src: 'data:image/png;base64,CCC' })
    expect(stored && 'stickerId' in stored).toBe(false)
  })

  it('mengganti warna teks bawaan saat tema berganti, tapi tidak warna pilihan sendiri', () => {
    const design = createDesignDoc()
    const oldDefault = THEMES['klasik-putih'].textColor
    const defaultText = addElement(design, {
      kind: 'text',
      text: 'a',
      fontId: 'poppins',
      fontSize: 72,
      color: oldDefault,
      align: 'center',
      x: 0,
      y: 0,
      width: 100,
      height: 100,
    })
    const customText = addElement(design, {
      kind: 'text',
      text: 'b',
      fontId: 'poppins',
      fontSize: 72,
      color: '#ff0000',
      align: 'center',
      x: 0,
      y: 0,
      width: 100,
      height: 100,
    })
    setTheme(design, 'hitam-elegan')
    expect(design.elements.get(defaultText)).toMatchObject({
      color: THEMES['hitam-elegan'].textColor,
    })
    expect(design.elements.get(customText)).toMatchObject({ color: '#ff0000' })
  })

  it('menambah elemen dengan z yang terus naik', () => {
    const design = createDesignDoc()
    const first = addElement(design, sticker)
    const second = addElement(design, sticker)
    const list = sortedElements(design.elements)
    expect(list.map((item) => item.id)).toEqual([first, second])
    expect(list[1]!.z).toBeGreaterThan(list[0]!.z)
  })

  it('mengubah posisi tanpa mengubah jenis elemen', () => {
    const design = createDesignDoc()
    const id = addElement(design, sticker)
    patchElement(design, id, { x: 99, rotation: 15 })
    const element = design.elements.get(id)
    expect(element?.kind).toBe('sticker')
    expect(element?.x).toBe(99)
    expect(element?.rotation).toBe(15)
  })

  it('menghapus elemen', () => {
    const design = createDesignDoc()
    const id = addElement(design, sticker)
    removeElement(design, id)
    expect(design.elements.has(id)).toBe(false)
  })

  it('undo hanya membatalkan perubahan dari origin lokal', () => {
    const design = createDesignDoc()
    const manager = new Y.UndoManager([design.meta, design.elements], {
      trackedOrigins: new Set([LOCAL_ORIGIN]),
    })
    const localId = addElement(design, sticker)
    // Perubahan dari teman (origin lain) tidak boleh ikut dibatalkan.
    const remoteId = 'el-remote'
    design.doc.transact(() => {
      design.elements.set(remoteId, { ...sticker, id: remoteId, z: 99, rotation: 0 })
    }, 'remote')

    manager.undo()
    expect(design.elements.has(localId)).toBe(false)
    expect(design.elements.has(remoteId)).toBe(true)
  })
})

describe('useDesign', () => {
  it('mencatat bisa undo dan redo setelah ada perubahan', () => {
    const scope = effectScope()
    scope.run(() => {
      const design = useDesign()
      expect(design.canUndo.value).toBe(false)

      design.setTheme('pastel-bintang')
      expect(design.themeId.value).toBe('pastel-bintang')
      expect(design.canUndo.value).toBe(true)

      design.undo()
      expect(design.themeId.value).toBe(DEFAULT_THEME)
      expect(design.canRedo.value).toBe(true)

      design.redo()
      expect(design.themeId.value).toBe('pastel-bintang')
    })
    scope.stop()
  })

  it('setiap aksi lokal menjadi satu langkah undo, walau terjadi berdekatan', () => {
    const scope = effectScope()
    scope.run(() => {
      const design = useDesign()
      design.setTheme('sakura')
      design.setFilter('sepia')
      design.undo()
      expect(design.filterId.value).toBe('normal')
      expect(design.themeId.value).toBe('sakura')
    })
    scope.stop()
  })

  it('memperbarui daftar elemen saat ada perubahan', () => {
    const scope = effectScope()
    scope.run(() => {
      const design = useDesign()
      const id = design.addElement({ ...sticker })
      expect(design.elements.value.map((item) => item.id)).toEqual([id])
      design.removeElement(id)
      expect(design.elements.value).toEqual([])
    })
    scope.stop()
  })
})
