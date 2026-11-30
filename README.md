# Game of Life — AI Roadmap Planner, Expandable Quests & Good Habits

Aplikasi **Personal Gamification, Good Habits Builder & Expandable AI Roadmap Planner (Game of Life)** yang telah dioptimalkan 
---

## Cara Install

### Cara 1: Install Langsung sebagai Aplikasi Android (PWA Fullscreen via Chrome) ⭐ *(Paling Praktis)*
1. Buka **Google Chrome** di **Poco X6 Pro** atau **Xiaomi Pad 8** kamu, lalu kunjungi:
   🔗 **[https://thumpalalvin.github.io/Game-of-Life/](https://thumpalalvin.github.io/Game-of-Life/)**
2. Ketuk tombol hijau **`📥 Install App`** di pojok kanan atas aplikasi (atau ketuk menu **Titik Tiga `⋮` Chrome** &rarr; pilih **"Install aplikasi" / "Tambahkan ke Layar Utama"**).
3. Ikon aplikasi **Game of Life** akan muncul di layar utama (*Home Screen*) Poco X6 Pro & Xiaomi Pad 8 kamu dan berjalan **Fullscreen tanpa address bar browser** seperti aplikasi Android native!

### Cara 2: Cross-Device Sync & Backup (`🔄 Sync Progress`)
Untuk menyinkronkan progress (`totalXp`, `level`, `dailyStrike`, `currentDay`, `roadmap`, `habits`, dan status misi/sub-langkah) di **Laptop**, **Xiaomi Pad 8**, dan **Poco X6 Pro**:

1. **Export & Import JSON Lokal (Wajib Ada — 0 Token & 0 Cloud)**:
   - Buka tombol **`🔄 Sync Progress`** di Navbar atau Bottom Bar.
   - Klik **`Export Progress (.json)`** untuk mengunduh file state lengkap (atau salin JSON ke clipboard).
   - Di perangkat tujuan, klik **`Import Progress (.json)`** (atau tempel JSON manual). Sistem akan memvalidasi format data (`validateAndParseProgressJson`) dan menampilkan **Konfirmasi Sebelum Menimpa Data** lengkap dengan perbandingan ringkasan lokal vs file masuk serta peringatan otomatis jika `updatedAt` lokal lebih baru.
2. **Opsi Cloud Sync Ringan (Firebase Realtime DB / Supabase REST)**:
   - Mendukung konfigurasi via `.env` (`VITE_SYNC_PROFILE_ID`, `VITE_FIREBASE_DB_URL`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) atau pengaturan lokal di browser tanpa meng-hardcode kredensial/API key di kode.
   - Menyinkronkan state berdasarkan **Profile ID** dan membandingkan timestamp pembaruan terakhir (`updatedAt`) agar data lama tidak menimpa data yang lebih baru.
   - **Terkontrol & Hemat Kuota**: Tidak ada polling background terus-menerus; sinkronisasi hanya berjalan saat menekan tombol **`Sync Progress`** (atau opsional 1x saat halaman dibuka) dengan `localStorage` sebagai cache utama.

### Cara 3: Build Native Android `.APK` dengan Capacitor (Opsional)
Proyek ini sudah dilengkapi [`capacitor.config.json`](./capacitor.config.json) (`appId: com.thumpalalvin.gameoflife`):
```bash
npm install
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap add android
npx cap sync android
npx cap open android
```
