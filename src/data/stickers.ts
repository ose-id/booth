import { HEART_PATH, SPARKLE_PATH, STAR_PATH } from './shapes'

/**
 * Stiker bawaan (SPEC bagian 9.5). Semua path ada di kotak 100 × 100.
 * Warnanya tetap di versi ini, jadi tiap stiker punya warna isi sendiri.
 */

export const STICKER_IDS = [
  'heart',
  'star',
  'sparkle',
  'cloud',
  'crown',
  'bow',
  'bubble',
  'sun',
  'leaf',
  'rainbow',
  'arrow',
  'hat',
] as const

export type StickerId = (typeof STICKER_IDS)[number]

export interface StickerDef {
  id: StickerId
  name: string
  path: string
  fill: string
}

export const STICKERS: StickerDef[] = [
  { id: 'heart', name: 'Hati', path: HEART_PATH, fill: '#ee6f94' },
  { id: 'star', name: 'Bintang', path: STAR_PATH, fill: '#ffd88a' },
  { id: 'sparkle', name: 'Kilau', path: SPARKLE_PATH, fill: '#c9bffa' },
  {
    id: 'cloud',
    name: 'Awan',
    path: 'M24 74 C8 74 8 52 24 50 C24 32 46 26 54 40 C60 26 84 30 82 50 C96 52 96 74 80 74 Z',
    fill: '#ffffff',
  },
  {
    id: 'crown',
    name: 'Mahkota',
    path: 'M10 76 L10 34 L32 54 L50 20 L68 54 L90 34 L90 76 Z',
    fill: '#ffd88a',
  },
  {
    id: 'bow',
    name: 'Pita',
    path: 'M50 50 C30 30 8 30 8 50 C8 70 30 70 50 50 C70 30 92 30 92 50 C92 70 70 70 50 50 Z',
    fill: '#f6b3c6',
  },
  {
    id: 'bubble',
    name: 'Balon Kata',
    path: 'M50 10 C80 10 94 28 94 46 C94 64 80 80 52 80 L30 94 L34 78 C18 72 6 62 6 46 C6 28 20 10 50 10 Z',
    fill: '#ffffff',
  },
  {
    id: 'sun',
    name: 'Matahari',
    path: 'M50 24 A26 26 0 1 0 50 76 A26 26 0 1 0 50 24 Z',
    fill: '#ffd88a',
  },
  {
    id: 'leaf',
    name: 'Daun',
    path: 'M14 86 C12 42 38 14 88 12 C90 62 62 88 14 86 Z',
    fill: '#b9e4c0',
  },
  {
    id: 'rainbow',
    name: 'Pelangi',
    path: 'M6 78 A44 44 0 0 1 94 78 L78 78 A28 28 0 0 0 22 78 Z',
    fill: '#ffb3c7',
  },
  {
    id: 'arrow',
    name: 'Panah',
    path: 'M10 72 C28 22 70 18 84 56 L94 40 L96 68 L70 64 L80 56 C68 32 36 36 22 78 Z',
    fill: '#c9bffa',
  },
  { id: 'hat', name: 'Topi Pesta', path: 'M50 8 L86 88 L14 88 Z', fill: '#ffd88a' },
]

export function stickerById(id: StickerId): StickerDef {
  const sticker = STICKERS.find((item) => item.id === id)
  if (!sticker) throw new RangeError(`Stiker ${id} tidak dikenal`)
  return sticker
}
