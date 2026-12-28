<div align="center">

# 📰 THE LENSA SMADA (TLS)

**Stories • Facts • Perspectives**  
*Portal berita dan jurnalisme sekolah resmi Ekskul Jurnalistik **SMA Negeri 2 Baubau***

<br />

[![Live Website](https://img.shields.io/badge/LIVE_DEMO-tlsmada.vercel.app-EAB308?style=for-the-badge&logo=vercel&logoColor=111111)](https://tlsmada.vercel.app)
[![CI Status](https://github.com/Oentertaiment/TLS---The-Lensa-Smada/actions/workflows/ci.yml/badge.svg)](https://github.com/Oentertaiment/TLS---The-Lensa-Smada/actions/workflows/ci.yml)

<br />

![React](https://img.shields.io/badge/React_19-20232A?style=flat-square&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite_8-646CFF?style=flat-square&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Fastify](https://img.shields.io/badge/Fastify_5-000000?style=flat-square&logo=fastify&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma_6-2D3748?style=flat-square&logo=prisma&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL_(Supabase)-3ECF8E?style=flat-square&logo=supabase&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-6E9F18?style=flat-square&logo=vitest&logoColor=white)

<br />

<img src="docs/assets/preview-home.jpg" alt="THE LENSA SMADA Homepage Preview" width="100%" />

</div>

---

## Tentang Proyek

**THE LENSA SMADA (TLS)** adalah platform portal berita full-stack yang dirancang dan dikelola oleh ekstrakurikuler jurnalistik **SMA Negeri 2 Baubau**. Dibangun untuk pengalaman membaca modern di desktop maupun mobile, lengkap dengan sistem manajemen konten (CMS) jurnalis, unggah media otomatis, analitik pembaca, dan SEO dinamis.

- 🌐 **Production:** [https://tlsmada.vercel.app](https://tlsmada.vercel.app)
- 📚 **API Docs (lokal):** `http://localhost:4000/docs` (OpenAPI / Swagger UI)

---

## Fitur Utama

### Portal Pembaca
- **Explore SMADA Hero & Card Deck** — tampilan headline utama interaktif dengan animasi modern dan navigasi cepat.
- **Kategori & Kurasi Lengkap** — *Berita*, *Kegiatan Sekolah*, *Prestasi*, *Cerita Siswa*, *Opini*, *Multimedia*, serta halaman *Penulis* dan *Topik/Tag*.
- **Pencarian Global & Arsip Digital** — filter artikel berdasarkan kata kunci, kategori, tahun/bulan, dan pengurutan (*terbaru* / *terpopuler*).
- **Pengalaman Membaca Nyaman** — dark/light mode, pengatur ukuran font, progress baca, artikel tersimpan (bookmark), tombol bagikan, dan tampilan lightbox.
- **Interaksi Pembaca** — reaksi artikel, komentar, dan penghitung views otomatis dengan deduplikasi.

### Backend, CMS Jurnalis & SEO
- **Dashboard CMS Berbasis Role (RBAC)** — autentikasi aman untuk pengelolaan artikel, kategori, multimedia, tim jurnalis, halaman statis, dan pengguna.
- **Pipeline Media Pintar** — validasi *magic bytes* gambar, penghapusan metadata EXIF, konversi otomatis ke **WebP**, thumbnail `640px`, dan gambar OG `1200×630` menggunakan `sharp` + S3 object storage.
- **SEO & Syndication Otomatis** — endpoint dinamis `/sitemap.xml`, `/rss.xml`, `/og/:slug`, serta injeksi meta Open Graph untuk rute `/artikel/:slug`.
- **Keamanan & Keandalan** — Helmet, CORS ketat, rate limiting, validasi schema dengan Zod, dan koneksi PostgreSQL ramah serverless (transaction pooler).

---

## Tech Stack

| Layer | Teknologi |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite 8, Tailwind CSS v4, React Router 7, Lucide React |
| **Typography** | Plus Jakarta Sans (Variable) & Source Serif 4 (Variable) |
| **Backend API** | Fastify 5, TypeScript, Zod, OpenAPI/Swagger, bcryptjs |
| **Database & ORM** | PostgreSQL (Supabase Pooler), Prisma 6 |
| **Media & Storage** | S3-compatible Storage (`@aws-sdk/client-s3`), Sharp |
| **Testing & CI** | Vitest (unit & integration), Playwright Core (E2E), GitHub Actions |
| **Deployment** | Vercel (Static Frontend + Serverless API `api/index.mjs`) |

---

## Struktur Proyek

```text
.
├── api/                  # Vercel Serverless entrypoint (api/index.mjs)
├── backend/              # REST API Fastify, Prisma schema, seed & Vitest tests
│   ├── prisma/           # Schema PostgreSQL, migrasi & seed script
│   ├── src/modules/      # archive, articles, auth, contact, engagement, health,
│   │                     # media, multimedia, pages, seo, team, users
│   └── tests/            # Unit & integration contract tests
├── docs/                 # Dokumentasi & aset preview README
├── e2e/                  # Suite pengujian End-to-End (Playwright)
├── public/               # Aset statis publik
├── src/                  # Frontend React + TypeScript + Tailwind CSS v4
│   ├── components/       # Komponen UI reusable & section halaman utama
│   ├── hooks/            # Custom hooks (theme, bookmarks, font scale, dll.)
│   ├── pages/            # 16+ halaman publik & panel CMS Jurnalis
│   ├── services/         # Integrasi REST API (apiClient & services)
│   ├── types/            # Definisi tipe TypeScript
│   └── utils/            # Utilitas format, search, share, storage
├── .github/workflows/    # CI: Frontend Typecheck/Build + Backend Prisma/Test
└── vercel.json           # Konfigurasi routing, redirect, rewrite & headers Vercel
```

---

## Menjalankan Secara Lokal

### 1. Frontend

```bash
npm install
npm run dev          # jalankan dev server (Vite)
npm run typecheck    # cek tipe TypeScript
npm run build        # build produksi ke dist/
```

### 2. Backend

```bash
cd backend
npm install
npm run prisma:generate
npm run dev          # jalankan server Fastify (tsx watch)
```

### 3. Pengujian

```bash
# Backend unit & integration tests
npm --prefix backend test

# Backend typecheck & build
npm --prefix backend run typecheck
npm --prefix backend run build

# End-to-End (Playwright, butuh Google Chrome terpasang)
npm run test:e2e
npm run test:e2e:smoke
```

---

## Palet Identitas Visual

| Dark Mode (Hero) | Primary Maroon | Muted Gold | Charcoal | Off White |
| :---: | :---: | :---: | :---: | :---: |
| ![#0A0A0A](https://img.shields.io/badge/-%230A0A0A-0A0A0A?style=flat-square) | ![#641E2B](https://img.shields.io/badge/-%23641E2B-641E2B?style=flat-square) | ![#C5A15B](https://img.shields.io/badge/-%23C5A15B-C5A15B?style=flat-square) | ![#202124](https://img.shields.io/badge/-%23202124-202124?style=flat-square) | ![#F7F7F5](https://img.shields.io/badge/-%23F7F7F5-F7F7F5?style=flat-square) |

---

<div align="center">

Dikembangkan dengan semangat literasi oleh **Ekskul Jurnalistik SMA Negeri 2 Baubau**  
[Kunjungi THE LENSA SMADA →](https://tlsmada.vercel.app)

</div>
