/**
 * Filter untuk semua foto sekaligus (SPEC bagian 9.4).
 * `preview` adalah padanan CSS untuk pratinjau kecil. Hasil akhirnya dihitung Konva di kanvas.
 */

export const FILTER_IDS = ['normal', 'bw', 'sepia', 'vintage', 'warm', 'cool', 'cerah'] as const

export type FilterId = (typeof FILTER_IDS)[number]

export interface FilterDef {
  id: FilterId
  name: string
  preview: string
}

export const FILTERS: FilterDef[] = [
  { id: 'normal', name: 'Normal', preview: 'none' },
  { id: 'bw', name: 'Hitam Putih', preview: 'grayscale(1)' },
  { id: 'sepia', name: 'Sepia', preview: 'sepia(0.9)' },
  { id: 'vintage', name: 'Vintage', preview: 'sepia(0.45) contrast(1.08) brightness(0.96)' },
  { id: 'warm', name: 'Warm', preview: 'sepia(0.25) saturate(1.35)' },
  { id: 'cool', name: 'Cool', preview: 'hue-rotate(-14deg) saturate(0.95)' },
  { id: 'cerah', name: 'Cerah', preview: 'brightness(1.1) contrast(1.06)' },
]
