import { describe, expect, it } from 'vitest'
import { resultFileName } from '@/lib/exportFile'

describe('resultFileName', () => {
  it('memakai tanggal dan jam dengan dua digit', () => {
    expect(resultFileName(new Date(2026, 11, 17, 14, 3, 5))).toBe('booth-20261217-140305.jpg')
  })
})
