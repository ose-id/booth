import { describe, expect, it } from 'vitest'
import {
  isAllowedOrigin,
  isValidHostToken,
  isValidRoomId,
  MAX_MESSAGE_BYTES,
  parseRelayMessage,
} from '../src/protocol'

describe('parseRelayMessage', () => {
  it('menerima pesan dengan type dan payload string', () => {
    expect(parseRelayMessage('{"type":"offer","payload":"abc"}')).toEqual({
      type: 'offer',
      payload: 'abc',
    })
  })

  it('menolak JSON rusak, array, dan bentuk yang salah', () => {
    expect(parseRelayMessage('bukan json')).toBeNull()
    expect(parseRelayMessage('[1,2]')).toBeNull()
    expect(parseRelayMessage('{"type":1,"payload":"x"}')).toBeNull()
    expect(parseRelayMessage('{"type":"x"}')).toBeNull()
    expect(parseRelayMessage('{"type":"","payload":"x"}')).toBeNull()
  })

  it('menolak pesan yang melewati batas ukuran', () => {
    const big = JSON.stringify({ type: 'x', payload: 'a'.repeat(MAX_MESSAGE_BYTES) })
    expect(parseRelayMessage(big)).toBeNull()
  })
})

describe('origin dan kode ruangan', () => {
  const allowed = ['https://ose.github.io', 'http://localhost:5173']

  it('hanya origin dalam daftar yang diizinkan', () => {
    expect(isAllowedOrigin('https://ose.github.io', allowed)).toBe(true)
    expect(isAllowedOrigin('https://evil.example', allowed)).toBe(false)
    expect(isAllowedOrigin(null, allowed)).toBe(false)
  })

  it('kode ruangan 16 karakter alfanumerik', () => {
    expect(isValidRoomId('abcdefghijklmnop')).toBe(true)
    expect(isValidRoomId('pendek')).toBe(false)
    expect(isValidRoomId('abc-defghijklmnop')).toBe(false)
  })

  it('token pembuat berbentuk base64url 43 karakter atau lebih', () => {
    expect(isValidHostToken('a'.repeat(43))).toBe(true)
    expect(isValidHostToken('a'.repeat(10))).toBe(false)
    expect(isValidHostToken(null)).toBe(false)
  })
})
