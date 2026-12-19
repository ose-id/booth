import { createRouter, createWebHashHistory } from 'vue-router'
import LandingView from '@/views/LandingView.vue'

// Mode hash: GitHub Pages tidak mendukung fallback SPA, dan bagian setelah `#`
// (termasuk kunci rahasia ruangan) tidak pernah dikirim ke server.
const router = createRouter({
  history: createWebHashHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'landing', component: LandingView },
    {
      path: '/r/:kode/:kunci',
      name: 'room',
      component: () => import('@/views/RoomView.vue'),
    },
    // Hanya saat development: halaman untuk membuat public/og-image.png.
    ...(import.meta.env.DEV
      ? [{ path: '/og', component: () => import('@/views/OgImageView.vue') }]
      : []),
    { path: '/:pathMatch(.*)*', redirect: { name: 'landing' } },
  ],
  scrollBehavior: () => ({ top: 0 }),
})

router.afterEach((to, _from, failure) => {
  const { history, location } = window
  if (!failure && to.fullPath === '/' && location.hash === '#/') {
    // Pertahankan state router agar tombol Kembali dan Maju tetap berfungsi.
    history.replaceState(history.state, '', location.pathname + location.search)
  }
})

export default router
