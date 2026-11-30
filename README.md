# Game of Life — MVP Tahap 1

Aplikasi web **Personal Gamification Dashboard (Game of Life)** yang dibangun menggunakan **React (Vite)** dan **Tailwind CSS** dengan penyimpanan penuh di `localStorage` (tanpa backend).

## Fitur Utama (MVP Tahap 1)

1. **End Goal Section** (`src/components/EndGoalCard.jsx`)
   - Menampilkan dan mengedit **1 Tujuan Akhir aktif** beserta kategori fokus dan catatan motivasi/strategi.
   - Perubahan langsung tersimpan otomatis ke `localStorage`.

2. **Player Stats & Daily Strike** (`src/components/PlayerStatsSection.jsx`)
   - **Level & XP**: Naik 1 Level setiap kelipatan **100 XP** (`0–99 XP = Level 1`, `100–199 XP = Level 2`, dst.).
   - **Visual Progress Bar XP**: Menampilkan persentase progres level saat ini, total akumulasi XP, dan sisa XP menuju level berikutnya.
   - **Daily Strike (Streak Harian)**: Menampilkan jumlah hari beruntun serta indikator status apakah hari ini sudah mendapatkan strike (`Sudah Strike Hari Ini!`) atau belum (`Belum Strike Hari Ini`).

3. **Daily Quests List** (`src/components/DailyQuestsSection.jsx`)
   - Daftar misi harian lengkap dengan bobot XP (`+XP`) dan label kategori atribut.
   - Saat misi dicentang selesai:
     - **Total XP** bertambah otomatis sesuai bobot misi.
     - **Level** diperbarui otomatis jika menembus kelipatan 100 XP.
     - **Daily Strike** bertambah **+1** jika misi tersebut adalah misi pertama yang diselesaikan pada hari aktif.
     - Jika pengguna melewati **lebih dari 1 hari tanpa aktivitas** (tidak ada misi yang diselesaikan pada hari sebelumnya), maka streak kembali ke **0**.

4. **Dev / Testing Controls** (`src/components/DevTestingControls.jsx`)
   - **Tambah Misi Manual Sementara**: Form input nama misi, bobot XP (beserta tombol preset `+25`, `+50`, `+100`), dan kategori atribut.
   - **Simulasi Hari Berikutnya (+1 Hari)**: Memajukan tanggal aktif +1 hari, me-reset status centang misi harian, dan mengevaluasi aturan Daily Strike.
   - **Simulasi Terlewat >1 Hari (+2 Hari Tanpa Aktivitas)**: Memajukan tanggal aktif +2 hari sekaligus untuk menguji reset otomatis Daily Strike ke `0`.
   - **Reset Data localStorage**: Mengembalikan data ke kondisi awal MVP.

## Arsitektur & Pemisahan Logika

Logika bisnis gamifikasi dipisahkan sepenuhnya dari komponen UI di dalam [`src/utils/gamification.js`](./src/utils/gamification.js):
- `calculateLevel(totalXp)` & `calculateXpStats(totalXp)` — Perhitungan level dan persentase progress bar setiap 100 XP.
- `evaluateStreakStatus({ dailyStrike, lastStrikeDate, currentDate })` — Evaluasi status streak harian dan deteksi streak putus (`selisih hari > 1`).
- `toggleQuestCompletion(state, questId)` — Orkestrasi penyelesaian misi, penambahan XP, kenaikan level, dan penambahan Daily Strike `+1` pada misi pertama hari tersebut.
- `advanceToNextDay(state, daysToAdvance)` — Simulasi pergantian hari, reset status selesai misi harian, dan evaluasi reset streak.
- `loadStateFromStorage()` & `saveStateToStorage(state)` — Persistensi state ke `localStorage`.

## Cara Menjalankan Proyek

Pastikan **Node.js** (versi 18+) telah terinstal di perangkat Anda, lalu jalankan perintah berikut di terminal pada direktori proyek:

```bash
# 1. Instal dependensi
npm install

# 2. Jalankan server development Vite
npm run dev

# 3. (Opsional) Jalankan unit test logika gamifikasi
npm test
```
