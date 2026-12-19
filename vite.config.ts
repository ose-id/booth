import { fileURLToPath, URL } from 'node:url'

import { defineConfig, loadEnv, type Plugin } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'
import tailwindcss from '@tailwindcss/vite'

/**
 * Menambahkan Content Security Policy ke index.html hasil build.
 * Tidak dipakai saat development karena server Vite butuh script inline dan WebSocket HMR.
 */
function contentSecurityPolicy(signalUrl: string): Plugin {
  const connectSources = ["'self'", 'blob:', 'data:']
  if (signalUrl) {
    const origin = new URL(signalUrl).origin
    connectSources.push(origin, origin.replace(/^http/, 'ws'))
  }

  const policy = [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    "media-src 'self' blob: mediastream:",
    `connect-src ${connectSources.join(' ')}`,
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'none'",
  ].join('; ')

  return {
    name: 'booth-content-security-policy',
    apply: 'build',
    transformIndexHtml: () => [
      {
        tag: 'meta',
        attrs: { 'http-equiv': 'Content-Security-Policy', content: policy },
        injectTo: 'head-prepend',
      },
    ],
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')

  return {
    base: process.env.PAGES_BASE_PATH ?? '/booth/',
    plugins: [vue(), vueDevTools(), tailwindcss(), contentSecurityPolicy(env.VITE_SIGNAL_URL ?? '')],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
  }
})
