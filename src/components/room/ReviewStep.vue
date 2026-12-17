<script setup lang="ts">
import { computed } from 'vue'
import { ArrowLeft, ArrowRight, RotateCcw } from '@lucide/vue'
import { columnCount, type Layout } from '@/data/layouts'
import type { Shot } from '@/composables/usePhotos'

const props = defineProps<{
  layout: Layout
  shots: readonly (Shot | null)[]
}>()

const emit = defineEmits<{ retake: [index: number]; next: []; back: [] }>()

const columns = computed(() => columnCount(props.layout))
const photosReady = computed(() => props.shots.every((shot) => shot !== null))
</script>

<template>
  <div class="mx-auto w-full max-w-6xl px-4 pt-2 pb-10 sm:px-8">
    <div class="max-w-2xl">
      <p class="text-sm font-semibold text-accent">Review</p>
      <h1 class="mt-1 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
        Sudah pas belum?
      </h1>
      <p class="mt-2 leading-relaxed text-ink-soft">
        Susunannya sama seperti hasil akhir. Kalau ada foto yang kurang pas, ambil ulang satu per
        satu.
      </p>
    </div>

    <ul
      class="mx-auto mt-8 grid gap-4"
      :class="columns === 1 ? 'max-w-sm' : 'max-w-2xl grid-cols-2 gap-5'"
    >
      <li v-for="(slot, index) in layout.slots" :key="index" class="min-w-0">
        <figure class="overflow-hidden rounded-2xl bg-white ring-1 ring-line">
          <div
            class="relative bg-surface"
            :style="{ aspectRatio: `${slot.width} / ${slot.height}` }"
          >
            <img
              v-if="shots[index]"
              :src="shots[index]?.url"
              :alt="`Foto ${index + 1}`"
              class="size-full object-cover"
            />
            <span
              class="absolute top-3 left-3 rounded-full bg-white/90 px-2.5 py-1 text-xs font-semibold text-ink shadow-sm"
            >
              Foto {{ index + 1 }}
            </span>
          </div>
          <figcaption class="flex justify-end p-2">
            <button
              type="button"
              class="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold text-accent transition hover:bg-accent-soft"
              @click="emit('retake', index)"
            >
              <RotateCcw class="size-4" aria-hidden="true" />
              Ambil Ulang
            </button>
          </figcaption>
        </figure>
      </li>
    </ul>

    <div class="mt-10 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
      <button
        type="button"
        class="inline-flex items-center justify-center gap-2 rounded-full bg-white px-6 py-3 font-semibold text-ink ring-1 ring-line transition hover:ring-accent-line"
        @click="emit('back')"
      >
        <ArrowLeft class="size-5" aria-hidden="true" />
        Ganti Layout
      </button>
      <button
        type="button"
        class="inline-flex items-center justify-center gap-2 rounded-full bg-accent px-7 py-3 font-semibold text-white shadow-sm shadow-accent/30 transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:bg-line disabled:text-ink-soft disabled:shadow-none"
        :disabled="!photosReady"
        @click="emit('next')"
      >
        Lanjut ke Dekorasi
        <ArrowRight class="size-5" aria-hidden="true" />
      </button>
    </div>
  </div>
</template>
