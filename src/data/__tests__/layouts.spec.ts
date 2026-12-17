import { describe, expect, it } from 'vitest'
import { LAYOUTS, type LayoutId } from '../layouts'

// Angka dari docs/SPEC.md bagian 6.1 dan 6.2.
const expected: Record<
  LayoutId,
  { size: [number, number]; slot: [number, number]; origins: [number, number][]; bottomY: number }
> = {
  'strip-3': {
    size: [1200, 3000],
    slot: [1080, 810],
    origins: [
      [60, 60],
      [60, 900],
      [60, 1740],
    ],
    bottomY: 2550,
  },
  'strip-4': {
    size: [1200, 3840],
    slot: [1080, 810],
    origins: [
      [60, 60],
      [60, 900],
      [60, 1740],
      [60, 2580],
    ],
    bottomY: 3390,
  },
  'grid-2x2': {
    size: [1200, 1500],
    slot: [525, 525],
    origins: [
      [60, 60],
      [615, 60],
      [60, 615],
      [615, 615],
    ],
    bottomY: 1140,
  },
  'grid-2x3': {
    size: [1200, 1800],
    slot: [525, 420],
    origins: [
      [60, 60],
      [615, 60],
      [60, 510],
      [615, 510],
      [60, 960],
      [615, 960],
    ],
    bottomY: 1380,
  },
  polaroid: {
    size: [1200, 1500],
    slot: [1080, 1080],
    origins: [[60, 60]],
    bottomY: 1140,
  },
}

describe('layouts', () => {
  for (const [id, spec] of Object.entries(expected) as [LayoutId, (typeof expected)[LayoutId]][]) {
    it(`${id} sesuai tabel spesifikasi`, () => {
      const layout = LAYOUTS[id]
      expect([layout.width, layout.height]).toEqual(spec.size)
      expect(layout.slots.map((slot) => [slot.x, slot.y])).toEqual(spec.origins)
      for (const slot of layout.slots) {
        expect([slot.width, slot.height]).toEqual(spec.slot)
      }
      expect(layout.bottomArea.y).toBe(spec.bottomY)
      expect(layout.bottomArea.y + layout.bottomArea.height).toBe(layout.height)
    })
  }
})
