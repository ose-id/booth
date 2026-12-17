<script setup lang="ts">
import { ImagePlus, LayoutGrid, Palette, Type, Users, Video } from '@lucide/vue'
import SectionHeading from './SectionHeading.vue'

const features = [
  {
    icon: LayoutGrid,
    title: '5 pilihan layout',
    text: 'Strip 3 atau 4 foto, grid 2×2, grid 2×3, dan polaroid.',
  },
  {
    icon: Video,
    title: 'Foto jarak jauh',
    text: 'Video call dengan suara selama sesi. Temanmu juga bisa menekan tombol foto dari tempatnya.',
  },
  {
    icon: Users,
    title: 'Hias bareng real-time',
    text: 'Setiap perubahan langsung terlihat di kedua layar, seperti mengedit bersama.',
  },
  {
    icon: Palette,
    title: 'Tema, filter, dan stiker',
    text: '6 tema, 7 filter, dan sekitar 20 stiker siap pakai.',
  },
  {
    icon: Type,
    title: 'Teks bebas',
    text: 'Tambah teks sebanyak yang kamu mau, pilih dari 6 font, dan taruh di mana saja.',
  },
  {
    icon: ImagePlus,
    title: 'Upload frame sendiri',
    text: 'Pakai latar, stiker, atau frame buatanmu. Template ukuran tersedia untuk tiap layout.',
  },
]
</script>

<template>
  <section class="py-20 sm:py-24">
    <div class="mx-auto max-w-6xl px-5 sm:px-8">
      <SectionHeading eyebrow="Fitur" title="Semua yang dibutuhkan untuk photobooth seru." />

      <ul class="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <li
          v-for="feature in features"
          :key="feature.title"
          class="rounded-3xl p-7 ring-1 ring-line transition hover:ring-accent-line"
        >
          <span class="grid size-11 place-items-center rounded-2xl bg-accent-soft text-accent">
            <component :is="feature.icon" class="size-5" aria-hidden="true" />
          </span>
          <h3 class="mt-5 text-lg font-semibold text-ink">{{ feature.title }}</h3>
          <p class="mt-2 leading-relaxed text-ink-soft">{{ feature.text }}</p>
        </li>
      </ul>
    </div>
  </section>
</template>
