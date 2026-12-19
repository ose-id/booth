# Booth

Photobooth online untuk foto sendiri atau berdua dari jarak jauh: video call, ambil foto, hias bersama secara real-time, lalu download hasilnya. Tanpa database dan akun, terenkripsi end-to-end.

Spesifikasi lengkap ada di [docs/SPEC.md](docs/SPEC.md).

## Teknologi

Vite 8, Vue 3 + TypeScript, Vue Router (mode hash), Tailwind CSS 4, Konva, Yjs, WebRTC, dan Cloudflare Worker untuk server perantara. Ikon memakai Lucide.

## Menjalankan di komputer sendiri

Butuh Node.js 22.18 atau lebih baru (disarankan versi 26).

```sh
npm install
npm run dev
```

Buka `http://localhost:5173/booth/`.

## Perintah lain

| Perintah | Fungsi |
|---|---|
| `npm run build` | Cek tipe TypeScript lalu build ke folder `dist` |
| `npm run test:unit` | Menjalankan unit test (Vitest) |
| `npm run lint` | Mengecek dan merapikan kode (Oxlint dan ESLint) |
| `npm run format` | Merapikan format kode (Prettier) |

## Variabel lingkungan

Diatur di file `.env`:

| Nama | Isi |
|---|---|
| `VITE_SITE_URL` | Alamat publik aplikasi dengan `/` di akhir, dipakai untuk pratinjau link. Deploy GitHub Pages mengisinya otomatis |
| `VITE_SIGNAL_URL` | Alamat server perantara (Cloudflare Worker). Kosong berarti fitur undang teman dinonaktifkan |

## Gambar pratinjau link

`public/og-image.png` (1200 × 630) tampil saat link dibagikan di WhatsApp dan media sosial. Gambar ini dibuat dari halaman khusus development `#/og`. Untuk membuat ulang, jalankan `npm run dev`, lalu:

```powershell
& "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" --headless=new --hide-scrollbars --window-size=1200,630 --virtual-time-budget=8000 --screenshot="$PWD\public\og-image.png" "http://localhost:5173/booth/#/og"
```

## Deploy

Setiap push ke branch `main` otomatis di-build dan di-deploy ke GitHub Pages lewat `.github/workflows/deploy.yml`. Di pengaturan repo, pilih Settings, Pages, Source: GitHub Actions.

Situs publik ada di [booth.ose.web.id](https://booth.ose.web.id/). Workflow mengambil URL dan base path dari pengaturan GitHub Pages. Jika domain frontend berubah, sesuaikan `ALLOWED_ORIGINS` di `worker/wrangler.toml` dan deploy ulang Worker agar undangan berfungsi.
