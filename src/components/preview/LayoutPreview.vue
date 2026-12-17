<script setup lang="ts">
import { computed, useId } from 'vue'
import { getLayout, type LayoutId } from '@/data/layouts'
import { THEMES, ornamentCenter, type ThemeId } from '@/data/themes'
import {
  FLOWER_CENTER_RADIUS,
  FLOWER_PETAL_ANGLES,
  HEART_PATH,
  PETAL_PATH,
  SPARKLE_PATH,
  STAR_PATH,
} from '@/data/shapes'
import type { PersonLook } from '@/data/illustrations'
import IllustratedPerson from './IllustratedPerson.vue'

/**
 * Pratinjau hasil photobooth dalam SVG, memakai data layout dan tema yang sama dengan aplikasi.
 * Dipakai untuk ilustrasi di landing page.
 */
const props = withDefaults(
  defineProps<{
    layoutId: LayoutId
    themeId: ThemeId
    looks: PersonLook[]
    caption?: string
    subcaption?: string
    captionFont?: string
    photoFilter?: 'none' | 'grayscale' | 'sepia'
    label: string
  }>(),
  {
    caption: '',
    subcaption: '',
    captionFont: "'Poppins', sans-serif",
    photoFilter: 'none',
  },
)

const uid = useId()
const layout = computed(() => getLayout(props.layoutId))
const theme = computed(() => THEMES[props.themeId])

const ornaments = computed(() =>
  theme.value.ornaments.map((ornament) => {
    const { x, y } = ornamentCenter(ornament, layout.value)
    const scale = ornament.size / 100
    return {
      ...ornament,
      transform: `translate(${x} ${y}) rotate(${ornament.rotation ?? 0}) scale(${scale}) translate(-50 -50)`,
    }
  }),
)

const filmHoles = computed(() => {
  const pattern = theme.value.pattern
  if (pattern?.kind !== 'film-holes') return []
  const holes: { x: number; y: number }[] = []
  for (let y = pattern.spacing / 2; y < layout.value.height; y += pattern.spacing) {
    holes.push({ x: 30 - pattern.width / 2, y: y - pattern.height / 2 })
    holes.push({ x: layout.value.width - 30 - pattern.width / 2, y: y - pattern.height / 2 })
  }
  return holes
})

const captionY = computed(() => {
  const area = layout.value.bottomArea
  const middle = area.y + area.height / 2
  return props.subcaption ? middle - 18 : middle
})

const shapePaths = { sparkle: SPARKLE_PATH, star: STAR_PATH, heart: HEART_PATH } as const

const SEPIA_MATRIX = '0.393 0.769 0.189 0 0 0.349 0.686 0.168 0 0 0.272 0.534 0.131 0 0 0 0 0 1 0'
</script>

<template>
  <svg
    :viewBox="`0 0 ${layout.width} ${layout.height}`"
    :width="layout.width"
    :height="layout.height"
    role="img"
    :aria-label="label"
    xmlns="http://www.w3.org/2000/svg"
  >
    <defs>
      <linearGradient
        v-if="theme.background.kind === 'gradient'"
        :id="`${uid}-bg`"
        x1="0"
        y1="0"
        x2="1"
        y2="1"
      >
        <stop
          v-for="(stop, index) in theme.background.stops"
          :key="index"
          :offset="index / (theme.background.stops.length - 1)"
          :stop-color="stop"
        />
      </linearGradient>
      <pattern
        v-if="theme.pattern?.kind === 'dots'"
        :id="`${uid}-dots`"
        patternUnits="userSpaceOnUse"
        :width="theme.pattern.spacing"
        :height="theme.pattern.spacing"
      >
        <circle
          :cx="theme.pattern.spacing / 4"
          :cy="theme.pattern.spacing / 4"
          :r="theme.pattern.radius"
          :fill="theme.pattern.color"
          :opacity="theme.pattern.opacity"
        />
        <circle
          :cx="(theme.pattern.spacing * 3) / 4"
          :cy="(theme.pattern.spacing * 3) / 4"
          :r="theme.pattern.radius"
          :fill="theme.pattern.color"
          :opacity="theme.pattern.opacity"
        />
      </pattern>
      <clipPath v-for="(slot, index) in layout.slots" :id="`${uid}-slot-${index}`" :key="index">
        <rect :width="slot.width" :height="slot.height" :rx="theme.photoRadius" />
      </clipPath>
      <filter v-if="photoFilter !== 'none'" :id="`${uid}-filter`">
        <feColorMatrix v-if="photoFilter === 'grayscale'" type="saturate" values="0" />
        <feColorMatrix v-else type="matrix" :values="SEPIA_MATRIX" />
      </filter>
    </defs>

    <!-- 1. Latar -->
    <rect
      :width="layout.width"
      :height="layout.height"
      :fill="theme.background.kind === 'solid' ? theme.background.color : `url(#${uid}-bg)`"
    />
    <rect
      v-if="theme.pattern?.kind === 'dots'"
      :width="layout.width"
      :height="layout.height"
      :fill="`url(#${uid}-dots)`"
    />
    <rect
      v-for="(hole, index) in filmHoles"
      :key="`hole-${index}`"
      :x="hole.x"
      :y="hole.y"
      :width="theme.pattern?.kind === 'film-holes' ? theme.pattern.width : 0"
      :height="theme.pattern?.kind === 'film-holes' ? theme.pattern.height : 0"
      rx="4"
      :fill="theme.pattern?.kind === 'film-holes' ? theme.pattern.color : 'none'"
    />
    <rect
      v-if="theme.pattern?.kind === 'inset-border'"
      :x="theme.pattern.inset"
      :y="theme.pattern.inset"
      :width="layout.width - theme.pattern.inset * 2"
      :height="layout.height - theme.pattern.inset * 2"
      fill="none"
      :stroke="theme.pattern.color"
      :stroke-width="theme.pattern.width"
    />

    <!-- 2. Foto (ilustrasi) -->
    <g :filter="photoFilter !== 'none' ? `url(#${uid}-filter)` : undefined">
      <g
        v-for="(slot, index) in layout.slots"
        :key="`slot-${index}`"
        :transform="`translate(${slot.x} ${slot.y})`"
        :clip-path="`url(#${uid}-slot-${index})`"
      >
        <IllustratedPerson
          :width="slot.width"
          :height="slot.height"
          :look="looks[index % looks.length]!"
        />
      </g>
    </g>

    <!-- 3. Hiasan tema -->
    <g
      v-for="(ornament, index) in ornaments"
      :key="`ornament-${index}`"
      :transform="ornament.transform"
    >
      <template v-if="ornament.shape === 'flower'">
        <path
          v-for="angle in FLOWER_PETAL_ANGLES"
          :key="angle"
          :d="PETAL_PATH"
          :fill="ornament.color"
          :transform="`rotate(${angle} 50 50)`"
        />
        <circle
          cx="50"
          cy="50"
          :r="FLOWER_CENTER_RADIUS"
          :fill="ornament.accent ?? ornament.color"
        />
      </template>
      <path v-else :d="shapePaths[ornament.shape]" :fill="ornament.color" />
    </g>

    <!-- 5. Teks -->
    <text
      v-if="caption"
      :x="layout.width / 2"
      :y="captionY"
      text-anchor="middle"
      dominant-baseline="central"
      :font-family="captionFont"
      font-size="60"
      font-weight="600"
      :fill="theme.textColor"
    >
      {{ caption }}
    </text>
    <text
      v-if="subcaption"
      :x="layout.width / 2"
      :y="captionY + 62"
      text-anchor="middle"
      dominant-baseline="central"
      font-family="'Poppins', sans-serif"
      font-size="28"
      letter-spacing="6"
      :fill="theme.textColor"
      opacity="0.75"
    >
      {{ subcaption }}
    </text>
  </svg>
</template>
