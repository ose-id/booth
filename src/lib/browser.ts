export type BrowserFamily = 'ios' | 'android' | 'firefox' | 'safari' | 'chromium' | 'other'

/** Perkiraan jenis browser, hanya untuk memilih petunjuk yang cocok. */
export function detectBrowser(
  userAgent: string = navigator.userAgent,
  touchPoints: number = navigator.maxTouchPoints ?? 0,
): BrowserFamily {
  // iPad modern mengaku sebagai Mac, jadi dibedakan dari layar sentuhnya.
  if (/iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && touchPoints > 1)) {
    return 'ios'
  }
  if (/Android/.test(userAgent)) return 'android'
  if (/Firefox\//.test(userAgent)) return 'firefox'
  if (/Edg\/|Chrome\/|Chromium\//.test(userAgent)) return 'chromium'
  if (/Safari\//.test(userAgent)) return 'safari'
  return 'other'
}

const CAMERA_PERMISSION_HELP: Record<BrowserFamily, string> = {
  chromium:
    'Klik ikon di sebelah kiri alamat situs, izinkan Kamera dan Mikrofon, lalu tekan Coba Lagi.',
  firefox: 'Klik ikon kamera di address bar, hapus izin yang diblokir, lalu tekan Coba Lagi.',
  safari:
    'Buka menu Safari, pilih Pengaturan untuk situs ini, izinkan Kamera dan Mikrofon, lalu tekan Coba Lagi.',
  ios: 'Ketuk ikon aA di address bar, pilih Pengaturan Situs Web, izinkan Kamera dan Mikrofon, lalu tekan Coba Lagi.',
  android:
    'Ketuk ikon di sebelah kiri alamat situs, pilih Izin, izinkan Kamera dan Mikrofon, lalu tekan Coba Lagi.',
  other: 'Buka pengaturan situs di browser, izinkan Kamera dan Mikrofon, lalu tekan Coba Lagi.',
}

/** Langkah singkat untuk membuka izin kamera, sesuai browser (SPEC bagian 13.2). */
export function cameraPermissionHelp(browser: BrowserFamily = detectBrowser()): string {
  return CAMERA_PERMISSION_HELP[browser]
}
