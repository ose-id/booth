import { describe, expect, it } from 'vitest'
import { countOpaqueHoles, fitFrame, frameTargetSize } from '@/lib/frameRules'
import { LAYOUTS } from '@/data/layouts'

describe('frameTargetSize', () => {
  it('mengikuti tinggi layout dengan lebar kanvas 1200 px', () => {
    expect(frameTargetSize(LAYOUTS['strip-4'])).toEqual({ width: 1200, height: 3840 })
  })
})

describe('fitFrame', () => {
  const layout = LAYOUTS['strip-4']

  it('ukuran tepat langsung dipakai', () => {
    expect(fitFrame(1200, 3840, layout)).toBe('exact')
  })

  it('rasio sama dengan ukuran beda diskalakan', () => {
    expect(fitFrame(600, 1920, layout)).toBe('scale')
    expect(fitFrame(2400, 7680, layout)).toBe('scale')
  })

  it('rasio beda ditolak', () => {
    expect(fitFrame(1200, 1200, layout)).toBe('reject')
    expect(fitFrame(1080, 1920, layout)).toBe('reject')
  })
})

describe('countOpaqueHoles', () => {
  const layout = LAYOUTS['grid-2x2']

  it('tidak ada peringatan kalau semua lubang transparan', () => {
    expect(countOpaqueHoles(layout, () => 0)).toBe(0)
  })

  it('menghitung lubang yang titik tengahnya buram', () => {
    const opaqueAt = (x: number, y: number) => (x < 600 && y < 600 ? 255 : 0)
    expect(countOpaqueHoles(layout, opaqueAt)).toBe(1)
    expect(countOpaqueHoles(layout, () => 255)).toBe(layout.slots.length)
  })
})
