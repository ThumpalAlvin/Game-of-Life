# Game of Life — Personal Gamification & Smart Roadmap Planner

Aplikasi web **Personal Gamification Dashboard & Smart Study Roadmap Planner (Game of Life)** yang dibangun menggunakan **React (Vite)**, **Tailwind CSS**, dan **pdfjs-dist** dengan penyimpanan penuh di `localStorage` (tanpa backend).

## Fitur Utama

### Tahap 1: Core Gamification Dashboard
1. **End Goal Section** (`src/components/EndGoalCard.jsx`)
   - Menampilkan dan mengedit **1 Tujuan Akhir aktif** beserta kategori fokus dan catatan motivasi/strategi.
2. **Player Stats & Daily Strike** (`src/components/PlayerStatsSection.jsx`)
   - **Level & XP**: Naik 1 Level setiap kelipatan **100 XP** (`0–99 XP = Level 1`, `100–199 XP = Level 2`, dst.) dilengkapi visual progress bar XP.
   - **Daily Strike (Streak Harian)**: Bertambah `+1` saat misi pertama hari ini diselesaikan, dan kembali ke `0` jika terlewat lebih dari 1 hari aktif tanpa aktivitas.
3. **Daily Quests List** (`src/components/DailyQuestsSection.jsx`)
   - Daftar misi harian lengkap dengan **estimasi menit** (`⏱️ Menit`) dan **bobot XP** (`⚡ +XP`).
4. **Dev / Testing Controls** (`src/components/DevTestingControls.jsx`)
   - Form tambah misi manual sementara, simulasi hari berikutnya (`+1 Hari` dan `+2 Hari`), serta konfirmasi aman sebelum reset `localStorage`.

### Tahap 2: Smart Roadmap, Time & Duration Planner
1. **Form Setup Tujuan, PDF & Jadwal Waktu** (`src/components/SmartRoadmapPlanner.jsx`)
   - Input **Tujuan Akhir (`endGoal`)**, upload file **`.pdf`** (ekstraksi teks langsung di browser menggunakan `pdfjs-dist`), checklist **Hari Aktif Belajar (Senin–Minggu)**, pilihan **Target Durasi Belajar per Hari** (`30`, `45`, `60`, `90`, `120` menit), dan input **Durasi Total Hari (`durationDays`)** dengan tombol **Sarankan Durasi Otomatis**.
2. **Estimasi Durasi & One-Shot Generator (Hemat Token)**
   - Membaca API key secara opsional dari `.env` (`VITE_GEMINI_API_KEY`) atau pengaturan lokal di `localStorage` browser (tidak pernah di-*hardcode* dan tidak pernah memanggil API otomatis saat *reload* atau ganti hari).
   - Menghasilkan sekaligus urutan **Anak Tangga (`milestones`)** beserta rentang hari (`Hari X–Y`) dan **misi harian spesifik** untuk seluruh hari aktif dalam 1x proses *generate*, lalu menyimpannya di `localStorage` mulai dari `currentDay = 1`.
3. **Integrasi Dashboard, Rest / Recovery Day & Navigasi Hari**
   - Misi milik `currentDay` otomatis tampil di daftar **Daily Quests** utama.
   - Jika `currentDay` jatuh pada hari non-aktif, hari tersebut ditandai sebagai **Rest / Recovery Day** (dilengkapi misi ringan opsional dan perlindungan **Streak Aman** saat lanjut ke hari berikutnya).
   - Dilengkapi daftar Anak Tangga (Milestones), **Pratinjau Jadwal Hari Berikutnya**, tombol **Maju ke Hari Berikutnya** (0 pemanggilan API), dan dialog **Konfirmasi Aman** sebelum reset/generate ulang.
4. **Fallback Aman (Tanpa Token / PDF Kosong)**
   - Jika PDF kosong/berupa gambar atau pengguna tidak memakai API key, aplikasi menghitung estimasi durasi secara lokal, mengizinkan edit/tambah milestone manual, dan mendistribusikan misi harian secara otomatis ke seluruh hari aktif.

## Arsitektur Modul (`src/utils/`)

- [`src/utils/gamification.js`](./src/utils/gamification.js) — Perhitungan XP, Level, Daily Strike, perlindungan Rest Day, sinkronisasi `currentDay` Roadmap, dan `localStorage`.
- [`src/utils/pdfParser.js`](./src/utils/pdfParser.js) — Ekstraksi teks PDF di sisi klien menggunakan `pdfjs-dist` beserta deteksi PDF kosong/diagram.
- [`src/utils/durationEstimator.js`](./src/utils/durationEstimator.js) — Kalkulator estimasi durasi hari kalender, hari belajar aktif, dan hari istirahat.
- [`src/utils/roadmapGenerator.js`](./src/utils/roadmapGenerator.js) — Generator jadwal One-Shot (API opsional) & Safe Local Fallback Generator (0 token).

## Cara Menjalankan Proyek

### Opsi 1: Langsung Buka di Browser (Tanpa Install Node.js)
Klik 2x file [`buka-aplikasi.html`](./buka-aplikasi.html) untuk langsung menjalankan aplikasi di browser.

### Opsi 2: Server Development Vite
```bash
npm install
npm run dev
```
