<script setup lang="ts">
import { onErrorCaptured, ref, shallowRef } from 'vue'
import ErrorCard from './ErrorCard.vue'
import { type AppError, type ErrorAction, toAppError } from '@/lib/errors'
import { logDev } from '@/lib/log'

// Penangkap error per langkah: kalau satu langkah bermasalah, header dan
// bagian lain halaman tetap berjalan (SPEC bagian 13.1 dan 16.4).
const error = shallowRef<AppError | null>(null)
const attempt = ref(0)

onErrorCaptured((captured, _instance, info) => {
  logDev(`Error di langkah (${info}):`, captured)
  error.value = toAppError(captured)
  return false
})

function onAction(action: ErrorAction) {
  if (action === 'retry') {
    error.value = null
    attempt.value++
  }
}
</script>

<template>
  <div v-if="error" class="px-4 py-16">
    <ErrorCard :error="error" :actions="['retry', 'reload']" @action="onAction" />
  </div>
  <div v-else :key="attempt" class="contents">
    <slot />
  </div>
</template>
