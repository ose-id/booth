<script setup lang="ts">
import '@fontsource/pacifico/latin-400.css'
import LayoutPreview from '@/components/preview/LayoutPreview.vue'
import { SAMPLE_LOOKS_A, SAMPLE_LOOKS_B } from '@/data/illustrations'
import { SPARKLE_PATH } from '@/data/shapes'
import { formatSampleDate } from './sampleDate'

const today = formatSampleDate(new Date())
</script>

<template>
  <div class="relative mx-auto h-[420px] w-full max-w-md sm:h-[500px]" aria-hidden="true">
    <div
      class="absolute top-1/2 left-1/2 aspect-square w-[88%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent-soft"
    />

    <div class="absolute top-[2%] left-[8%] h-[94%] -rotate-6 drop-shadow-xl">
      <LayoutPreview
        layout-id="strip-4"
        theme-id="retro-film"
        :looks="SAMPLE_LOOKS_A"
        caption="Booth"
        :subcaption="today"
        label="Ilustrasi hasil Strip 4 dengan tema Retro Film"
        class="h-full w-auto"
      />
    </div>

    <div class="absolute right-[2%] bottom-[6%] w-[58%] rotate-[5deg] drop-shadow-xl">
      <LayoutPreview
        layout-id="polaroid"
        theme-id="klasik-putih"
        :looks="[SAMPLE_LOOKS_B[0]!]"
        caption="Hari yang seru"
        caption-font="'Pacifico', cursive"
        label="Ilustrasi hasil Polaroid dengan tema Klasik Putih"
        class="h-auto w-full"
      />
    </div>

    <svg viewBox="0 0 100 100" class="absolute top-[8%] right-[10%] size-9 text-accent-line">
      <path :d="SPARKLE_PATH" fill="currentColor" />
    </svg>
    <svg viewBox="0 0 100 100" class="absolute bottom-[4%] left-[4%] size-6 text-accent-line">
      <path :d="SPARKLE_PATH" fill="currentColor" />
    </svg>
  </div>
</template>
