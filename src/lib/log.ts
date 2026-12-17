/** Menulis detail teknis ke console, hanya saat development (SPEC bagian 13.1). */
export function logDev(...details: unknown[]): void {
  if (import.meta.env.DEV) {
    console.error('[Booth]', ...details)
  }
}
