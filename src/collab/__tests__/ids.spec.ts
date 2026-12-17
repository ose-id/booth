import { describe, expect, it } from 'vitest'
import { createRoomCode, createRoomKey, isRoomCode, isRoomKey } from '../ids'

describe('ids', () => {
  it('membuat kode ruangan 16 karakter base62', () => {
    for (let i = 0; i < 50; i++) {
      expect(isRoomCode(createRoomCode())).toBe(true)
    }
  })

  it('membuat kunci 22 karakter base64url', () => {
    for (let i = 0; i < 50; i++) {
      expect(isRoomKey(createRoomKey())).toBe(true)
    }
  })

  it('tidak menghasilkan kode yang sama berulang', () => {
    const codes = new Set(Array.from({ length: 200 }, createRoomCode))
    expect(codes.size).toBe(200)
  })

  it('menolak format yang salah', () => {
    expect(isRoomCode('abc')).toBe(false)
    expect(isRoomCode('AAAAAAAAAAAAAAA!')).toBe(false)
    expect(isRoomKey('kunci-terlalu-pendek')).toBe(false)
    expect(isRoomKey(undefined)).toBe(false)
  })
})
