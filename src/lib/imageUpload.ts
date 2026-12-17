import { AppError } from '@/lib/errors'

/** Format dan ukuran upload (SPEC bagian 9.7). Semua diproses di browser. */
export const UPLOAD_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const
export const UPLOAD_ACCEPT = UPLOAD_TYPES.join(',')
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024

export function validateUpload(file: File): void {
  if (!(UPLOAD_TYPES as readonly string[]).includes(file.type)) {
    throw new AppError('file-type', { params: { name: file.name } })
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new AppError('file-too-large', { params: { name: file.name } })
  }
}

export function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve(img)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new AppError('file-type', { original: new Error('Gambar tidak bisa dibaca') }))
    }
    img.src = url
  })
}

/** Ukuran setelah diperkecil, dengan sisi terpanjang dibatasi maxSide. Tidak pernah diperbesar. */
export function fitWithin(
  width: number,
  height: number,
  maxSide: number,
): { width: number; height: number } {
  const factor = Math.min(1, maxSide / Math.max(width, height))
  return { width: Math.round(width * factor), height: Math.round(height * factor) }
}

/** Menggambar gambar ke kanvas baru dengan ukuran tertentu (ditarik sesuai ukuran). */
export function drawToCanvas(
  source: CanvasImageSource,
  width: number,
  height: number,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Kanvas tidak tersedia')
  ctx.drawImage(source, 0, 0, width, height)
  return canvas
}

/**
 * Gambar untuk latar: mengisi kanvas dengan crop tengah (cover).
 * Hasilnya JPEG supaya ukuran data tetap kecil saat disimpan di dokumen.
 */
export function coverCanvas(
  img: HTMLImageElement,
  width: number,
  height: number,
): HTMLCanvasElement {
  const factor = Math.max(width / img.naturalWidth, height / img.naturalHeight)
  const drawWidth = img.naturalWidth * factor
  const drawHeight = img.naturalHeight * factor
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Kanvas tidak tersedia')
  ctx.drawImage(img, (width - drawWidth) / 2, (height - drawHeight) / 2, drawWidth, drawHeight)
  return canvas
}
