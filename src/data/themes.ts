import type { Layout } from './layouts'

/**
 * Tema bawaan (docs/SPEC.md bagian 9.3): latar digambar kode, hiasan berupa bentuk SVG.
 * Posisi hiasan mengikuti sudut kanvas atau area bawah, jadi satu tema cocok untuk semua layout.
 */

export type ThemeId =
  'klasik-putih' | 'hitam-elegan' | 'pink-polkadot' | 'sakura' | 'retro-film' | 'pastel-bintang'

export type ThemeBackground =
  { kind: 'solid'; color: string } | { kind: 'gradient'; stops: string[] }

export type ThemePattern =
  | { kind: 'dots'; color: string; spacing: number; radius: number; opacity: number }
  | { kind: 'film-holes'; color: string; width: number; height: number; spacing: number }
  | { kind: 'inset-border'; color: string; inset: number; width: number }

export type OrnamentShape = 'sparkle' | 'star' | 'heart' | 'flower'

export type OrnamentAnchor =
  | 'top-left'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-right'
  | 'bottom-area-left'
  | 'bottom-area-center'
  | 'bottom-area-right'

export interface Ornament {
  shape: OrnamentShape
  anchor: OrnamentAnchor
  /** Geser dari titik jangkar, dalam piksel kanvas. */
  dx: number
  dy: number
  /** Lebar dan tinggi hiasan, dalam piksel kanvas. */
  size: number
  rotation?: number
  color: string
  /** Warna kedua, misalnya bagian tengah bunga. */
  accent?: string
}

export interface Theme {
  id: ThemeId
  name: string
  background: ThemeBackground
  pattern?: ThemePattern
  ornaments: Ornament[]
  /** Warna teks bawaan yang cocok dengan latar tema. */
  textColor: string
  /** Sudut tumpul foto, dalam piksel kanvas. */
  photoRadius: number
}

export const THEMES: Record<ThemeId, Theme> = {
  'klasik-putih': {
    id: 'klasik-putih',
    name: 'Klasik Putih',
    background: { kind: 'solid', color: '#ffffff' },
    ornaments: [
      {
        shape: 'sparkle',
        anchor: 'bottom-area-right',
        dx: -110,
        dy: -18,
        size: 52,
        color: '#c9bffa',
      },
      {
        shape: 'sparkle',
        anchor: 'bottom-area-right',
        dx: -64,
        dy: 34,
        size: 26,
        color: '#c9bffa',
      },
      { shape: 'sparkle', anchor: 'bottom-area-left', dx: 96, dy: 20, size: 30, color: '#e7e5f0' },
    ],
    textColor: '#1e1b2e',
    photoRadius: 8,
  },
  'hitam-elegan': {
    id: 'hitam-elegan',
    name: 'Hitam Elegan',
    background: { kind: 'solid', color: '#151318' },
    pattern: { kind: 'inset-border', color: '#c9a45c', inset: 22, width: 3 },
    ornaments: [
      {
        shape: 'sparkle',
        anchor: 'bottom-area-left',
        dx: 120,
        dy: -10,
        size: 54,
        color: '#c9a45c',
      },
      { shape: 'sparkle', anchor: 'bottom-area-left', dx: 170, dy: 40, size: 24, color: '#c9a45c' },
      {
        shape: 'sparkle',
        anchor: 'bottom-area-right',
        dx: -120,
        dy: -10,
        size: 54,
        color: '#c9a45c',
      },
      {
        shape: 'sparkle',
        anchor: 'bottom-area-right',
        dx: -170,
        dy: 40,
        size: 24,
        color: '#c9a45c',
      },
    ],
    textColor: '#e9d9b0',
    photoRadius: 0,
  },
  'pink-polkadot': {
    id: 'pink-polkadot',
    name: 'Pink Polkadot',
    background: { kind: 'solid', color: '#f8cdd9' },
    pattern: { kind: 'dots', color: '#ffffff', spacing: 64, radius: 8, opacity: 0.75 },
    ornaments: [
      {
        shape: 'heart',
        anchor: 'bottom-area-left',
        dx: 120,
        dy: 0,
        size: 70,
        rotation: -12,
        color: '#ffffff',
      },
      {
        shape: 'heart',
        anchor: 'bottom-area-right',
        dx: -120,
        dy: -6,
        size: 58,
        rotation: 14,
        color: '#ee6f94',
      },
    ],
    textColor: '#8a2d4d',
    photoRadius: 18,
  },
  sakura: {
    id: 'sakura',
    name: 'Sakura',
    background: { kind: 'solid', color: '#fdecf1' },
    ornaments: [
      {
        shape: 'flower',
        anchor: 'top-left',
        dx: 44,
        dy: 44,
        size: 150,
        rotation: 10,
        color: '#f6b3c6',
        accent: '#e27d9a',
      },
      {
        shape: 'flower',
        anchor: 'top-left',
        dx: 150,
        dy: 22,
        size: 70,
        rotation: 40,
        color: '#f9c9d6',
        accent: '#e27d9a',
      },
      {
        shape: 'flower',
        anchor: 'bottom-right',
        dx: -70,
        dy: -80,
        size: 170,
        rotation: -8,
        color: '#f6b3c6',
        accent: '#e27d9a',
      },
      {
        shape: 'flower',
        anchor: 'bottom-area-left',
        dx: 100,
        dy: 10,
        size: 72,
        rotation: 25,
        color: '#f9c9d6',
        accent: '#e27d9a',
      },
    ],
    textColor: '#b44c6e',
    photoRadius: 12,
  },
  'retro-film': {
    id: 'retro-film',
    name: 'Retro Film',
    background: { kind: 'solid', color: '#141414' },
    pattern: { kind: 'film-holes', color: '#f1ebdd', width: 24, height: 16, spacing: 48 },
    ornaments: [],
    textColor: '#f1ebdd',
    photoRadius: 4,
  },
  'pastel-bintang': {
    id: 'pastel-bintang',
    name: 'Pastel Bintang',
    background: { kind: 'gradient', stops: ['#e7e0ff', '#ffe1ea', '#ddf1ff'] },
    ornaments: [
      {
        shape: 'star',
        anchor: 'top-right',
        dx: -38,
        dy: 38,
        size: 60,
        rotation: 12,
        color: '#ffffff',
      },
      { shape: 'sparkle', anchor: 'top-left', dx: 30, dy: 140, size: 36, color: '#ffffff' },
      {
        shape: 'star',
        anchor: 'bottom-area-left',
        dx: 110,
        dy: 0,
        size: 66,
        rotation: -10,
        color: '#ffd88a',
      },
      {
        shape: 'sparkle',
        anchor: 'bottom-area-right',
        dx: -110,
        dy: -20,
        size: 54,
        color: '#ffffff',
      },
      {
        shape: 'sparkle',
        anchor: 'bottom-area-right',
        dx: -160,
        dy: 40,
        size: 28,
        color: '#ffd88a',
      },
    ],
    textColor: '#5b49bd',
    photoRadius: 14,
  },
}

export const THEME_LIST: Theme[] = Object.values(THEMES)

/** Titik tengah hiasan di kanvas, berdasarkan jangkar dan geserannya. */
export function ornamentCenter(ornament: Ornament, layout: Layout): { x: number; y: number } {
  const { width, height, bottomArea } = layout
  const bottomMiddle = bottomArea.y + bottomArea.height / 2
  const anchors: Record<OrnamentAnchor, [number, number]> = {
    'top-left': [0, 0],
    'top-right': [width, 0],
    'bottom-left': [0, height],
    'bottom-right': [width, height],
    'bottom-area-left': [0, bottomMiddle],
    'bottom-area-center': [width / 2, bottomMiddle],
    'bottom-area-right': [width, bottomMiddle],
  }
  const [x, y] = anchors[ornament.anchor]
  return { x: x + ornament.dx, y: y + ornament.dy }
}
