<script setup lang="ts">
import '@fontsource/pacifico/latin-400.css'
import LayoutPreview from '@/components/preview/LayoutPreview.vue'
import { LAYOUTS, type LayoutId } from '@/data/layouts'
import { THEMES, type ThemeId } from '@/data/themes'
import {
  SAMPLE_LOOKS_A,
  SAMPLE_LOOKS_B,
  SAMPLE_LOOKS_C,
  type PersonLook,
} from '@/data/illustrations'
import SectionHeading from './SectionHeading.vue'
import { formatSampleDate } from './sampleDate'

interface Sample {
  layoutId: LayoutId
  themeId: ThemeId
  looks: PersonLook[]
  caption: string
  captionFont?: string
  photoFilter?: 'none' | 'grayscale' | 'sepia'
}

const today = formatSampleDate(new Date())
const PACIFICO = "'Pacifico', cursive"

const samples: Sample[] = [
  {
    layoutId: 'strip-3',
    themeId: 'sakura',
    looks: SAMPLE_LOOKS_C,
    caption: 'Hari yang seru',
    captionFont: PACIFICO,
  },
  {
    layoutId: 'grid-2x2',
    themeId: 'pink-polkadot',
    looks: SAMPLE_LOOKS_B,
    caption: 'Sahabat Selamanya',
  },
  {
    layoutId: 'grid-2x3',
    themeId: 'pastel-bintang',
    looks: SAMPLE_LOOKS_A,
    caption: 'Liburan Akhir Tahun',
  },
  {
    layoutId: 'polaroid',
    themeId: 'hitam-elegan',
    looks: [SAMPLE_LOOKS_A[3]!],
    caption: 'Selamat Ulang Tahun',
    captionFont: PACIFICO,
    photoFilter: 'sepia',
  },
]
</script>

<template>
  <section class="bg-surface py-20 sm:py-24">
    <div class="mx-auto max-w-6xl px-5 sm:px-8">
      <SectionHeading
        eyebrow="Contoh hasil"
        title="Satu sesi, banyak gaya."
        description="Ilustrasi hasil dengan beberapa layout dan tema bawaan."
      />

      <div class="mt-12 grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">
        <figure v-for="sample in samples" :key="sample.layoutId" class="flex flex-col items-center">
          <div class="flex h-64 w-full items-end justify-center sm:h-80">
            <LayoutPreview
              :layout-id="sample.layoutId"
              :theme-id="sample.themeId"
              :looks="sample.looks"
              :caption="sample.caption"
              :subcaption="today"
              :caption-font="sample.captionFont"
              :photo-filter="sample.photoFilter"
              :label="`Ilustrasi hasil ${LAYOUTS[sample.layoutId].name} dengan tema ${THEMES[sample.themeId].name}`"
              class="h-full w-auto max-w-full drop-shadow-lg"
            />
          </div>
          <figcaption class="mt-5 text-center text-sm">
            <span class="font-semibold text-ink">{{ LAYOUTS[sample.layoutId].name }}</span>
            <span class="text-ink-soft"> · {{ THEMES[sample.themeId].name }}</span>
          </figcaption>
        </figure>
      </div>
    </div>
  </section>
</template>
