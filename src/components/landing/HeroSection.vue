<script setup lang="ts">
import { ArrowRight, ServerOff, ShieldCheck, Sparkles, UserRoundX } from '@lucide/vue'
import HeroArt from './HeroArt.vue'

defineEmits<{ start: [] }>()

const highlights = [
  { icon: ShieldCheck, text: 'Terenkripsi end-to-end' },
  { icon: UserRoundX, text: 'Tanpa akun' },
  { icon: ServerOff, text: 'Foto tidak disimpan' },
]
</script>

<template>
  <section class="relative">
    <div
      class="mx-auto grid max-w-6xl items-center gap-12 px-5 pt-6 pb-20 sm:px-8 md:grid-cols-2 md:pt-12 md:pb-28"
    >
      <div>
        <p
          class="inline-flex items-center gap-2 rounded-full bg-accent-soft px-3.5 py-1.5 text-sm font-medium text-accent"
        >
          <Sparkles class="size-4" aria-hidden="true" />
          Photobooth online, gratis
        </p>

        <h1
          class="mt-6 text-4xl font-semibold tracking-tight text-balance text-ink sm:text-5xl lg:text-6xl"
        >
          Foto bareng teman, dari mana saja.
        </h1>

        <p class="mt-5 max-w-lg text-lg leading-relaxed text-pretty text-ink-soft">
          Ajak satu teman lewat link, ngobrol lewat video call, ambil foto, lalu hias hasilnya
          bersama secara real-time. Semuanya langsung di browser.
        </p>

        <button
          type="button"
          class="mt-9 inline-flex items-center gap-2 rounded-full bg-accent px-7 py-3.5 text-base font-semibold text-white shadow-sm shadow-accent/30 transition hover:bg-accent-hover active:scale-[0.98]"
          @click="$emit('start')"
        >
          Mulai Sekarang
          <ArrowRight class="size-5" aria-hidden="true" />
        </button>

        <ul class="mt-9 flex flex-wrap gap-x-6 gap-y-3 text-sm text-ink-soft">
          <li v-for="item in highlights" :key="item.text" class="flex items-center gap-2">
            <component :is="item.icon" class="size-4 text-accent" aria-hidden="true" />
            {{ item.text }}
          </li>
        </ul>
      </div>

      <HeroArt />
    </div>
  </section>
</template>
