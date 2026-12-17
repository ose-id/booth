<script setup lang="ts">
import { EyeOff, ServerOff, ShieldCheck } from '@lucide/vue'
import SectionHeading from './SectionHeading.vue'

const points = [
  {
    icon: ShieldCheck,
    title: 'Terenkripsi end-to-end',
    text: 'Hanya kamu dan temanmu yang bisa melihat isi sesi. Server perantara cuma mempertemukan dua browser dan tidak bisa membaca isinya.',
  },
  {
    icon: ServerOff,
    title: 'Tanpa database dan akun',
    text: 'Tidak perlu daftar. Foto, video, dan suara tidak pernah disimpan di server mana pun.',
  },
  {
    icon: EyeOff,
    title: 'Tanpa pelacak',
    text: 'Tidak ada analytics, iklan, atau pelacak. Foto hilang setelah sesi selesai.',
  },
]
</script>

<template>
  <section class="py-20 sm:py-24">
    <div class="mx-auto max-w-6xl px-5 sm:px-8">
      <div class="rounded-[2rem] bg-accent-soft px-6 py-12 sm:px-12 sm:py-14">
        <SectionHeading eyebrow="Keamanan dan privasi" title="Fotomu tetap milikmu." />

        <ul class="mt-10 grid gap-8 md:grid-cols-3">
          <li v-for="point in points" :key="point.title">
            <span class="grid size-11 place-items-center rounded-2xl bg-white text-accent">
              <component :is="point.icon" class="size-5" aria-hidden="true" />
            </span>
            <h3 class="mt-5 text-lg font-semibold text-ink">{{ point.title }}</h3>
            <p class="mt-2 leading-relaxed text-ink-soft">{{ point.text }}</p>
          </li>
        </ul>
      </div>
    </div>
  </section>
</template>
