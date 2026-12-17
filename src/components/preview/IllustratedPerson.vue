<script setup lang="ts">
import { computed } from 'vue'
import { HEART_PATH } from '@/data/shapes'
import type { PersonLook } from '@/data/illustrations'

/** Ilustrasi orang sederhana untuk contoh hasil (bukan foto asli). */
const props = defineProps<{
  width: number
  height: number
  look: PersonLook
}>()

const INK = '#1e1b2e'

const geometry = computed(() => {
  const { width: w, height: h, look } = props
  const s = Math.min(w, h)
  const cx = w / 2 + look.offsetX * w
  const r = s * 0.16
  const cy = h * 0.45
  const bodyTop = cy + r * 1.25
  const bodyHalf = s * 0.36
  return { w, h, s, cx, r, cy, bodyTop, bodyHalf }
})

const bodyPath = computed(() => {
  const { cx, bodyTop, bodyHalf, h, s } = geometry.value
  return [
    `M ${cx - bodyHalf} ${h + 4}`,
    `C ${cx - bodyHalf} ${bodyTop + s * 0.06} ${cx - s * 0.2} ${bodyTop} ${cx} ${bodyTop}`,
    `C ${cx + s * 0.2} ${bodyTop} ${cx + bodyHalf} ${bodyTop + s * 0.06} ${cx + bodyHalf} ${h + 4}`,
    'Z',
  ].join(' ')
})

const fringePath = computed(() => {
  const { cx, cy, r } = geometry.value
  const y = cy - r * 0.08
  return `M ${cx - r} ${y} A ${r} ${r} 0 0 1 ${cx + r} ${y} Q ${cx + r * 0.2} ${cy - r * 0.62} ${cx - r} ${y} Z`
})

const smilePath = computed(() => {
  const { cx, cy, r } = geometry.value
  return `M ${cx - r * 0.28} ${cy + r * 0.38} Q ${cx} ${cy + r * 0.64} ${cx + r * 0.28} ${cy + r * 0.38}`
})

const crownPath = computed(() => {
  const { cx, cy, r } = geometry.value
  const half = r * 0.72
  const base = cy - r * 0.86
  const top = base - r * 0.72
  return [
    `M ${cx - half} ${base}`,
    `L ${cx - half * 1.08} ${top + r * 0.18}`,
    `L ${cx - half * 0.48} ${top + r * 0.44}`,
    `L ${cx} ${top}`,
    `L ${cx + half * 0.48} ${top + r * 0.44}`,
    `L ${cx + half * 1.08} ${top + r * 0.18}`,
    `L ${cx + half} ${base}`,
    'Z',
  ].join(' ')
})

const heartTransform = computed(() => {
  const { w, h, s } = geometry.value
  const size = s * 0.2
  return `translate(${w * 0.8 - size / 2} ${h * 0.18 - size / 2}) rotate(14 ${size / 2} ${size / 2}) scale(${size / 100})`
})
</script>

<template>
  <g>
    <rect :width="geometry.w" :height="geometry.h" :fill="look.background" />

    <g :transform="`rotate(${look.tilt} ${geometry.cx} ${geometry.h})`">
      <!-- Rambut belakang -->
      <rect
        v-if="look.hairStyle === 'long'"
        :x="geometry.cx - geometry.r * 1.18"
        :y="geometry.cy - geometry.r * 1.05"
        :width="geometry.r * 2.36"
        :height="geometry.r * 2.7"
        :rx="geometry.r * 1.1"
        :fill="look.hair"
      />
      <circle
        v-if="look.hairStyle === 'bun'"
        :cx="geometry.cx"
        :cy="geometry.cy - geometry.r * 1.12"
        :r="geometry.r * 0.46"
        :fill="look.hair"
      />
      <circle
        :cx="geometry.cx"
        :cy="geometry.cy - geometry.r * 0.08"
        :r="geometry.r * 1.08"
        :fill="look.hair"
      />

      <!-- Badan dan leher -->
      <path :d="bodyPath" :fill="look.shirt" />
      <rect
        :x="geometry.cx - geometry.r * 0.3"
        :y="geometry.cy + geometry.r * 0.6"
        :width="geometry.r * 0.6"
        :height="geometry.bodyTop - geometry.cy - geometry.r * 0.5"
        :fill="look.skin"
      />

      <!-- Kepala dan wajah -->
      <circle :cx="geometry.cx" :cy="geometry.cy" :r="geometry.r" :fill="look.skin" />
      <path :d="fringePath" :fill="look.hair" />
      <circle
        :cx="geometry.cx - geometry.r * 0.36"
        :cy="geometry.cy + geometry.r * 0.1"
        :r="geometry.r * 0.09"
        :fill="INK"
      />
      <circle
        :cx="geometry.cx + geometry.r * 0.36"
        :cy="geometry.cy + geometry.r * 0.1"
        :r="geometry.r * 0.09"
        :fill="INK"
      />
      <circle
        :cx="geometry.cx - geometry.r * 0.58"
        :cy="geometry.cy + geometry.r * 0.36"
        :r="geometry.r * 0.13"
        fill="#f28ca8"
        opacity="0.35"
      />
      <circle
        :cx="geometry.cx + geometry.r * 0.58"
        :cy="geometry.cy + geometry.r * 0.36"
        :r="geometry.r * 0.13"
        fill="#f28ca8"
        opacity="0.35"
      />
      <path
        :d="smilePath"
        fill="none"
        :stroke="INK"
        :stroke-width="geometry.r * 0.07"
        stroke-linecap="round"
      />

      <!-- Stiker contoh -->
      <g v-if="look.accessory === 'glasses'">
        <circle
          v-for="side in [-1, 1]"
          :key="side"
          :cx="geometry.cx + side * geometry.r * 0.38"
          :cy="geometry.cy + geometry.r * 0.1"
          :r="geometry.r * 0.3"
          fill="#6d5bd0"
          fill-opacity="0.28"
          :stroke="INK"
          :stroke-width="geometry.r * 0.09"
        />
        <path
          :d="`M ${geometry.cx - geometry.r * 0.1} ${geometry.cy + geometry.r * 0.04} Q ${geometry.cx} ${geometry.cy - geometry.r * 0.04} ${geometry.cx + geometry.r * 0.1} ${geometry.cy + geometry.r * 0.04}`"
          fill="none"
          :stroke="INK"
          :stroke-width="geometry.r * 0.09"
          stroke-linecap="round"
        />
      </g>
      <path
        v-if="look.accessory === 'crown'"
        :d="crownPath"
        fill="#ffd36b"
        stroke="#e0a82e"
        :stroke-width="geometry.r * 0.06"
        stroke-linejoin="round"
      />
    </g>

    <path
      v-if="look.accessory === 'heart'"
      :transform="heartTransform"
      :d="HEART_PATH"
      fill="#ee6f94"
    />
  </g>
</template>
