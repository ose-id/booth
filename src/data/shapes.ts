/**
 * Bentuk dasar untuk hiasan tema, dalam kotak 100 × 100 dengan titik tengah (50, 50).
 * Path ini dipakai oleh renderer SVG (landing page) dan nanti oleh Konva (editor).
 */

export const SPARKLE_PATH =
  'M50 0 C54 34 66 46 100 50 C66 54 54 66 50 100 C46 66 34 54 0 50 C34 46 46 34 50 0 Z'

export const STAR_PATH =
  'M50 0 L62.3 33 L97.6 34.5 L70 56.5 L79.4 90.5 L50 71 L20.6 90.5 L30 56.5 L2.4 34.5 L37.7 33 Z'

export const HEART_PATH =
  'M50 88 C20 66 4 50 4 31 C4 17 15 7 28 7 C38 7 46 13 50 21 C54 13 62 7 72 7 C85 7 96 17 96 31 C96 50 80 66 50 88 Z'

/** Satu kelopak sakura (berlekuk di ujung), mengarah ke atas dari titik tengah. */
export const PETAL_PATH =
  'M50 50 C37 41 32 23 41 9 C44 14 47 16 50 13 C53 16 56 14 59 9 C68 23 63 41 50 50 Z'

/** Bunga sakura: 5 kelopak diputar 72 derajat dan lingkaran tengah. */
export const FLOWER_PETAL_ANGLES = [0, 72, 144, 216, 288] as const
export const FLOWER_CENTER_RADIUS = 8
