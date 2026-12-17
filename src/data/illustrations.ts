/** Data ilustrasi orang untuk contoh hasil di landing page (bukan foto asli). */
export interface PersonLook {
  background: string
  skin: string
  hair: string
  shirt: string
  hairStyle: 'short' | 'long' | 'bun'
  /** Kemiringan badan, dalam derajat. */
  tilt: number
  /** Geser horizontal, sebagai bagian dari lebar kotak (-0.2 sampai 0.2). */
  offsetX: number
  /** Stiker contoh yang ditempel di foto. */
  accessory?: 'glasses' | 'crown' | 'heart'
}

const base = {
  skin: '#f2c7a5',
  hair: '#2e2433',
  shirt: '#6d5bd0',
  hairStyle: 'long',
} as const

/** Satu orang yang sama dengan pose berbeda di tiap foto, sesuai mode "satu yang difoto". */
export const SAMPLE_LOOKS_A: PersonLook[] = [
  { ...base, background: '#efebff', tilt: 0, offsetX: 0 },
  { ...base, background: '#ffe6ec', tilt: -7, offsetX: -0.06, accessory: 'glasses' },
  { ...base, background: '#e2f3ec', tilt: 6, offsetX: 0.05, accessory: 'heart' },
  { ...base, background: '#fff1da', tilt: -3, offsetX: 0.02, accessory: 'crown' },
  { ...base, background: '#e3f0ff', tilt: 5, offsetX: -0.04 },
  { ...base, background: '#f4e9ff', tilt: -5, offsetX: 0.04, accessory: 'glasses' },
]

const baseB = {
  skin: '#c98d66',
  hair: '#1e1b2e',
  shirt: '#5fa88f',
  hairStyle: 'short',
} as const

export const SAMPLE_LOOKS_B: PersonLook[] = [
  { ...baseB, background: '#fff1da', tilt: 0, offsetX: 0, accessory: 'glasses' },
  { ...baseB, background: '#e3f0ff', tilt: 6, offsetX: 0.04 },
  { ...baseB, background: '#efebff', tilt: -5, offsetX: -0.04, accessory: 'crown' },
  { ...baseB, background: '#ffe6ec', tilt: 3, offsetX: 0.02, accessory: 'heart' },
]

const baseC = {
  skin: '#f5d3b8',
  hair: '#7a4b2a',
  shirt: '#f28ca8',
  hairStyle: 'bun',
} as const

export const SAMPLE_LOOKS_C: PersonLook[] = [
  { ...baseC, background: '#ffe6ec', tilt: -4, offsetX: 0, accessory: 'heart' },
  { ...baseC, background: '#efebff', tilt: 5, offsetX: 0.04 },
  { ...baseC, background: '#e2f3ec', tilt: 0, offsetX: -0.03, accessory: 'crown' },
  { ...baseC, background: '#fff1da', tilt: -6, offsetX: 0.03, accessory: 'glasses' },
]
