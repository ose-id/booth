import { beforeEach, describe, expect, it } from 'vitest'
import {
  clearHostToken,
  createSession,
  getApprovedGuests,
  getHostToken,
  rememberApprovedGuest,
} from '@/collab/session'

describe('teman yang sudah diizinkan', () => {
  beforeEach(() => sessionStorage.clear())

  it('kosong untuk ruangan baru', () => {
    expect(getApprovedGuests('ruang')).toEqual([])
  })

  it('tersimpan per ruangan dan tidak ganda', () => {
    rememberApprovedGuest('ruang', 'tamu-1')
    rememberApprovedGuest('ruang', 'tamu-1')
    rememberApprovedGuest('lain', 'tamu-2')
    expect(getApprovedGuests('ruang')).toEqual(['tamu-1'])
    expect(getApprovedGuests('lain')).toEqual(['tamu-2'])
  })

  it('isi yang rusak dianggap kosong', () => {
    sessionStorage.setItem('booth.approved.ruang', '{bukan json')
    expect(getApprovedGuests('ruang')).toEqual([])
    sessionStorage.setItem('booth.approved.ruang', JSON.stringify(['ok', 5, null]))
    expect(getApprovedGuests('ruang')).toEqual(['ok'])
  })

  it('ikut terhapus saat sesi diakhiri', () => {
    const { kode } = createSession()
    rememberApprovedGuest(kode, 'tamu-1')
    clearHostToken(kode)
    expect(getHostToken(kode)).toBeNull()
    expect(getApprovedGuests(kode)).toEqual([])
  })
})
