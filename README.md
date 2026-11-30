# Game of Life — AI Roadmap Planner, Expandable Quests & Good Habits

Aplikasi **Personal Gamification, Good Habits Builder & Expandable AI Roadmap Planner (Game of Life)** yang telah dioptimalkan 
---

## Cara Install

### Cara 1: Install Langsung sebagai Aplikasi Android (PWA Fullscreen via Chrome) ⭐ *(Paling Praktis)*
1. Buka **Google Chrome** di **Poco X6 Pro** atau **Xiaomi Pad 8** kamu, lalu kunjungi:
   🔗 **[https://thumpalalvin.github.io/Game-of-Life/](https://thumpalalvin.github.io/Game-of-Life/)**
2. Ketuk tombol hijau **`📥 Install App`** di pojok kanan atas aplikasi (atau ketuk menu **Titik Tiga `⋮` Chrome** &rarr; pilih **"Install aplikasi" / "Tambahkan ke Layar Utama"**).
3. Ikon aplikasi **Game of Life** akan muncul di layar utama (*Home Screen*) Poco X6 Pro & Xiaomi Pad 8 kamu dan berjalan **Fullscreen tanpa address bar browser** seperti aplikasi Android native!

### Cara 2: Sinkronisasi Data Antara Poco X6 Pro & Xiaomi Pad 8 (`📲 Sync`)
Karena data disimpan secara privat di `localStorage` masing-masing perangkat:
1. Ketuk tombol **`📲 Sync`** di Navbar (atau di Bottom Bar pada Poco X6 Pro).
2. Ketuk **`📋 Salin Kode Sync`** (atau **`💾 Download File .json`**), lalu kirimkan ke perangkat satunya (misalnya lewat *Saved Messages* Telegram / WhatsApp).
3. Di perangkat tujuan, buka menu **`📲 Sync`**, tempel kodenya, lalu ketuk **`Muat & Sinkronkan Data`**.

### Cara 3: Build Native Android `.APK` dengan Capacitor (Opsional)
Proyek ini sudah dilengkapi [`capacitor.config.json`](./capacitor.config.json) (`appId: com.thumpalalvin.gameoflife`):
```bash
npm install
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap add android
npx cap sync android
npx cap open android
```
