# Game of Life — AI Roadmap Planner, Expandable Quests & Good Habits

Aplikasi web **Personal Gamification, Good Habits Builder & Expandable AI Roadmap Planner (Game of Life)** yang dibangun menggunakan **React (Vite)**, **Tailwind CSS**, **Gemini AI**, dan **pdfjs-dist** dengan penyimpanan penuh di `localStorage` (tanpa backend).

## Fitur Utama

1. **Rincian Misi Bertingkat yang Bisa Dibuka-Tutup (Expandable Quest Details — 0 Token)**
   - Setiap misi harian pada **Daily Quests** maupun **Roadmap Planner** memiliki struktur data lengkap:
     - `title`: Judul misi harian yang jelas.
     - `xp` & `estimatedMinutes`: Bobot XP dan estimasi durasi pengerjaan.
     - `objective`: Tujuan spesifik sesi tersebut dan target output nyata.
     - `steps`: Array berisi **2–4 langkah kerja mikro (`sub-tasks`)** berurutan dengan `{ id, text, completed: false }` yang bisa dicentang satu per satu dan tersimpan di `localStorage`.
     - `keyConcepts`: Array kata kunci/topik teknis utama dari PDF atau topik roadmap yang dipraktikkan.

2. **Hierarki Lengkap di Halaman Roadmap Planner (`Anak Tangga → Hari → Daftar Misi → Objective & Steps`)**
   - Pada tab **🗺️ Smart Roadmap & Planner**, pengguna dapat membuka-tutup (*expand/collapse*) setiap **Anak Tangga (Milestone)** untuk melihat daftar **Hari Belajar Aktif / Rest Day**, membuka daftar **Misi Harian** di hari tersebut, hingga melihat dan mencentang rincian **Objective, Key Concepts, dan Steps** tanpa memanggil API (0 token).

3. **One-Shot Gemini AI Generator & Fallback Lokal Lengkap**
   -Mendukung durasi jangka panjang tanpa batas maksimum (3–5+ bulan / 90–150+ hari atau bebas).
   - Apabila pengguna memakai mode manual atau PDF kosong (tanpa API key), aplikasi otomatis membuatkan template `objective`, `keyConcepts`, dan `2–3 steps` dasar pada setiap misi.

4. **Fitur Kebiasaan Baik (Good Habits Builder)**
   - Membangun rutinitas positif harian dengan target terukur, bobot XP, **Streak per Kebiasaan**, dan rekomendasi kebiasaan via Gemini AI.
