import { CANVAS_WIDTH, type Layout } from '@/data/layouts'

/** Ukuran frame yang benar untuk sebuah layout (SPEC bagian 9.7c). */
export function frameTargetSize(layout: Layout): { width: number; height: number } {
  return { width: CANVAS_WIDTH, height: layout.height }
}

/**
 * exact: ukuran tepat. scale: rasio sama, ukuran beda, diskalakan otomatis.
 * reject: rasio beda, ditolak. Toleransi 0,5% untuk pembulatan.
 */
export type FrameFit = 'exact' | 'scale' | 'reject'

export function fitFrame(width: number, height: number, layout: Layout): FrameFit {
  const target = frameTargetSize(layout)
  if (width === target.width && height === target.height) return 'exact'
  const ratio = width / height
  const targetRatio = target.width / target.height
  return Math.abs(ratio - targetRatio) / targetRatio <= 0.005 ? 'scale' : 'reject'
}

/**
 * Menghitung lubang yang tidak transparan, dicek di titik tengah tiap foto.
 * alphaAt menerima koordinat dalam ukuran target dan mengembalikan alpha 0 sampai 255.
 */
export function countOpaqueHoles(
  layout: Layout,
  alphaAt: (x: number, y: number) => number,
): number {
  return layout.slots.filter((slot) => {
    const x = Math.round(slot.x + slot.width / 2)
    const y = Math.round(slot.y + slot.height / 2)
    return alphaAt(x, y) > 127
  }).length
}
