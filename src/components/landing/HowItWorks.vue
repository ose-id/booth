<script setup lang="ts">
import { Camera, Download, UserPlus } from '@lucide/vue'
import SectionHeading from './SectionHeading.vue'

const steps = [
  {
    icon: UserPlus,
    title: 'Mulai dan undang teman',
    text: 'Tekan Mulai Sekarang, lalu bagikan link ke satu teman. Mau foto sendiri juga bisa.',
  },
  {
    icon: Camera,
    title: 'Foto bersama',
    text: 'Ngobrol lewat video call, pilih layout, lalu ambil foto dengan hitungan mundur 3 detik.',
  },
  {
    icon: Download,
    title: 'Hias bareng, lalu download',
    text: 'Tambahkan tema, filter, stiker, dan teks bersama secara real-time, lalu simpan hasilnya.',
  },
]
</script>

<template>
  <section class="bg-surface py-20 sm:py-24">
    <div class="mx-auto max-w-6xl px-5 sm:px-8">
      <SectionHeading eyebrow="Cara kerja" title="Tiga langkah, langsung jadi." />

      <ol class="mt-12 grid gap-5 md:grid-cols-3">
        <li
          v-for="(step, index) in steps"
          :key="step.title"
          class="rounded-3xl bg-white p-7 ring-1 ring-line"
        >
          <div class="flex items-center justify-between">
            <span class="grid size-12 place-items-center rounded-2xl bg-accent-soft text-accent">
              <component :is="step.icon" class="size-6" aria-hidden="true" />
            </span>
            <span class="text-sm font-semibold text-accent-line" aria-hidden="true">
              0{{ index + 1 }}
            </span>
          </div>
          <h3 class="mt-6 text-lg font-semibold text-ink">{{ step.title }}</h3>
          <p class="mt-2 leading-relaxed text-ink-soft">{{ step.text }}</p>
        </li>
      </ol>
    </div>
  </section>
</template>
