import { describe, expect, it } from 'vitest'
import { columnCount, LAYOUT_LIST, LAYOUTS, slotRatio } from '../layouts'

describe('helper layout', () => {
  it('LAYOUT_LIST berisi semua layout sekali', () => {
    expect(LAYOUT_LIST.map((layout) => layout.id).sort()).toEqual(Object.keys(LAYOUTS).sort())
  })

  it('jumlah kolom sesuai tabel 6.2', () => {
    expect(columnCount(LAYOUTS['strip-3'])).toBe(1)
    expect(columnCount(LAYOUTS['strip-4'])).toBe(1)
    expect(columnCount(LAYOUTS['grid-2x2'])).toBe(2)
    expect(columnCount(LAYOUTS['grid-2x3'])).toBe(2)
    expect(columnCount(LAYOUTS.polaroid)).toBe(1)
  })

  it('rasio foto sesuai tabel 6.1', () => {
    expect(slotRatio(LAYOUTS['strip-3'], 0)).toBeCloseTo(4 / 3, 5)
    expect(slotRatio(LAYOUTS['grid-2x2'], 0)).toBe(1)
    expect(slotRatio(LAYOUTS['grid-2x3'], 0)).toBeCloseTo(5 / 4, 5)
    expect(slotRatio(LAYOUTS.polaroid, 0)).toBe(1)
  })

  it('indeks foto di luar layout melempar error', () => {
    expect(() => slotRatio(LAYOUTS.polaroid, 1)).toThrow(RangeError)
  })
})
