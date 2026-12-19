# Booth: Spesifikasi v1

Status: **disetujui** (revisi 3, 17 Desember 2026).
Semua poin konfirmasi, termasuk bagian 15, sudah disetujui. Perubahan berikutnya dicatat dengan revisi baru.

---

## 1. Ringkasan

Booth adalah website photobooth yang bisa dipakai sendiri atau **berdua dari jarak jauh**.

User membuka landing page, menekan "Mulai Sekarang", lalu masuk ke ruangan dengan kamera aktif. Dari situ user bisa langsung foto sendiri, atau mengundang satu teman lewat link. Berdua, mereka bisa mengobrol lewat video call, mengambil foto, dan menghias hasilnya bersama secara real-time.

- Tidak ada database dan tidak ada akun.
- Foto, video, suara, dan desain dikirim **langsung antar dua perangkat** dengan **enkripsi end-to-end**. Tidak ada yang disimpan di server.
- Ada satu **server kecil (Cloudflare Worker)** yang hanya bertugas mempertemukan dua browser dan tidak bisa membaca isi sesi. Detailnya di bagian 12.
- Alamat: `https://booth.ose.web.id/`

## 2. Teknologi dan hosting

| Bagian | Pilihan |
|---|---|
| Build tool | Vite 8 |
| Framework | Vue 3.5 + TypeScript |
| Routing | Vue Router, mode hash |
| Styling | Tailwind CSS 4 (plugin `@tailwindcss/vite`) |
| Editor dekorasi | Konva.js lewat `vue-konva` |
| Video call dan kirim data | WebRTC bawaan browser |
| Sinkron desain real-time | Yjs (dokumen bersama dan undo per orang) |
| Enkripsi pesan penyambungan | Web Crypto API bawaan browser (AES-GCM) |
| Server perantara | Cloudflare Worker + Durable Objects |
| Relay jaringan (TURN) | Cloudflare Realtime TURN |
| Ikon | Lucide. **Tidak ada emoji** di seluruh aplikasi |
| Font | 6 font disimpan di dalam aplikasi (Fontsource), tanpa request ke Google Fonts |
| Hosting frontend | GitHub Pages, repo `booth` di organisasi OSE, deploy otomatis lewat GitHub Actions setiap push ke `main` |

Workflow deploy mengambil base path dari GitHub Pages. Domain `booth.ose.web.id` memakai `/`. Build lokal memakai `/booth/` secara default.

## 3. Halaman dan alur

| Alamat | Halaman |
|---|---|
| `/#/` | Landing page |
| `/#/r/<kode>/<kunci>` | Ruangan. Semua langkah photobooth berlangsung di sini |

`<kode>` dipakai server untuk menemukan ruangan. `<kunci>` adalah kunci rahasia yang tidak pernah dikirim ke server (lihat bagian 12.1).

Alur di dalam ruangan:

1. **Lobby**: kamera aktif, undang teman (opsional)
2. **Pilih layout**
3. **Sesi foto**
4. **Review dan retake**
5. **Dekorasi**
6. **Download**

- Saat berdua, kedua layar selalu berada di langkah yang sama. Kalau satu orang pindah langkah, layar temannya ikut pindah.
- Dari Dekorasi bisa kembali ke Review tanpa kehilangan dekorasi.
- Ganti layout setelah foto diambil akan menghapus foto. Sebelumnya muncul konfirmasi "Foto akan hilang".

## 4. Landing page

Urutan bagian:

1. **Hero**: judul, satu kalimat penjelasan, dan satu tombol **"Mulai Sekarang"**. Tombol ini membuat ruangan baru dan membuka Lobby.
2. **Cara kerja**: 3 langkah: mulai dan undang teman, foto bersama, hias bareng lalu download.
3. **Fitur**: 5 layout, foto jarak jauh dengan video call, tema dan stiker, teks bebas, upload frame sendiri.
4. **Contoh hasil**: ilustrasi (bukan foto asli), digambar dengan tema dan layout yang sama dengan aplikasi.
5. **Keamanan dan privasi**: ringkasan bagian 12.
6. **Footer**: nama OSE dan link GitHub.

Saat link dibagikan (WhatsApp dan lainnya), tampil judul, deskripsi singkat, dan gambar pratinjau 1200 × 630 px dari ilustrasi.

## 5. Ruangan, undangan, dan video call

### 5.1 Lobby

Tampilan untuk pembuat sesi:
- Preview kamera sendiri.
- Tombol **"Undang Teman"**: membuka share sheet di HP, atau menyalin link di laptop (dengan pesan "Link disalin").
- Status "Menunggu teman..." atau "Teman sudah bergabung". Setelah teman bergabung, videonya tampil.
- Tombol **Mute**.
- Tombol **"Lanjut"** ke Pilih Layout. Bisa ditekan walaupun teman belum bergabung. Teman tetap bisa bergabung kapan saja selama sesi masih berjalan.

Tampilan untuk teman yang membuka link:
- Langsung masuk ke halaman ruangan, tidak melewati landing page.
- Tulisan "Kamu diundang ke Booth", preview kamera sendiri, dan tombol **"Gabung"**.
- Setelah menekan "Gabung", teman menunggu dengan status "Menunggu izin dari pembuat sesi...".

Izin masuk:
- Setiap orang yang membuka link harus diizinkan dulu oleh pembuat sesi. Pembuat sesi melihat pemberitahuan dengan tombol **"Izinkan"** dan **"Tolak"**. Video, suara, dan data baru tersambung setelah "Izinkan" ditekan, jadi kedua orang tidak saling melihat sebelum itu.
- Teman yang sudah pernah diizinkan bisa masuk lagi tanpa izin ulang selama tab browsernya sama.

Izin kamera dan mikrofon diminta di Lobby. Kalau mikrofon ditolak, user tetap bisa lanjut tanpa suara.

Kalau server perantara tidak bisa dihubungi, foto sendiri tetap bisa dilakukan. Tombol "Undang Teman" dinonaktifkan dengan pesan yang menjelaskan alasannya.

### 5.2 Peran

- **Pembuat sesi**: orang yang menekan "Mulai Sekarang". Sesi hidup selama pembuat sesi masih ada (lihat 5.4).
- **Yang difoto**: satu orang yang kameranya dipakai untuk mengambil foto. Defaultnya pembuat sesi.
- Tombol **"Tukar"** memindahkan peran yang difoto ke orang lain. Tombol ini tersedia sebelum foto pertama diambil, dan juga kapan saja selama orang yang difoto sedang tidak ada di ruangan.
- Di luar itu, **kedua orang punya kendali yang sama**: memilih layout, menekan "Ambil Foto", retake, mendekor, download, dan "Mulai Lagi".
- Pilihan layout tersinkron. Kalau keduanya memilih, pilihan terakhir yang berlaku.

### 5.3 Video call

- Saat berdua, keduanya saling melihat video dan **mendengar suara** satu sama lain sepanjang sesi, dari Lobby sampai Download.
- Peredam gema dan peredam bising mikrofon aktif.
- Setiap orang punya tombol **Mute** untuk mikrofonnya sendiri. Kalau teman sedang mute, ada tanda di videonya.
- Tombol Mute, video kecil teman, dan elemen tampilan lainnya **tidak pernah masuk ke foto**. Foto diambil langsung dari kamera, bukan dari tangkapan layar.

### 5.4 Aturan sesi

- Sesi hanya bisa dibuat lewat tombol "Mulai Sekarang". Link sesi yang sudah berakhir atau tidak dikenal menampilkan pesan "Sesi tidak ditemukan atau sudah berakhir".
- Sesi **tetap berjalan selama pembuat sesi belum menutup halaman atau mengakhiri sesi**.
- Pembuat sesi punya tombol **"Akhiri Sesi"** (dengan konfirmasi). Teman punya tombol **"Keluar"**.
- Teman yang keluar atau terputus bisa **masuk lagi lewat link yang sama** selama sesi masih berjalan, dan langsung menerima foto serta desain terbaru.
- Kalau yang difoto adalah teman dan ia keluar, pembuat sesi bisa menunggunya masuk lagi atau menekan "Tukar" supaya dirinya yang difoto.
- Kalau koneksi pembuat sesi terputus tanpa sengaja (refresh atau sinyal hilang), sesi ditahan **10 menit**. Kalau pembuat sesi kembali dalam waktu itu, sesi berlanjut dan foto serta desain diambil kembali dari teman. Kalau tidak, sesi berakhir.
- Teman yang sudah diizinkan tidak perlu diizinkan ulang saat salah satu me-refresh di tab yang sama. Teman yang me-refresh cukup menekan Gabung lagi; kalau pembuat yang me-refresh, teman tersambung lagi dengan sendirinya.
- Saat sesi berakhir, teman masih bisa men-download hasil terakhir yang ada di perangkatnya sebelum kembali ke beranda.
- Maksimal **2 orang**. Batas ini dijaga oleh server perantara. Orang ketiga melihat pesan **"Sesi ini sudah berisi 2 orang"**.
- Kode ruangan berupa 16 karakter acak, dan kunci rahasia 128-bit, jadi link sulit ditebak.

## 6. Layout

Semua layout lebarnya 1200 px. Jarak tepi atas, kiri, dan kanan 60 px, jarak antar foto 30 px. Sisa ruang di bagian bawah disebut **area bawah** dan selalu diisi hiasan tema.

### 6.1 Ukuran

| Layout | Ukuran hasil (px) | Ukuran tiap foto (px) | Rasio foto | Area bawah |
|---|---|---|---|---|
| Strip 3 | 1200 × 3000 | 1080 × 810 | 4:3 | 450 px |
| Strip 4 | 1200 × 3840 | 1080 × 810 | 4:3 | 450 px |
| Grid 2×2 | 1200 × 1500 | 525 × 525 | 1:1 | 360 px |
| Grid 2×3 | 1200 × 1800 | 525 × 420 | 5:4 | 420 px |
| Polaroid | 1200 × 1500 | 1080 × 1080 | 1:1 | 360 px |

### 6.2 Posisi tiap foto (acuan untuk template frame)

Koordinat (x, y) adalah titik kiri atas tiap kotak foto. Urutan foto: kiri ke kanan, lalu atas ke bawah.

| Layout | Foto 1 | Foto 2 | Foto 3 | Foto 4 | Foto 5 | Foto 6 | Area bawah (y) |
|---|---|---|---|---|---|---|---|
| Strip 3 | (60, 60) | (60, 900) | (60, 1740) | - | - | - | 2550 sampai 3000 |
| Strip 4 | (60, 60) | (60, 900) | (60, 1740) | (60, 2580) | - | - | 3390 sampai 3840 |
| Grid 2×2 | (60, 60) | (615, 60) | (60, 615) | (615, 615) | - | - | 1140 sampai 1500 |
| Grid 2×3 | (60, 60) | (615, 60) | (60, 510) | (615, 510) | (60, 960) | (615, 960) | 1380 sampai 1800 |
| Polaroid | (60, 60) | - | - | - | - | - | 1140 sampai 1500 |

Tabel ini menjadi satu-satunya acuan. Kode layout, template download, dan pengecekan frame upload semuanya mengambil angka dari data yang sama.

### 6.3 Crop

- Gambar dari kamera di-crop di bagian tengah supaya pas dengan rasio kotak foto.
- Preview kamera menampilkan **panduan crop** sesuai rasio kotak. Bagian yang terpotong ditampilkan lebih gelap, jadi yang tersimpan sama dengan yang terlihat.

## 7. Sesi foto

Saat berdua, kedua layar menampilkan dua panel berdampingan dengan susunan yang sama seperti hasil foto: pembuat sesi di kiri, teman di kanan. Setiap panel diberi label ("Kamu" atau "Teman"), panduan crop untuk setengah lebar slot, countdown, dan efek kilat. Setiap sisi dicerminkan kalau orangnya memakai kamera depan, sama di kedua layar dan di hasil foto, siapa pun yang mengambil foto. Status cermin tiap orang dibagi lewat meta Yjs.

Saat sendirian, kamera sendiri tampil besar, dicerminkan, dengan panduan crop.

Di kedua layar:
- Judul **"Foto X dari N"**, tombol besar **"Ambil Foto"**, dan tombol Mute.
- Tombol **Ganti Kamera** (depan atau belakang) untuk yang difoto. Hanya muncul kalau perangkatnya punya lebih dari satu kamera.

Saat salah satu orang menekan "Ambil Foto":
1. Countdown **3, 2, 1** tampil bersamaan di kedua layar, masing-masing dengan **bunyi beep** (dibuat dengan Web Audio API, tanpa file audio). Kalau yang menekan adalah teman, muncul keterangan "Dimulai oleh teman".
2. Selama countdown, tombol "Ambil Foto" dinonaktifkan di kedua layar. Kalau keduanya menekan hampir bersamaan, tekanan yang pertama sampai yang dipakai.
3. Foto diambil **di perangkat orang yang difoto, dengan resolusi penuh kamera**, disertai efek kilat putih di kedua layar. Kalau berdua, foto **menggabungkan kedua kamera berdampingan** dalam satu slot yang sama: host di kiri, teman di kanan, masing-masing setengah lebar slot. Video teman diambil dari yang sudah diterima lewat WebRTC, jadi teman tidak perlu mengirim apa pun. Kalau video teman belum siap saat itu, foto hanya dari kamera yang difoto.
4. Foto dikirim ke teman, lalu muncul sebagai thumbnail di kedua layar.
5. Aplikasi menunggu tombol ditekan lagi untuk foto berikutnya.

Aturan lain:
- Countdown selalu 3 detik.
- Hasil foto kamera depan dicerminkan sama seperti preview. Kamera belakang tidak dicerminkan.
- Setelah foto terakhir, kedua layar otomatis pindah ke Review.
- Saat sendirian, alurnya sama tanpa video teman.
- Saat sendirian, kamera dimatikan di luar Lobby dan Sesi Foto supaya hemat baterai. Saat berdua, kamera tetap aktif untuk video call.

## 8. Review dan retake

- Kedua layar menampilkan semua foto sesuai urutan di layout.
- Siapa pun bisa tap salah satu foto lalu memilih **"Ambil Ulang"**. Kamera orang yang difoto terbuka hanya untuk foto itu (judul: "Ambil ulang foto 2"), dengan countdown dan beep yang sama. Setelah selesai, kembali ke Review.
- Tombol **"Lanjut ke Dekorasi"**.

## 9. Dekorasi

Dekorasi berupa editor kecil berbasis Konva. Kanvas ditampilkan dalam skala yang muat di layar. Saat export, hasilnya tetap berukuran penuh sesuai tabel 6.1.

### 9.1 Mendekor bersama

- Kedua orang melihat kanvas yang sama. Setiap perubahan langsung muncul di kedua layar.
- Elemen yang sedang dipilih teman ditandai garis warna dengan label "Teman".
- Elemen yang sedang dipilih, digeser, atau diedit teman **dikunci sementara**: tidak bisa dipilih, digeser, diedit, atau dihapus dari layar sendiri. Kunci lepas saat teman melepas pilihannya atau terputus.
- Pilihan tema dan filter berlaku untuk keduanya.
- File upload (latar, stiker, frame) otomatis dikirim ke teman.
- **Undo/redo per orang**: masing-masing hanya membatalkan perubahannya sendiri.

### 9.2 Urutan lapisan (dari bawah ke atas)

1. **Latar**: dari tema, atau gambar upload user
2. **Foto**: sudah diberi filter
3. **Hiasan tema** atau **frame berlubang** upload user
4. **Stiker**: bawaan dan upload
5. **Teks**

Di antara sesama stiker atau sesama teks, elemen yang ditambahkan terakhir berada paling atas.

### 9.3 Tema bawaan

Tema terdiri dari latar yang digambar kode dan hiasan SVG. Setiap tema otomatis menyesuaikan kelima layout.

| Tema | Gambaran |
|---|---|
| Klasik Putih (default) | Latar putih bersih, hiasan garis tipis minimal |
| Hitam Elegan | Latar hitam dengan aksen emas |
| Pink Polkadot | Latar pink lembut dengan titik-titik putih |
| Sakura | Latar pink muda, bunga sakura di sudut |
| Retro Film | Latar hitam dengan lubang pita film di sisi kiri dan kanan, paling cocok untuk strip |
| Pastel Bintang | Gradasi pastel dengan bintang dan kilau |

### 9.4 Filter

- Pilihan: **Normal** (default), **Hitam Putih**, **Sepia**, **Vintage**, **Warm**, **Cool**, **Cerah**.
- Filter berlaku untuk **semua foto sekaligus**.
- Setiap pilihan filter menampilkan pratinjau kecil dari foto pertama.

### 9.5 Stiker bawaan

Sekitar 20 stiker SVG bergaya flat dan minimalis. Warnanya tetap (tidak bisa diganti) di versi ini.

| Kelompok | Isi |
|---|---|
| Bentuk | hati, bintang, kilau, lingkaran, awan |
| Aksesoris | kacamata, mahkota, pita, topi pesta, kumis |
| Alam | bunga, daun, matahari, pelangi |
| Doodle | panah melengkung, coretan, garis bergelombang |
| Balon kata | balon kosong, "Hai!", "Wow!" |

Stiker yang baru ditambahkan muncul di tengah kanvas.

### 9.6 Teks

- Tombol **"Tambah Teks"** membuat text box baru di area bawah dengan tulisan contoh.
- Teks bersifat opsional, **bisa lebih dari satu**, dan **bisa ditaruh di mana saja**, termasuk di atas foto.
- Teks bisa digeser, diubah ukurannya, dan diputar lewat titik pegangan, seperti text box di Canva.
- Isi teks diubah dengan tap dua kali. Escape atau klik di luar menutup editor, dan tulisannya tetap disimpan (bisa dibatalkan dengan Undo).
- Di kanvas, Escape melepas pilihan elemen.
- Pengaturan teks: font, warna, dan perataan (kiri, tengah, kanan).
- Pilihan font (default Poppins):
  1. Poppins
  2. Playfair Display
  3. Pacifico
  4. Dancing Script
  5. Caveat
  6. Bebas Neue

### 9.7 Upload milik user

- Semua file upload diproses di browser, lalu dikirim langsung ke teman kalau sedang berdua.
- Format yang diterima hanya **JPG, PNG, dan WebP**. Ukuran file maksimal **10 MB**. Gambar yang sangat besar diperkecil otomatis sebelum dipakai.

**a) Gambar latar** (JPG, PNG, WebP)
Gambar mengisi seluruh kanvas (crop tengah) dan menggantikan latar tema. Hiasan tema tetap tampil.

**b) Stiker sendiri** (PNG transparan, JPG, WebP)
Diperlakukan sama seperti stiker bawaan.

**c) Frame berlubang** (PNG)
- Sebelum upload, aplikasi menampilkan peringatan ukuran yang benar. Contoh: "Frame untuk Strip 4 harus berukuran 1200 × 3840 px, format PNG, dengan lubang transparan."
- Tombol **"Download Template"** per layout. Template dibuat langsung oleh aplikasi dengan ukuran sesuai tabel 6.1, lubang foto ditandai sesuai tabel 6.2, dan area bawah ditandai.
- Pengecekan saat upload:

| Kondisi | Tindakan |
|---|---|
| Ukuran tepat | Langsung dipakai |
| Ukuran beda, rasio sama | Diskalakan otomatis |
| Rasio beda | Ditolak, dengan pesan ukuran yang benar |
| Lubang tidak transparan (dicek di titik tengah tiap lubang) | Peringatan bahwa foto akan tertutup. User tetap boleh lanjut |

- Frame berlubang menggantikan hiasan tema. Latar tema tetap ada di belakangnya.

### 9.8 Operasi editor

Untuk stiker dan teks: pilih (tap), geser, ubah ukuran, putar, hapus, **duplikat**, serta **undo/redo**.

## 10. Download

- Kedua orang bisa men-download. Hasilnya identik.
- Yang di-download hanya **hasil gabungan**, dalam ukuran penuh sesuai tabel 6.1, format **JPG kualitas 92%**.
- Nama file: `booth-YYYYMMDD-HHmmss.jpg`, misalnya `booth-20261217-143005.jpg`.
- Di HP, tombol Download membuka **share sheet** (kalau tersedia), supaya bisa langsung "Simpan ke Foto". Di laptop, file langsung ter-download.
- Kalau hasil belum di-download, muncul peringatan saat menutup atau me-refresh halaman.
- Tombol **"Mulai Lagi"** berlaku untuk keduanya setelah konfirmasi. Kedua layar kembali ke Pilih Layout di sesi yang sama, jadi teman tidak perlu diundang ulang.

## 11. Tampilan aplikasi

- Gaya **minimalis modern**, dasar putih dengan aksen lavender lembut.
- Tanpa mode gelap untuk versi ini.
- Antarmuka hanya dalam **Bahasa Indonesia**.
- Dirancang untuk HP lebih dulu (mobile-first), tetap nyaman di laptop.
- Font antarmuka: Poppins (sudah termasuk dalam 6 font, jadi tidak menambah ukuran aplikasi).
- Ikon: Lucide. Tidak ada emoji di tombol, label, maupun pesan.

### 11.1 Palet warna

| Peran | Warna |
|---|---|
| Latar | `#FFFFFF` |
| Permukaan (kartu, panel) | `#F7F6FB` |
| Garis | `#E7E5F0` |
| Teks utama | `#1E1B2E` |
| Teks sekunder | `#6B6880` |
| Aksen lembut (sorotan, pilihan aktif) | `#EFEBFF` |
| Aksen garis (border pilihan, fokus) | `#C9BFFA` |
| Aksen utama (tombol, teks putih) | `#6D5BD0` |
| Aksen saat disentuh atau hover | `#5B49BD` |
| Error | `#DC2626` |

Alasan memilih lavender:
- Cukup berbeda dari putih tanpa bertabrakan dengan warna tema dan warna kulit di foto. Peach dan pink terlalu dekat dengan warna kulit, sedangkan biru terlalu umum.
- Tombol memakai `#6D5BD0`, bukan `#8B5CF6` yang sempat diusulkan. Teks putih di atas `#8B5CF6` kontrasnya hanya sekitar 4,2:1, di bawah standar WCAG AA (4,5:1). Di atas `#6D5BD0` kontrasnya sekitar 5,2:1, jadi lolos.
- Semua warna disimpan sebagai token Tailwind, jadi mudah diganti kalau nanti ingin warna lain.

## 12. Keamanan dan privasi

### 12.1 Enkripsi end-to-end

Tujuannya: **hanya dua orang yang memegang link** yang bisa melihat isi sesi. Cloudflare (Worker dan TURN) maupun GitHub tidak bisa.

Caranya:
1. Link undangan berisi dua bagian: kode ruangan dan **kunci rahasia**, misalnya `https://booth.ose.web.id/#/r/<kode>/<kunci>`.
2. Semua yang berada setelah tanda `#` **tidak pernah dikirim browser ke server mana pun**. Jadi kunci rahasia hanya ada di perangkat pembuat sesi, perangkat teman, dan di chat tempat link dibagikan.
3. Pesan penyambungan antar browser **dienkripsi dengan kunci rahasia itu** sebelum lewat server perantara. Server hanya meneruskan data acak yang tidak bisa dibaca maupun diubah. Pesan yang sudah diubah akan ditolak oleh browser.
4. Foto, video, suara, dan desain dienkripsi oleh WebRTC dengan kunci yang dibuat oleh kedua browser sendiri. Sidik kunci WebRTC ini ikut dikirim di pesan penyambungan yang terenkripsi tadi. Akibatnya, server tidak bisa diam-diam menyusup di tengah.
5. Saat sambungan langsung gagal dan data lewat relay TURN, data tetap terenkripsi dari ujung ke ujung. Relay hanya meneruskan, tidak bisa membuka.

Batasan yang perlu diketahui:
- Siapa pun yang memegang link bisa mencoba bergabung. Link sebaiknya hanya dibagikan ke teman yang dituju. Sebagai pengaman tambahan, pembuat sesi harus mengizinkan setiap orang yang masuk (bagian 5.1).
- Seperti semua aplikasi web, keamanan juga bergantung pada kode aplikasi yang disajikan GitHub Pages. Repo harus dilindungi (lihat bagian 17).
- Kedua perangkat bisa melihat alamat IP satu sama lain. Ini sifat bawaan WebRTC.

### 12.2 Langkah keamanan lain

- Seluruh koneksi memakai HTTPS. Tidak ada script dari pihak ketiga, dan halaman memakai Content Security Policy.
- File upload dicek dari **isinya**, bukan hanya nama atau ekstensinya. SVG dari user tidak diterima karena bisa berisi script.
- Semua data yang datang dari teman dicek format dan ukurannya sebelum dipakai. Data yang rusak atau mencurigakan ditolak.
- Teks digambar ke kanvas, bukan dimasukkan sebagai HTML, jadi tidak bisa dipakai untuk menyisipkan script.
- Server perantara hanya menerima koneksi dari alamat resmi aplikasi, membatasi ukuran pesan, membatasi jumlah koneksi per alamat IP, dan mengecek format kode ruangan.
- Kredensial TURN berumur pendek dan hanya diberikan ke anggota sesi. TURN key jangka panjang disimpan sebagai secret di Worker, tidak pernah ada di frontend.
- Penanda pembuat sesi disimpan di `sessionStorage` tab pembuat, tidak ditaruh di link.

### 12.3 Privasi

Server perantara (Cloudflare Worker) hanya bertugas:
1. mempertemukan dua browser di ruangan yang sama,
2. menjaga batas 2 orang per ruangan,
3. memberi kredensial sementara untuk relay TURN,
4. menyimpan status sesi (aktif atau berakhir, dan penanda pembuat sesi) selama sesi berjalan. Status ini dihapus saat sesi berakhir.

Server ini **tidak menerima, tidak bisa membaca, dan tidak menyimpan** foto, video, suara, atau desain. Server melihat kode ruangan dan alamat IP, tapi tidak melihat kunci rahasia.

Hal lain:
- Tidak ada database, akun, analytics, maupun tracker.
- Error tidak dikirim ke layanan luar mana pun.
- Font dan semua aset di-host bersama aplikasi.
- Foto hanya ada di memori browser dan hilang setelah sesi berakhir.

## 13. Penanganan error

### 13.1 Prinsip

- **User tidak pernah melihat pesan teknis**, seperti `NotAllowedError`, `ICE failed`, `undefined`, atau stack trace.
- Setiap pesan memakai bahasa sederhana: **apa yang terjadi** dan **apa yang bisa dilakukan**. Pesan tidak menyalahkan user.
- Setiap pesan punya tombol tindakan yang jelas, misalnya "Coba Lagi" atau "Kembali ke Beranda".
- Masalah kecil tampil sebagai notifikasi singkat. Masalah yang menghentikan langkah tampil sebagai kartu pesan di tengah layar.
- Untuk masalah jaringan, aplikasi **mencoba menyambung ulang otomatis** dulu ("Menyambungkan ulang...") sebelum menampilkan error.
- Pembatalan oleh user, misalnya menutup share sheet, bukan error dan tidak memunculkan pesan.
- Kalau satu bagian aplikasi bermasalah (misalnya editor), bagian lain tetap berjalan, dan foto yang sudah diambil tidak hilang.
- Detail teknis hanya ditulis ke console browser saat development.

### 13.2 Daftar pesan

| Situasi | Pesan untuk user | Tombol |
|---|---|---|
| Izin kamera ditolak | Booth butuh izin kamera untuk mengambil foto, disertai langkah singkat sesuai browser | Coba Lagi |
| Izin mikrofon ditolak | Mikrofon tidak aktif. Kamu tetap bisa lanjut, tapi teman tidak bisa mendengar suaramu | Lanjut, Coba Lagi |
| Kamera tidak ditemukan | Kamera tidak ditemukan di perangkat ini | Kembali ke Beranda |
| Kamera sedang dipakai | Kamera sedang dipakai aplikasi lain. Tutup aplikasi itu, lalu coba lagi | Coba Lagi |
| Browser tidak mendukung | Browser ini belum mendukung Booth. Coba buka di Chrome, Safari, Edge, atau Firefox versi terbaru | - |
| Link rusak, tidak dikenal, atau sesi sudah berakhir | Sesi tidak ditemukan atau sudah berakhir | Buat Sesi Baru |
| Sesi penuh | Sesi ini sudah berisi 2 orang | Kembali ke Beranda |
| Koneksi terputus sementara | Koneksi terputus. Menyambungkan ulang... (otomatis) | - |
| Gagal tersambung dengan teman | Tidak bisa tersambung dengan temanmu. Periksa koneksi internet, lalu coba lagi | Coba Lagi |
| Teman keluar atau terputus | Temanmu keluar dari sesi. Ia bisa masuk lagi lewat link yang sama | - |
| Sesi diakhiri pembuat | Pembuat sesi telah mengakhiri sesi | Download Hasil (kalau sudah ada), Kembali ke Beranda |
| Permintaan masuk ditolak | Pembuat sesi tidak mengizinkan kamu bergabung | Kembali ke Beranda |
| Server perantara tidak bisa dihubungi | Fitur undang teman sedang tidak tersedia. Kamu tetap bisa foto sendiri | - |
| Format file tidak didukung | Format file tidak didukung. Gunakan JPG, PNG, atau WebP | - |
| File terlalu besar | Ukuran file maksimal 10 MB | - |
| Ukuran frame salah | Frame untuk (layout) harus berukuran (lebar × tinggi) px | Download Template |
| Gambar gagal terkirim ke teman | Gambar gagal terkirim ke temanmu | Coba Lagi |
| Gagal membuat gambar hasil | Hasil gagal dibuat. Coba lagi, atau tutup aplikasi lain kalau memori perangkat penuh | Coba Lagi |
| Kesalahan tak terduga | Terjadi kesalahan. Coba muat ulang halaman. Disertai kode singkat, misalnya "Kode: K-07" | Muat Ulang |

## 14. Di luar cakupan v1

- Lebih dari 2 orang dalam satu sesi
- Kedua orang dalam satu foto (berdampingan atau digabung)
- Rekam video dan chat teks
- Mode gelap
- Print
- Galeri atau riwayat foto
- GIF dan boomerang
- Download foto satuan
- Ganti warna stiker
- QR code
- Filter berbeda per foto
- Countdown yang bisa diatur
- Layanan pelaporan error

## 15. Keputusan tambahan

Poin-poin berikut muncul dari aturan sesi, keamanan, dan penanganan error, dan sudah disetujui.

| No | Hal | Keputusan |
|---|---|---|
| 1 | Koneksi pembuat sesi terputus tanpa sengaja (refresh atau sinyal hilang) | Sesi ditahan 10 menit. Kalau pembuat sesi kembali dalam 10 menit, sesi berlanjut dan foto serta desain diambil kembali dari teman. Kalau tidak, sesi berakhir. Tombol "Akhiri Sesi" tetap langsung mengakhiri |
| 2 | Teman saat sesi diakhiri | Teman masih bisa men-download hasil terakhir yang ada di perangkatnya sebelum kembali ke beranda |
| 3 | Izin masuk | Setiap orang yang membuka link harus diizinkan dulu oleh pembuat sesi ("Izinkan" atau "Tolak"). Teman yang sudah pernah diizinkan bisa masuk lagi tanpa izin ulang selama tab browsernya sama |
| 4 | Kode singkat di pesan "Kesalahan tak terduga" | Ditampilkan, misalnya "Kode: K-07", supaya mudah dilaporkan tanpa memperlihatkan detail teknis |

## 16. Catatan teknis

### 16.1 Frontend

- **Base path**: semua aset dirujuk lewat `import.meta.env.BASE_URL`, bukan path absolut `/...`, supaya tetap jalan di `/booth/`.
- **MediaStream** disimpan di `shallowRef`, bukan `ref`. Proxy reaktif Vue membuat `video.srcObject` error.
- **Font** dipastikan sudah termuat (`document.fonts.load`) sebelum teks digambar ke kanvas.
- **Export**: stage Konva ditampilkan kecil, lalu diekspor dengan `pixelRatio` supaya hasilnya berukuran penuh. Ukuran terbesar (1200 × 3840, sekitar 4,6 megapiksel) masih aman untuk batas kanvas Safari di iPhone.
- **Data-driven**: layout, tema, filter, stiker, dan font didefinisikan sebagai data TypeScript. Menambah item baru tidak perlu mengubah logika.
- **Satu sumber data**: desain disimpan di dokumen Yjs, dan Konva hanya menggambar dari dokumen itu. Ini berlaku juga saat sendirian, jadi mode sendiri dan berdua memakai kode yang sama.

### 16.2 Koneksi berdua

- Kode ruangan (16 karakter base62) dan kunci rahasia (128-bit, base64url) dibuat di browser dengan `crypto.getRandomValues`.
- Dari kunci rahasia diturunkan kunci AES-GCM (HKDF, Web Crypto API). Semua pesan penyambungan (offer, answer, ICE candidate, izin masuk, dan penanda elemen yang sedang dipilih) dienkripsi dengan kunci ini. Isi kedua DataChannel juga dienkripsi dengan kunci yang sama, di atas enkripsi bawaan WebRTC. Pesan yang gagal didekripsi diabaikan.
- Satu `RTCPeerConnection` untuk video, suara, dan data. Data dikirim lewat dua DataChannel. Setiap pesan dipotong menjadi bagian kecil:
  - `doc` untuk update Yjs. Pesan kendali (pindah langkah, mulai countdown, siapa yang difoto, ambil ulang) ditulis ke dokumen Yjs, jadi ikut lewat channel ini;
  - `file` untuk foto hasil kamera, dengan pengaturan antrean (backpressure).
- Dokumen Yjs berisi langkah aktif, layout, penanda countdown, siapa yang difoto, mirror kamera tiap orang, slot yang sedang diambil ulang, tema, filter, gambar latar dan bingkai upload, serta elemen (stiker dan teks).
- Foto hasil kamera tidak disimpan di Yjs. Foto dikirim lewat channel `file` bersama nomor slotnya. Gambar latar dan bingkai upload disimpan di Yjs sebagai data URL.
- Semua pesan dari teman divalidasi dengan skema (format dan batas ukuran) sebelum diterapkan.
- Elemen yang sedang dipilih teman dikirim sebagai pesan `focus` lewat jalur penyambungan yang terenkripsi, bukan lewat awareness Yjs. Elemen itu terkunci di layar kita sampai teman melepasnya atau koneksinya putus.
- Undo per orang memakai `Y.UndoManager` yang hanya melacak perubahan lokal.
- Countdown: perangkat penekan tombol menulis penanda mulai di dokumen Yjs, dan kedua perangkat memulai countdown saat penanda diterima. Selisihnya sebesar latensi jaringan.
- Kalau koneksi terputus lebih dari 3 detik, pembuat sesi mencoba sambung ulang otomatis (ICE restart). Kalau koneksi dinyatakan gagal, muncul pesan error koneksi.
- Suara teman baru diputar setelah user menekan tombol ("Mulai Sekarang" atau "Gabung"), karena browser memblokir suara otomatis sebelum ada interaksi.
- Mikrofon diminta dengan `echoCancellation`, `noiseSuppression`, dan `autoGainControl` aktif.
- Alamat server perantara diatur lewat variabel `VITE_SIGNAL_URL`.

### 16.3 Server perantara (Cloudflare Worker)

- Satu Durable Object per ruangan, memakai WebSocket dengan mode hibernation supaya hemat biaya.
- Ruangan baru hanya dibuat oleh koneksi pembuat sesi. Koneksi "gabung" ke ruangan yang tidak aktif ditolak dengan status "sesi tidak ditemukan".
- Meneruskan pesan penyambungan yang sudah terenkripsi di antara dua orang, tanpa bisa membacanya. Koneksi ketiga ditolak dengan status "sesi penuh".
- Menyimpan status sesi di storage Durable Object: aktif atau berakhir, hash penanda pembuat sesi, dan batas waktu tunggu 10 menit saat pembuat terputus (memakai alarm Durable Object). Semua dihapus saat sesi berakhir.
- Membuat kredensial TURN sementara (berlaku 1 jam) lewat API Cloudflare Realtime, hanya untuk koneksi yang sudah berada di dalam ruangan.
- Hanya menerima koneksi dari origin `https://booth.ose.web.id`, `https://ose-id.github.io`, dan `https://ose.github.io`, ditambah `http://localhost:5173` dan `http://localhost:4173` untuk development. Daftarnya diatur di `ALLOWED_ORIGINS` pada `worker/wrangler.toml`.
- Satu pesan dibatasi 16 KB. Koneksi baru dibatasi 30 per menit per alamat IP. Hitungannya per isolate Worker, jadi batas ini tidak mutlak.
- Biaya: Durable Objects di paket Free punya kuota 100.000 request per hari. TURN gratis untuk 1.000 GB pertama tiap bulan, setelah itu $0,05 per GB, dan hanya terpakai untuk sesi yang gagal tersambung langsung. Angka ini dicek ulang saat menyiapkan akun.

### 16.4 Penanganan error

- Satu katalog error (`src/lib/errors.ts`) memetakan setiap jenis error ke pesan, tombol tindakan, dan kode singkat. Komponen tidak menulis pesan error sendiri.
- Error dari browser (kamera, WebRTC, file, kanvas) diterjemahkan ke katalog ini di satu tempat.
- Penangkap error global: `app.config.errorHandler`, `window.onerror`, dan `unhandledrejection`, untuk error yang lolos.
- Tiap langkah dibungkus penangkap error sendiri (`onErrorCaptured`), supaya error di satu langkah tidak membuat seluruh halaman kosong.
- Detail teknis hanya di console saat `import.meta.env.DEV`. Di production, user hanya melihat pesan dari katalog.

### 16.5 Pengujian

- Mode berdua diuji dengan dua perangkat di jaringan berbeda sebelum rilis, misalnya laptop di WiFi dan HP di data seluler.
- Setiap pesan di tabel 13.2 dicoba munculkan setidaknya sekali.
- Development lokal: `npm run dev` untuk frontend dan `wrangler dev` untuk Worker.

### 16.6 Scaffolding

Folder `booth/` sudah berisi `docs/SPEC.md`. Generator `create-vue` yang dijalankan di folder tidak kosong bisa menghapus isinya. Karena itu project dibuat dulu di folder sementara, lalu disalin ke sini.

### 16.7 Rencana struktur folder

```
booth/
├── .github/workflows/deploy.yml   # build dan deploy frontend ke GitHub Pages
├── docs/SPEC.md
├── public/                        # gambar pratinjau link, dll.
├── src/
│   ├── App.vue
│   ├── main.ts
│   ├── router.ts                  # #/ dan #/r/:kode/:kunci
│   ├── style.css                  # Tailwind dan token warna
│   ├── views/                     # LandingView, RoomView
│   ├── components/                # Lobby, LayoutPicker, CameraSession, ReviewGrid, DecorEditor, CallControls, ErrorCard, dll.
│   ├── composables/               # useCamera, useCountdown, useBeep, useRoom
│   ├── collab/                    # signaling, crypto, peer (WebRTC), sync (Yjs), fileTransfer
│   ├── data/                      # layouts, themes, filters, stickers, fonts
│   ├── lib/                       # crop, export, frameCheck, template, errors
│   └── assets/                    # stiker SVG, ilustrasi landing page
└── worker/                        # Cloudflare Worker (signaling, status sesi, kredensial TURN)
    ├── src/index.ts
    ├── src/room.ts                # Durable Object per ruangan
    └── wrangler.toml
```

## 17. Persiapan akun (dikerjakan belakangan)

- **GitHub**: buat repo `booth` di organisasi OSE, lalu atur Settings, Pages, Source: GitHub Actions.
- **Keamanan repo**: wajibkan 2FA untuk anggota organisasi OSE, dan aktifkan proteksi branch `main` supaya perubahan kode harus lewat pull request.
- **Cloudflare** (akun gratis): buat TURN key di Cloudflare Realtime, deploy Worker dengan `wrangler`, lalu simpan TURN key sebagai secret Worker.
- Opsional: deploy Worker otomatis dari GitHub Actions dengan secret `CLOUDFLARE_API_TOKEN`.
