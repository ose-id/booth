<script setup lang="ts">
import { ExternalLink } from '@lucide/vue'
import BrandMark from '@/components/BrandMark.vue'
import { ORG_NAME, REPO_URL } from '@/config'

const year = new Date().getFullYear()
</script>

<template>
  <footer class="border-t border-line">
    <div
      class="mx-auto flex max-w-6xl flex-col gap-5 px-5 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-8"
    >
      <div class="flex items-center gap-4">
        <BrandMark />
        <span class="text-sm text-ink-soft">Dibuat oleh {{ ORG_NAME }}, {{ year }}</span>
      </div>
      <a
        :href="REPO_URL"
        target="_blank"
        rel="noopener noreferrer"
        class="inline-flex items-center gap-1.5 text-sm font-medium text-ink-soft transition hover:text-accent"
      >
        Kode sumber di GitHub
        <ExternalLink class="size-4" aria-hidden="true" />
      </a>
    </div>
  </footer>
</template>
