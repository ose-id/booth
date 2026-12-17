import { describe, expect, it } from 'vitest'
import { LAYOUT_LIST, slotRatio } from '@/data/layouts'
import { centerCrop, cropGuide } from '../crop'

describe('centerCrop', () => {
  it('memotong kiri dan kanan kalau sumber lebih lebar dari rasio', () => {
    // 1920×1080 ke rasio 4:3 → lebar 1440, dipotong 240 di tiap sisi.
    expect(centerCrop({ width: 1920, height: 1080 }, 4 / 3)).toEqual({
      x: 240,
      y: 0,
      width: 1440,
      height: 1080,
    })
  })

  it('memotong atas dan bawah kalau sumber lebih tinggi dari rasio', () => {
    expect(centerCrop({ width: 1080, height: 1920 }, 1)).toEqual({
      x: 0,
      y: 420,
      width: 1080,
      height: 1080,
    })
  })

  it('tidak memotong kalau rasionya sama', () => {
    expect(centerCrop({ width: 1200, height: 900 }, 4 / 3)).toEqual({
      x: 0,
      y: 0,
      width: 1200,
      height: 900,
    })
  })

  it('menolak ukuran atau rasio yang tidak valid', () => {
    expect(() => centerCrop({ width: 0, height: 10 }, 1)).toThrow(RangeError)
    expect(() => centerCrop({ width: 10, height: 10 }, 0)).toThrow(RangeError)
  })

  it.each(LAYOUT_LIST.flatMap((layout) => layout.slots.map((_, index) => [layout.id, index])))(
    'hasil potongan untuk %s foto ke-%i tetap di dalam frame kamera 16:9',
    (layoutId, index) => {
      const layout = LAYOUT_LIST.find((item) => item.id === layoutId)!
      const box = centerCrop({ width: 1920, height: 1080 }, slotRatio(layout, index as number))
      expect(box.x).toBeGreaterThanOrEqual(0)
      expect(box.y).toBeGreaterThanOrEqual(0)
      expect(box.x + box.width).toBeLessThanOrEqual(1920)
      expect(box.y + box.height).toBeLessThanOrEqual(1080)
      expect(box.width / box.height).toBeCloseTo(slotRatio(layout, index as number), 1)
    },
  )
})

describe('cropGuide', () => {
  it('kamera 16:9 dengan kotak 4:3 menampilkan 75% lebar penuh tinggi', () => {
    const guide = cropGuide(16 / 9, 4 / 3)
    expect(guide.width).toBeCloseTo(75, 5)
    expect(guide.height).toBe(100)
  })

  it('kotak yang sama dengan frame kamera tampil penuh', () => {
    expect(cropGuide(4 / 3, 4 / 3)).toEqual({ width: 100, height: 100 })
  })

  it('kotak persegi di frame 16:9 lebih sempit dari frame', () => {
    const guide = cropGuide(16 / 9, 1)
    expect(guide.width).toBeCloseTo(56.25, 5)
    expect(guide.height).toBe(100)
  })

  it('sisi panduan sama dengan sisi potongan sebenarnya', () => {
    const aspect = 16 / 9
    const ratio = 1
    const box = centerCrop({ width: 1600, height: 900 }, ratio)
    const guide = cropGuide(aspect, ratio)
    expect(guide.width / 100).toBeCloseTo(box.width / 1600, 5)
  })
})
