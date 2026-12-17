import { type Layout } from '@/data/layouts'
import { frameTargetSize } from '@/lib/frameRules'

const GUIDE = '#6d5bd0'

/**
 * Template frame (SPEC bagian 9.7c): ukuran sesuai layout, lubang foto transparan
 * dan ditandai garis putus-putus, serta area bawah diberi keterangan.
 */
export function buildFrameTemplate(layout: Layout): HTMLCanvasElement {
  const { width, height } = frameTargetSize(layout)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Kanvas tidak tersedia')

  const area = layout.bottomArea
  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)'
  ctx.fillRect(area.x, area.y, area.width, area.height)

  ctx.setLineDash([24, 16])
  ctx.lineWidth = 6
  ctx.strokeStyle = GUIDE
  for (const slot of layout.slots) {
    ctx.clearRect(slot.x, slot.y, slot.width, slot.height)
    ctx.strokeRect(slot.x + 3, slot.y + 3, slot.width - 6, slot.height - 6)
  }

  ctx.setLineDash([])
  ctx.fillStyle = GUIDE
  ctx.font = '600 56px sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('Area bawah: hiasan kamu di sini', width / 2, area.y + area.height / 2)
  return canvas
}

/** Mengunduh template sebagai PNG. Dipanggil dari klik tombol Download Template. */
export function downloadFrameTemplate(layout: Layout): void {
  buildFrameTemplate(layout).toBlob((blob) => {
    if (!blob) return
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `template-frame-${layout.id}.png`
    link.click()
    URL.revokeObjectURL(url)
  }, 'image/png')
}
