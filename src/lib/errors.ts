/**
 * Katalog error (SPEC bagian 13 dan 16.4). Semua pesan yang dilihat user berasal dari sini.
 * Komponen tidak menulis pesan error sendiri.
 */

export type ErrorAction =
  | 'retry'
  | 'continue'
  | 'home'
  | 'new-session'
  | 'reload'
  | 'download'
  | 'download-template'
  | 'solo'

export interface ErrorEntry {
  /** Kode singkat yang stabil, misalnya "K-01". Jangan diubah setelah dirilis. */
  code: string
  title: string
  /** Boleh berisi penanda {nama} yang diisi lewat `params` di AppError. */
  message: string
  actions: readonly ErrorAction[]
}

export const ERROR_CATALOG = {
  'camera-denied': {
    code: 'K-01',
    title: 'Izin kamera dibutuhkan',
    message: 'Booth butuh izin kamera untuk mengambil foto.',
    actions: ['retry'],
  },
  'mic-denied': {
    code: 'K-02',
    title: 'Mikrofon tidak aktif',
    message: 'Kamu tetap bisa lanjut, tapi teman tidak bisa mendengar suaramu.',
    actions: ['continue', 'retry'],
  },
  'camera-not-found': {
    code: 'K-03',
    title: 'Kamera tidak ditemukan',
    message: 'Kamera tidak ditemukan di perangkat ini.',
    actions: ['home'],
  },
  'camera-in-use': {
    code: 'K-04',
    title: 'Kamera sedang dipakai',
    message: 'Kamera sedang dipakai aplikasi lain. Tutup aplikasi itu, lalu coba lagi.',
    actions: ['retry'],
  },
  'unsupported-browser': {
    code: 'K-05',
    title: 'Browser belum didukung',
    message:
      'Browser ini belum mendukung Booth. Coba buka di Chrome, Safari, Edge, atau Firefox versi terbaru.',
    actions: [],
  },
  'session-not-found': {
    code: 'K-06',
    title: 'Sesi tidak ditemukan atau sudah berakhir',
    message: 'Link ini tidak lengkap atau sesinya sudah selesai. Kamu bisa membuat sesi baru.',
    actions: ['new-session'],
  },
  'session-full': {
    code: 'K-07',
    title: 'Sesi sudah penuh',
    message: 'Sesi ini sudah berisi 2 orang.',
    actions: ['home'],
  },
  reconnecting: {
    code: 'K-08',
    title: 'Koneksi terputus',
    message: 'Menyambungkan ulang...',
    actions: [],
  },
  'peer-connect-failed': {
    code: 'K-09',
    title: 'Tidak bisa tersambung',
    message: 'Tidak bisa tersambung dengan temanmu. Periksa koneksi internet, lalu coba lagi.',
    actions: ['retry'],
  },
  'peer-left': {
    code: 'K-10',
    title: 'Temanmu keluar',
    message: 'Temanmu keluar dari sesi. Ia bisa masuk lagi lewat link yang sama.',
    actions: [],
  },
  'session-ended': {
    code: 'K-11',
    title: 'Sesi sudah berakhir',
    message: 'Pembuat sesi telah mengakhiri sesi.',
    actions: ['download', 'home'],
  },
  'join-rejected': {
    code: 'K-12',
    title: 'Tidak diizinkan bergabung',
    message: 'Pembuat sesi tidak mengizinkan kamu bergabung.',
    actions: ['home'],
  },
  'signal-unavailable': {
    code: 'K-13',
    title: 'Undang teman tidak tersedia',
    message: 'Fitur undang teman sedang tidak tersedia. Kamu tetap bisa foto sendiri.',
    actions: [],
  },
  'file-type': {
    code: 'K-14',
    title: 'Format file tidak didukung',
    message: 'Format file tidak didukung. Gunakan JPG, PNG, atau WebP.',
    actions: [],
  },
  'file-too-large': {
    code: 'K-15',
    title: 'File terlalu besar',
    message: 'Ukuran file maksimal 10 MB.',
    actions: [],
  },
  'frame-size': {
    code: 'K-16',
    title: 'Ukuran frame tidak sesuai',
    message: 'Frame untuk {layout} harus berukuran {width} × {height} px.',
    actions: ['download-template'],
  },
  'file-send-failed': {
    code: 'K-17',
    title: 'Gambar gagal terkirim',
    message: 'Gambar gagal terkirim ke temanmu.',
    actions: ['retry'],
  },
  'export-failed': {
    code: 'K-18',
    title: 'Hasil gagal dibuat',
    message:
      'Hasil gagal dibuat. Coba lagi, atau tutup aplikasi lain kalau memori perangkat penuh.',
    actions: ['retry'],
  },
  unexpected: {
    code: 'K-19',
    title: 'Terjadi kesalahan',
    message: 'Terjadi kesalahan. Coba muat ulang halaman.',
    actions: ['reload'],
  },
  'camera-ended': {
    code: 'K-20',
    title: 'Kamera terputus',
    message: 'Kamera berhenti mengirim gambar. Pastikan kamera masih tersambung, lalu coba lagi.',
    actions: ['retry'],
  },
  'capture-failed': {
    code: 'K-22',
    title: 'Foto gagal diambil',
    message: 'Foto gagal diambil. Pastikan kamera tidak tertutup, lalu coba lagi.',
    actions: ['retry'],
  },
  'copy-failed': {
    code: 'K-21',
    title: 'Link gagal disalin',
    message: 'Link gagal disalin otomatis. Salin link di bawah ini secara manual.',
    actions: [],
  },
} as const satisfies Record<string, ErrorEntry>

export type ErrorKind = keyof typeof ERROR_CATALOG

export const ACTION_LABELS: Record<ErrorAction, string> = {
  retry: 'Coba Lagi',
  continue: 'Lanjut',
  home: 'Kembali ke Beranda',
  'new-session': 'Buat Sesi Baru',
  reload: 'Muat Ulang',
  download: 'Download Hasil',
  'download-template': 'Download Template',
  solo: 'Foto Sendiri',
}

export class AppError extends Error {
  readonly kind: ErrorKind
  readonly params: Readonly<Record<string, string>>
  /** Error asli dari browser. Hanya untuk console saat development. */
  readonly original: unknown

  constructor(
    kind: ErrorKind,
    options: { original?: unknown; params?: Record<string, string> } = {},
  ) {
    super(ERROR_CATALOG[kind].title)
    this.name = 'AppError'
    this.kind = kind
    this.params = options.params ?? {}
    this.original = options.original
  }

  get entry(): ErrorEntry {
    return ERROR_CATALOG[this.kind]
  }

  get text(): string {
    return formatMessage(this.entry.message, this.params)
  }
}

export function formatMessage(message: string, params: Readonly<Record<string, string>>): string {
  return message.replace(/\{(\w+)\}/g, (match, key: string) => params[key] ?? match)
}

/** Nama error dari apa pun yang dilempar, misalnya "NotAllowedError". */
export function errorName(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'name' in error) {
    return String(error.name)
  }
  return ''
}

const CAMERA_ERRORS: Record<string, ErrorKind> = {
  NotAllowedError: 'camera-denied',
  PermissionDeniedError: 'camera-denied',
  SecurityError: 'camera-denied',
  NotFoundError: 'camera-not-found',
  DevicesNotFoundError: 'camera-not-found',
  OverconstrainedError: 'camera-not-found',
  NotReadableError: 'camera-in-use',
  TrackStartError: 'camera-in-use',
  AbortError: 'camera-in-use',
  TypeError: 'unsupported-browser',
}

/**
 * Menerjemahkan error apa pun ke katalog.
 * Konteks "camera" dipakai untuk error dari getUserMedia, karena nama yang sama
 * (misalnya NotAllowedError) berarti hal lain di API browser lain.
 */
export function toAppError(error: unknown, context: 'general' | 'camera' = 'general'): AppError {
  if (error instanceof AppError) return error
  if (context === 'camera') {
    const kind = CAMERA_ERRORS[errorName(error)]
    if (kind) return new AppError(kind, { original: error })
  }
  return new AppError('unexpected', { original: error })
}
