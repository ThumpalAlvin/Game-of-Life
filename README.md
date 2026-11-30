# Game of Life — AI Roadmap Planner & Good Habits Dashboard

Aplikasi web **Personal Gamification, Good Habits Builder & Long-Term AI Roadmap Planner (Game of Life)** yang dibangun menggunakan **React (Vite)**, **Tailwind CSS**, **Gemini AI**, dan **pdfjs-dist** dengan penyimpanan penuh di `localStorage` (tanpa backend).

## Fitur Utama

1. **Clean Top Navbar & Pop-up Gemini API Key**
   - Navigasi bersih dengan 3 tab utama: **🏠 Dashboard**, **🗺️ Smart Roadmap & Planner**, dan **🌱 Kebiasaan (Good Habits)**.
   - Tombol **🔑 AI Key** di Navbar membuka jendela pop-up untuk menyimpan **Gemini API Key** di `localStorage` browser secara aman.

2. **Gemini AI Concrete Curriculum & Unlimited Duration (3–5+ Bulan Tanpa Limit)** (`src/components/SmartRoadmapPlanner.jsx`)
   - Menggunakan Gemini AI (`gemini-3.8-flash` / `gemini-2.5-flash`) untuk menyusun langkah belajar yang **konkret, spesifik, dan memiliki indikator angka terukur (`Target Terukur / KPI`)** baik pada setiap fase Anak Tangga (Milestones) maupun setiap Misi Harian.
   - **Tanpa Batas Durasi Maksimum**: Mendukung jadwal jangka panjang seperti **3 Bulan (90 Hari)**, **4 Bulan (120 Hari)**, **5 Bulan (150 Hari)**, **6 Bulan (180 Hari)**, atau jumlah hari bebas sesuai keinginan pengguna.
   - Mendukung upload silabus `.pdf` (ekstraksi teks di browser dengan `pdfjs-dist`), pemilihan hari belajar aktif (`Senin–Minggu`), perlindungan **Rest / Recovery Day**, serta **Safe Local Fallback** (0 token) jika tanpa API key.

3. **Fitur Kebiasaan Baik (Good Habits Builder)** (`src/components/GoodHabitsSection.jsx`)
   - Membangun rutinitas positif harian dengan target terukur, bobot XP, **Streak per Kebiasaan**, dan **Rekor Streak Tertinggi**.
   - Dilengkapi tombol **✨ Saran Kebiasaan AI** yang menggunakan Gemini AI untuk merekomendasikan kebiasaan harian konkret yang selaras dengan Tujuan Akhir pengguna.

4. **Core Gamification Dashboard**
   - **End Goal Card** (`src/components/EndGoalCard.jsx`): Menampilkan dan mengedit 1 Tujuan Akhir aktif.
   - **Player Stats & Daily Strike** (`src/components/PlayerStatsSection.jsx`): Perhitungan Level otomatis setiap kelipatan `100 XP`, visual progress bar XP, dan penghitung **Daily Strike**.
   - **Daily Quests List** (`src/components/DailyQuestsSection.jsx`): Daftar misi harian lengkap dengan target terukur (`🎯`), estimasi menit (`⏱️`), bobot XP (`⚡`), form tambah misi spesifik, dan tombol pindah ke hari berikutnya.

## Cara Menjalankan Proyek

### Opsi 1: Langsung Buka di Browser (Tanpa Install Node.js)
Klik 2x file [`buka-aplikasi.html`](./buka-aplikasi.html) untuk langsung menjalankan aplikasi di browser.

### Opsi 2: Server Development Vite
```bash
npm install
npm run dev
```
