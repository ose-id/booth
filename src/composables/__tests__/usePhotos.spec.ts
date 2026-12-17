import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope } from 'vue'
import { usePhotos } from '../usePhotos'

const created: string[] = []
const revoked: string[] = []

beforeEach(() => {
  let counter = 0
  vi.stubGlobal('URL', {
    ...URL,
    createObjectURL: vi.fn<(blob: Blob) => string>(() => {
      const url = `blob:test/${++counter}`
      created.push(url)
      return url
    }),
    revokeObjectURL: vi.fn<(url: string) => void>((url) => revoked.push(url)),
  })
})

afterEach(() => {
  vi.unstubAllGlobals()
  created.length = 0
  revoked.length = 0
})

function photo(): Blob {
  return new Blob(['x'], { type: 'image/jpeg' })
}

function mount() {
  const scope = effectScope()
  const photos = scope.run(() => usePhotos())!
  return { photos, scope }
}

describe('usePhotos', () => {
  it('memilih layout menyiapkan slot kosong sesuai jumlah foto', () => {
    const { photos, scope } = mount()
    photos.chooseLayout('strip-4')
    expect(photos.total.value).toBe(4)
    expect(photos.nextIndex.value).toBe(0)
    expect(photos.complete.value).toBe(false)
    expect(photos.hasShots.value).toBe(false)
    scope.stop()
  })

  it('mengisi foto berurutan dan selesai setelah semua terisi', () => {
    const { photos, scope } = mount()
    photos.chooseLayout('strip-3')
    photos.setShot(0, photo())
    expect(photos.nextIndex.value).toBe(1)
    photos.setShot(1, photo())
    photos.setShot(2, photo())
    expect(photos.complete.value).toBe(true)
    expect(photos.nextIndex.value).toBe(-1)
    scope.stop()
  })

  it('mengambil ulang satu foto mengganti object URL lama', () => {
    const { photos, scope } = mount()
    photos.chooseLayout('polaroid')
    photos.setShot(0, photo())
    const first = created[0]!

    photos.setShot(0, photo())

    expect(revoked).toContain(first)
    expect(photos.complete.value).toBe(true)
    scope.stop()
  })

  it('mengganti layout menghapus semua foto', () => {
    const { photos, scope } = mount()
    photos.chooseLayout('grid-2x2')
    photos.setShot(0, photo())
    photos.setShot(1, photo())

    expect(photos.chooseLayout('strip-3')).toBe(true)

    expect(photos.takenCount.value).toBe(0)
    expect(photos.total.value).toBe(3)
    expect(revoked).toHaveLength(2)
    scope.stop()
  })

  it('memilih layout yang sama tidak menghapus foto', () => {
    const { photos, scope } = mount()
    photos.chooseLayout('grid-2x2')
    photos.setShot(0, photo())

    expect(photos.chooseLayout('grid-2x2')).toBe(false)

    expect(photos.takenCount.value).toBe(1)
    scope.stop()
  })

  it('menolak indeks di luar layout', () => {
    const { photos, scope } = mount()
    photos.chooseLayout('polaroid')
    expect(() => photos.setShot(1, photo())).toThrow(RangeError)
    expect(() => photos.setShot(-1, photo())).toThrow(RangeError)
    scope.stop()
  })

  it('membersihkan object URL saat scope berakhir', () => {
    const { photos, scope } = mount()
    photos.chooseLayout('grid-2x2')
    photos.setShot(0, photo())
    photos.setShot(2, photo())

    scope.stop()

    expect(revoked).toHaveLength(2)
  })
})
