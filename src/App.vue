<script setup lang="ts">
import ToastHost from '@/components/ui/ToastHost.vue'
</script>

<template>
  <!-- Key per alamat: pindah ke sesi baru selalu membuat ruangan baru dari awal. -->
  <RouterView v-slot="{ Component, route }">
    <component :is="Component" :key="route.path" />
  </RouterView>
  <ToastHost />
</template>
