import { errorName } from './errors'
import { logDev } from './log'

/** Link undangan. Kunci rahasia ada setelah `#`, jadi tidak pernah dikirim ke server. */
export function buildInviteLink(
  kode: string,
  kunci: string,
  origin: string = window.location.origin,
  base: string = import.meta.env.BASE_URL,
): string {
  return `${origin}${base}#/r/${kode}/${kunci}`
}

export interface ShareEnvironment {
  share?: (data: ShareData) => Promise<void>
  writeText?: (text: string) => Promise<void>
  /** true untuk layar sentuh (HP dan tablet). */
  coarsePointer: boolean
}

function currentEnvironment(): ShareEnvironment {
  return {
    share: typeof navigator.share === 'function' ? navigator.share.bind(navigator) : undefined,
    writeText: navigator.clipboard?.writeText
      ? navigator.clipboard.writeText.bind(navigator.clipboard)
      : undefined,
    coarsePointer:
      typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches,
  }
}

/**
 * Share sheet hanya dipakai di HP. Chrome dan Edge di Windows juga punya
 * navigator.share, tapi di laptop link cukup disalin (SPEC bagian 5.1).
 */
export function prefersShareSheet(env: ShareEnvironment): boolean {
  return env.coarsePointer && typeof env.share === 'function'
}

export type InviteResult = 'shared' | 'copied' | 'cancelled' | 'failed'

export async function shareInvite(
  link: string,
  env: ShareEnvironment = currentEnvironment(),
): Promise<InviteResult> {
  if (prefersShareSheet(env) && env.share) {
    try {
      await env.share({ title: 'Booth', text: 'Yuk foto bareng di Booth!', url: link })
      return 'shared'
    } catch (error) {
      if (errorName(error) === 'AbortError') return 'cancelled'
      logDev('Share sheet gagal, link disalin sebagai gantinya:', errorName(error))
    }
  }

  if (!env.writeText) return 'failed'
  try {
    await env.writeText(link)
    return 'copied'
  } catch (error) {
    logDev('Gagal menyalin link:', errorName(error))
    return 'failed'
  }
}
