import type { App } from 'vue'
import { errorName, toAppError } from './errors'
import { logDev } from './log'
import { notifyError } from './notices'

/** Error bawaan browser yang tidak berbahaya dan tidak perlu diberitahukan ke user. */
function isHarmless(event: ErrorEvent): boolean {
  if (event.message?.includes('ResizeObserver loop')) return true
  // Error dari script luar (misalnya ekstensi browser) tidak membawa detail.
  if (!event.error && event.message === 'Script error.') return true
  if (event.filename && !event.filename.startsWith(window.location.origin)) return true
  return false
}

/**
 * Penangkap error terakhir untuk error yang lolos dari penangkap tiap langkah
 * (SPEC bagian 16.4). User melihat notifikasi dari katalog, bukan pesan teknis.
 */
export function installGlobalErrorHandlers(app: App): void {
  // Setelah errorHandler dipasang, Vue tidak lagi menulis error ke console sendiri.
  app.config.errorHandler = (error, _instance, info) => {
    logDev(`Error di komponen (${info}):`, error)
    notifyError(toAppError(error))
  }

  window.addEventListener('error', (event) => {
    if (isHarmless(event)) return
    logDev('Error yang tidak tertangkap:', event.error ?? event.message)
    notifyError(toAppError(event.error))
  })

  window.addEventListener('unhandledrejection', (event) => {
    // Pembatalan oleh user, misalnya menutup share sheet, bukan error.
    if (errorName(event.reason) === 'AbortError') return
    logDev('Promise ditolak tanpa ditangani:', event.reason)
    notifyError(toAppError(event.reason))
  })
}
