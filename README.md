# NexCode Studio (Web)

**NexCode Studio** adalah workspace pengembang Roblox Luau berbasis web yang dapat diakses langsung melalui Chrome/browser (React, TypeScript, Vite, Tailwind CSS, Express, Firebase Authentication, Firestore, Three.js, dan Gemini API).

## Fitur Utama

- **AI Chat Luau + Anti-Putus**: Streaming SSE server-side (`/api/gemini/chat`), pemilihan model (`Gemini 3.8 Flash`, `Gemini 3.5 Flash-Lite`, `Gemini 4 Argon`), preset peran (`General`, `Architect`, `Auditor`, `Debugger`), Google Search Grounding, upload gambar multimodal, serta kelanjutan otomatis saat respons panjang.
- **Tata Letak Responsif Mobile Chrome**: Menggunakan `interactive-widget=resizes-content`, `100dvh`, auto-scroll saat keyboard terbuka, input 1–5 baris, dan banner error inline dengan tombol **Coba lagi** tepat di atas kolom input.
- **Preview Visual GUI & Ekspor Script**: Rendering blok `html-preview` dalam iframe sandboxed, integrasi langsung ke Image Studio, serta pengunduhan `.luau` atau arsip `.zip` (`jszip`).
- **RAG Workspace Projects**: Pengindeksan simbol fungsi/service Luau secara otomatis dan audit arsitektur AI.
- **Script Vault, Explore & Code Editor**: Repositori private/public dengan token berbagi (`nexcode://share/...`), Star & Fork, editor berbaris (`JetBrains Mono`), commit versi, dan riwayat revisi.
- **Voice Live & Gemini TTS Indonesia**: Diskusi suara berbasis Web Speech API dengan 6 pilihan suara Gemini TTS (`Kore`, `Puck`, `Charon`, `Aoede`, `Fenrir`, `Zephyr`) dan pengatur kecepatan.
- **Image Studio & 3D Asset Viewport (Three.js PBR)**: Pembuatan & pengeditan aset game/UI Roblox serta inspeksi 3D interaktif (`Cyber Mecha Guardian`, `Arcane Crystal Forge`, `Hyper-Kart Racer`).
- **Pengaturan & Owner SaaS Dashboard**: Token debug Firebase App Check tersedia di layar **Pengaturan**, bersama kuota harian per paket (`Free`, `Pro`, `Ultra`), konfirmasi transfer manual DANA/GoPay, dan panel admin.

## Menjalankan & GitHub CI

1. Salin `.env.example` dan isi `GEMINI_API_KEY` di environment server Node.js.
2. Instal dependensi: `npm install`
3. Jalankan mode pengembangan: `npm run dev` (server Express + Vite middleware pada port `3000`).
4. Build produksi: `npm run build` lalu jalankan `npm start`.
5. Repository dilengkapi workflow GitHub Actions (`.github/workflows/ci-web.yml`) untuk menjalankan `npm run lint` dan `npm run build` otomatis saat push ke GitHub.
