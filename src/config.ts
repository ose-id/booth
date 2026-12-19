/** Pengaturan umum aplikasi yang mudah diganti di satu tempat. */
export const APP_NAME = 'Booth'
export const ORG_NAME = 'OSE'
export const REPO_URL = 'https://github.com/ose-id/booth'

/** Alamat server perantara. Kosong berarti fitur undang teman dinonaktifkan. */
export const SIGNAL_URL: string = import.meta.env.VITE_SIGNAL_URL ?? ''
