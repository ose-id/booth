import { describe, expect, it, vi } from 'vitest'
import { buildInviteLink, prefersShareSheet, shareInvite, type ShareEnvironment } from '../invite'

type ShareFn = (data: ShareData) => Promise<void>
type WriteFn = (text: string) => Promise<void>

const LINK = 'https://ose.github.io/booth/#/r/AbCdEfGhIjKlMnOp/abcdefghijklmnopqrstuv'

function abort(): Error {
  const error = new Error('dibatalkan')
  error.name = 'AbortError'
  return error
}

describe('buildInviteLink', () => {
  it('menaruh kode dan kunci setelah tanda #', () => {
    const link = buildInviteLink(
      'AbCdEfGhIjKlMnOp',
      'abcdefghijklmnopqrstuv',
      'https://ose.github.io',
      '/booth/',
    )
    expect(link).toBe(LINK)
    const url = new URL(link)
    expect(url.pathname).toBe('/booth/')
    expect(url.hash).toContain('abcdefghijklmnopqrstuv')
    expect(url.search).toBe('')
  })
})

describe('prefersShareSheet', () => {
  const share = vi.fn<ShareFn>()

  it('dipakai di HP yang punya share sheet', () => {
    expect(prefersShareSheet({ share, coarsePointer: true })).toBe(true)
  })

  it('tidak dipakai di laptop walaupun browsernya punya navigator.share', () => {
    expect(prefersShareSheet({ share, coarsePointer: false })).toBe(false)
  })

  it('tidak dipakai kalau browser tidak punya share sheet', () => {
    expect(prefersShareSheet({ coarsePointer: true })).toBe(false)
  })
})

describe('shareInvite', () => {
  it('di laptop menyalin link', async () => {
    const env: ShareEnvironment = {
      share: vi.fn<ShareFn>(),
      writeText: vi.fn<WriteFn>().mockResolvedValue(undefined),
      coarsePointer: false,
    }
    await expect(shareInvite(LINK, env)).resolves.toBe('copied')
    expect(env.writeText).toHaveBeenCalledWith(LINK)
    expect(env.share).not.toHaveBeenCalled()
  })

  it('di HP membuka share sheet', async () => {
    const env: ShareEnvironment = {
      share: vi.fn<ShareFn>().mockResolvedValue(undefined),
      writeText: vi.fn<WriteFn>(),
      coarsePointer: true,
    }
    await expect(shareInvite(LINK, env)).resolves.toBe('shared')
    expect(env.share).toHaveBeenCalledWith(expect.objectContaining({ url: LINK }))
    expect(env.writeText).not.toHaveBeenCalled()
  })

  it('menutup share sheet bukan error dan tidak menyalin', async () => {
    const env: ShareEnvironment = {
      share: vi.fn<ShareFn>().mockRejectedValue(abort()),
      writeText: vi.fn<WriteFn>(),
      coarsePointer: true,
    }
    await expect(shareInvite(LINK, env)).resolves.toBe('cancelled')
    expect(env.writeText).not.toHaveBeenCalled()
  })

  it('kalau share sheet gagal, link disalin sebagai gantinya', async () => {
    const env: ShareEnvironment = {
      share: vi.fn<ShareFn>().mockRejectedValue(new Error('gagal')),
      writeText: vi.fn<WriteFn>().mockResolvedValue(undefined),
      coarsePointer: true,
    }
    await expect(shareInvite(LINK, env)).resolves.toBe('copied')
  })

  it('melaporkan gagal kalau clipboard tidak bisa dipakai', async () => {
    const env: ShareEnvironment = {
      writeText: vi.fn<WriteFn>().mockRejectedValue(new Error('ditolak')),
      coarsePointer: false,
    }
    await expect(shareInvite(LINK, env)).resolves.toBe('failed')
    await expect(shareInvite(LINK, { coarsePointer: false })).resolves.toBe('failed')
  })
})
