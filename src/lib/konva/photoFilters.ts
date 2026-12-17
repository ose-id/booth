import Konva from 'konva'
import type { FilterId } from '@/data/filters'

/**
 * Menerapkan filter ke satu foto. Node harus sudah di-cache, karena Konva
 * hanya memproses filter pada hasil cache. Nilai di sini dipilih supaya dekat
 * dengan pratinjau CSS di data/filters.ts.
 */
export function applyPhotoFilter(node: Konva.Image, id: FilterId): void {
  switch (id) {
    case 'normal':
      node.filters([])
      return
    case 'bw':
      node.filters([Konva.Filters.Grayscale])
      return
    case 'sepia':
      node.filters([Konva.Filters.Sepia])
      return
    case 'vintage':
      node.filters([Konva.Filters.Sepia, Konva.Filters.Contrast, Konva.Filters.Brighten])
      node.contrast(8)
      node.brightness(-0.04)
      return
    case 'warm':
      node.filters([Konva.Filters.HSL, Konva.Filters.Brighten])
      node.hue(8)
      node.saturation(0.15)
      node.brightness(0.02)
      return
    case 'cool':
      node.filters([Konva.Filters.HSL])
      node.hue(-12)
      return
    case 'cerah':
      node.filters([Konva.Filters.Brighten, Konva.Filters.Contrast])
      node.brightness(0.08)
      node.contrast(12)
      return
  }
}
