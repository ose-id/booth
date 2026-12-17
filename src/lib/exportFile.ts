/** Nama file hasil: booth-YYYYMMDD-HHmmss.jpg, memakai jam lokal (SPEC bagian 10). */
export function resultFileName(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0')
  const day = `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}`
  const time = `${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`
  return `booth-${day}-${time}.jpg`
}

/**
 * Di HP yang mendukung share sheet, hasil dibuka lewat share sheet supaya bisa
 * langsung "Simpan ke Foto". Di laptop, file langsung diunduh.
 */
export async function deliverJpeg(blob: Blob, name: string): Promise<void> {
  const file = new File([blob], name, { type: 'image/jpeg' })
  const touch = window.matchMedia('(pointer: coarse)').matches
  if (touch && navigator.canShare?.({ files: [file] })) {
    await navigator.share({ files: [file], title: 'Booth' })
    return
  }
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** Share sheet yang ditutup user dianggap bukan error. */
export function isCancelled(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError'
}
