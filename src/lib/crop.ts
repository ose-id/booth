export interface Size {
  width: number
  height: number
}

export interface Box extends Size {
  x: number
  y: number
}

/**
 * Potongan tengah dengan rasio tertentu (SPEC bagian 6.3).
 * Dipakai saat mengambil foto, supaya hasilnya pas dengan kotak foto di layout.
 */
export function centerCrop(source: Size, ratio: number): Box {
  if (source.width <= 0 || source.height <= 0 || ratio <= 0) {
    throw new RangeError('Ukuran dan rasio harus lebih dari 0')
  }
  if (source.width / source.height > ratio) {
    const width = Math.round(source.height * ratio)
    return {
      x: Math.round((source.width - width) / 2),
      y: 0,
      width,
      height: source.height,
    }
  }
  const height = Math.round(source.width / ratio)
  return {
    x: 0,
    y: Math.round((source.height - height) / 2),
    width: source.width,
    height,
  }
}

/**
 * Kotak panduan crop di atas preview yang menampilkan seluruh frame kamera,
 * dalam persen dari ukuran preview. Kotak ini selalu di tengah.
 */
export function cropGuide(sourceAspect: number, ratio: number): { width: number; height: number } {
  return {
    width: Math.min(1, ratio / sourceAspect) * 100,
    height: Math.min(1, sourceAspect / ratio) * 100,
  }
}
