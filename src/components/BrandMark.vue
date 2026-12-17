<script setup lang="ts">
import { APP_NAME } from '@/config'

const logoUrl = `${import.meta.env.BASE_URL}logo.png`
</script>

<template>
  <span class="inline-flex items-center gap-2.5">
    <img :src="logoUrl" alt="" class="size-8 shrink-0 rounded-full" />
    <span class="text-lg font-semibold tracking-tight text-ink">{{ APP_NAME }}</span>
  </span>
</template>
