<script setup lang="ts">
defineProps<{
  eyebrow: string
  title: string
  description?: string
}>()
</script>

<template>
  <div class="max-w-2xl">
    <p class="text-sm font-semibold tracking-wide text-accent">{{ eyebrow }}</p>
    <h2 class="mt-2 text-3xl font-semibold tracking-tight text-balance text-ink sm:text-4xl">
      {{ title }}
    </h2>
    <p v-if="description" class="mt-4 text-lg leading-relaxed text-pretty text-ink-soft">
      {{ description }}
    </p>
  </div>
</template>
