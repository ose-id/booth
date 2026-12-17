<script setup lang="ts">
import { LogOut, Power } from '@lucide/vue'
import BrandMark from '@/components/BrandMark.vue'

defineProps<{ role: 'host' | 'guest' }>()
defineEmits<{ end: []; leave: [] }>()
</script>

<template>
  <header class="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-8">
    <!-- Logo sengaja bukan link: keluar dari ruangan harus lewat tombol di kanan. -->
    <BrandMark />

    <button
      v-if="role === 'host'"
      type="button"
      class="inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold text-danger ring-1 ring-line transition hover:bg-white hover:ring-danger/40"
      @click="$emit('end')"
    >
      <Power class="size-4" aria-hidden="true" />
      Akhiri Sesi
    </button>
    <button
      v-else
      type="button"
      class="inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold text-ink-soft ring-1 ring-line transition hover:bg-white hover:text-ink"
      @click="$emit('leave')"
    >
      <LogOut class="size-4" aria-hidden="true" />
      Keluar
    </button>
  </header>
</template>
