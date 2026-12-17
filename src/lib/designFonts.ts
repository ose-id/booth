import '@fontsource/playfair-display/latin-400.css'
import '@fontsource/dancing-script/latin-400.css'
import '@fontsource/caveat/latin-400.css'
import '@fontsource/bebas-neue/latin-400.css'
import '@fontsource/pacifico/latin-400.css'
import { FONTS } from '@/data/fonts'

/**
 * Memastikan semua font teks sudah termuat sebelum kanvas digambar (SPEC bagian 16.1).
 * Kalau gagal, teks tetap digambar dengan font cadangan.
 */
export async function loadDesignFonts(): Promise<void> {
  try {
    await Promise.all(FONTS.map((font) => document.fonts.load(`40px "${font.family}"`, 'Aa')))
  } catch {
    // Font cadangan dipakai; tidak perlu memberi tahu pengguna.
  }
}
