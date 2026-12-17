import { defineConfig } from 'vitest/config'

// Tes Worker jalan di Node. Konfigurasi terpisah dari frontend (jsdom).
export default defineConfig({
  test: {
    environment: 'node',
    include: ['worker/test/**/*.spec.ts'],
  },
})
