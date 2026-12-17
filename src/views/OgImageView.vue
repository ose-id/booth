<script setup lang="ts">
// Halaman khusus development untuk membuat public/og-image.png (1200 × 630).
// Cara pakai ada di README bagian "Gambar pratinjau link".
import '@fontsource/pacifico/latin-400.css'
import LayoutPreview from '@/components/preview/LayoutPreview.vue'
import { SAMPLE_LOOKS_A, SAMPLE_LOOKS_B } from '@/data/illustrations'
import { SPARKLE_PATH } from '@/data/shapes'
import { formatSampleDate } from '@/components/landing/sampleDate'

const today = formatSampleDate(new Date())
const logoUrl = `${import.meta.env.BASE_URL}logo.png`
</script>

<template>
  <div class="relative h-[630px] w-[1200px] overflow-hidden bg-white">
    <div class="absolute top-0 left-0 flex h-full w-[660px] flex-col justify-center pl-20">
      <div class="flex items-center gap-4">
        <img :src="logoUrl" alt="" class="size-[88px] rounded-full" />
        <span class="text-4xl font-semibold tracking-tight text-ink">Booth</span>
      </div>
      <h1 class="mt-12 text-[66px] leading-[1.08] font-semibold tracking-tight text-ink">
        Foto bareng teman, dari mana saja.
      </h1>
      <p class="mt-7 text-[26px] leading-snug text-ink-soft">
        Photobooth online. Tanpa akun, terenkripsi end-to-end.
      </p>
    </div>

    <div
      class="absolute top-1/2 right-[30px] size-[560px] -translate-y-1/2 rounded-full bg-accent-soft"
    />

    <div class="absolute top-[34px] left-[720px] h-[560px] -rotate-6 drop-shadow-xl">
      <LayoutPreview
        layout-id="strip-4"
        theme-id="retro-film"
        :looks="SAMPLE_LOOKS_A"
        caption="Booth"
        :subcaption="today"
        label="Ilustrasi hasil Strip 4"
        class="h-full w-auto"
      />
    </div>

    <div class="absolute right-[60px] bottom-[44px] w-[300px] rotate-[5deg] drop-shadow-xl">
      <LayoutPreview
        layout-id="polaroid"
        theme-id="klasik-putih"
        :looks="[SAMPLE_LOOKS_B[0]!]"
        caption="Hari yang seru"
        caption-font="'Pacifico', cursive"
        label="Ilustrasi hasil Polaroid"
        class="h-auto w-full"
      />
    </div>

    <svg viewBox="0 0 100 100" class="absolute top-[56px] right-[90px] size-11 text-accent-line">
      <path :d="SPARKLE_PATH" fill="currentColor" />
    </svg>
    <svg viewBox="0 0 100 100" class="absolute bottom-[40px] left-[690px] size-7 text-accent-line">
      <path :d="SPARKLE_PATH" fill="currentColor" />
    </svg>
  </div>
</template>

<style>
/* Sembunyikan tombol Vue DevTools supaya tidak ikut terekam. */
#__vue-devtools-container__ {
  display: none !important;
}
</style>
