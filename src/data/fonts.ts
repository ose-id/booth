/**
 * Pilihan font untuk teks (SPEC bagian 9.6). Poppins adalah font bawaan.
 * `family` harus sama dengan nama di @font-face dari @fontsource.
 */

export const FONT_IDS = ['poppins', 'playfair', 'pacifico', 'dancing', 'caveat', 'bebas'] as const

export type FontId = (typeof FONT_IDS)[number]

export interface FontDef {
  id: FontId
  name: string
  family: string
}

export const FONTS: FontDef[] = [
  { id: 'poppins', name: 'Poppins', family: 'Poppins' },
  { id: 'playfair', name: 'Playfair Display', family: 'Playfair Display' },
  { id: 'pacifico', name: 'Pacifico', family: 'Pacifico' },
  { id: 'dancing', name: 'Dancing Script', family: 'Dancing Script' },
  { id: 'caveat', name: 'Caveat', family: 'Caveat' },
  { id: 'bebas', name: 'Bebas Neue', family: 'Bebas Neue' },
]

export const DEFAULT_FONT: FontId = 'poppins'

export function fontFamily(id: FontId): string {
  const font = FONTS.find((item) => item.id === id)
  return font ? font.family : 'Poppins'
}
