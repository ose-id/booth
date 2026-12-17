<script setup lang="ts">
import { ArrowLeft, Construction } from '@lucide/vue'

withDefaults(defineProps<{ title: string; backLabel?: string }>(), {
  backLabel: 'Kembali',
})
defineEmits<{ back: [] }>()
</script>

<template>
  <div class="mx-auto max-w-md px-4 py-16 text-center">
    <span class="mx-auto grid size-14 place-items-center rounded-2xl bg-accent-soft text-accent">
      <Construction class="size-7" aria-hidden="true" />
    </span>
    <h1 class="mt-6 text-2xl font-semibold text-ink">{{ title }}</h1>
    <p class="mt-3 leading-relaxed text-ink-soft">
      Langkah ini sedang dibangun di tahap berikutnya.
    </p>
    <button
      type="button"
      class="mt-8 inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 font-semibold text-ink ring-1 ring-line transition hover:ring-accent-line"
      @click="$emit('back')"
    >
      <ArrowLeft class="size-5" aria-hidden="true" />
      {{ backLabel }}
    </button>
  </div>
</template>
