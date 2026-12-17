import { describe, expect, it } from 'vitest'
import { ACTION_LABELS, AppError, ERROR_CATALOG, formatMessage, toAppError } from '../errors'

function domError(name: string): Error {
  const error = new Error('detail teknis')
  error.name = name
  return error
}

describe('katalog error', () => {
  const entries = Object.values(ERROR_CATALOG)

  it('setiap kode unik dan berformat K-xx', () => {
    const codes = entries.map((entry) => entry.code)
    expect(new Set(codes).size).toBe(codes.length)
    for (const code of codes) expect(code).toMatch(/^K-\d{2}$/)
  })

  it('setiap tombol punya label', () => {
    for (const entry of entries) {
      for (const action of entry.actions) expect(ACTION_LABELS[action]).toBeTruthy()
    }
  })

  it('pesan tidak memuat istilah teknis', () => {
    for (const entry of entries) {
      expect(entry.message).not.toMatch(/Error|undefined|null|ICE|DOMException/)
    }
  })
})

describe('toAppError', () => {
  it.each([
    ['NotAllowedError', 'camera-denied'],
    ['SecurityError', 'camera-denied'],
    ['NotFoundError', 'camera-not-found'],
    ['OverconstrainedError', 'camera-not-found'],
    ['NotReadableError', 'camera-in-use'],
    ['AbortError', 'camera-in-use'],
    ['TypeError', 'unsupported-browser'],
    ['SomethingNew', 'unexpected'],
  ])('error kamera %s menjadi %s', (name, kind) => {
    expect(toAppError(domError(name), 'camera').kind).toBe(kind)
  })

  it('di luar konteks kamera, nama yang sama menjadi kesalahan tak terduga', () => {
    expect(toAppError(domError('NotAllowedError')).kind).toBe('unexpected')
  })

  it('AppError diteruskan apa adanya', () => {
    const original = new AppError('session-full')
    expect(toAppError(original)).toBe(original)
  })

  it('menangani nilai yang bukan Error', () => {
    expect(toAppError('teks').kind).toBe('unexpected')
    expect(toAppError(undefined, 'camera').kind).toBe('unexpected')
  })

  it('menyimpan error asli untuk console', () => {
    const original = domError('NotReadableError')
    expect(toAppError(original, 'camera').original).toBe(original)
  })
})

describe('formatMessage', () => {
  it('mengisi penanda dari params', () => {
    const error = new AppError('frame-size', {
      params: { layout: 'Strip 3', width: '1200', height: '3000' },
    })
    expect(error.text).toBe('Frame untuk Strip 3 harus berukuran 1200 × 3000 px.')
  })

  it('membiarkan penanda yang tidak diisi', () => {
    expect(formatMessage('Halo {nama}', {})).toBe('Halo {nama}')
  })
})
