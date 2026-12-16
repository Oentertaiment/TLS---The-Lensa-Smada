# THE LENSA SMADA (TLS) — Backend REST API

Fondasi **Backend REST API (`/api/v1/*`)**, **Database PostgreSQL (Prisma ORM)**, **Autentikasi & RBAC Redaksi (`username` + `password`)**, dan **Storage Media S3-Compatible (MinIO / Cloudflare R2 / AWS S3 / Supabase Storage)** untuk portal jurnalisme sekolah **THE LENSA SMADA (TLS)**.

Kompatibel 100% dengan kontrak tipe frontend di `src/types/editorial.ts` dan `src/services/apiClient.ts`.

---

## Prasyarat

- **Node.js** `>= 22.0.0`
- **Docker Desktop** & **Docker Compose** (untuk menjalankan PostgreSQL 16 + MinIO secara lokal)

---

## Setup Pengembangan Lokal

1. **Salin berkas environment:**
   ```bash
   cd backend
   cp .env.example .env
   ```
   *(Di Windows PowerShell: `Copy-Item .env.example .env`)*

2. **Jalankan PostgreSQL 16 & MinIO (dengan auto-create bucket `tls-media`):**
   ```bash
   docker compose up -d
   ```
   - PostgreSQL: `localhost:5432`
   - MinIO S3 API: `http://localhost:9000`
   - MinIO Web Console: `http://localhost:9001`

3. **Instal dependensi & generate Prisma Client:**
   ```bash
   npm install
   npm run prisma:generate
   ```

4. **Jalankan migrasi database & seed awal (idempoten):**
   ```bash
   npm run prisma:migrate:deploy
   npm run prisma:seed
   ```
   *(Menjalankan `npm run prisma:seed` berulang kali aman dan tidak membuat duplikat.)*

5. **Jalankan server pengembangan:**
   ```bash
   npm run dev
   ```
   - Health check: `GET http://localhost:4000/api/v1/health`
   - Dokumentasi OpenAPI / Swagger UI (non-produksi): `http://localhost:4000/docs`

6. **Verifikasi tipe, build, dan pengujian otomatis:**
   ```bash
   npm run typecheck
   npm run build
   npm test
   ```

---

## Akun Redaksi Awal (Hanya untuk Development Lokal)

> **PERINGATAN:** Kredensial di bawah ini hanya dibuat oleh `prisma/seed.ts` untuk pengujian lokal dan dapat diubah melalui variabel `SEED_*_PASSWORD` di `.env`. Jangan gunakan password dev ini di produksi.

| Username | Password Default (Dev) | Peran Redaksi | Level Akses (`RBAC`) |
| :--- | :--- | :--- | :--- |
| `admin.tls` | `TlsAdmin!2026Dev` | Pemimpin Ekskul Jurnalistik | `SUPER_ADMIN` |
| `editor.tls` | `TlsEditor!2026Dev` | Editor | `EDITOR` |
| `reporter.tls` | `TlsReporter!2026Dev` | Reporter | `CONTRIBUTOR` |

Autentikasi **hanya menerima `username` + `password`** (tanpa login email, Google/social login, nomor telepon, atau registrasi publik). Pembuatan akun baru hanya dilakukan oleh `SUPER_ADMIN` melalui `POST /api/v1/admin/users`.

---

## Ringkasan Endpoint (`/api/v1`)

### Public Endpoints (Hanya data `PUBLISHED`)
- `GET /api/v1/health` — Status server, PostgreSQL, dan Object Storage
- `GET /api/v1/homepage` — Payload agregat 12 section Homepage
- `GET /api/v1/articles` — Filter `categorySlug`, `timeRange`, `sort`, `year`, `month`, `q`, `ids`, `page`, `limit`
- `GET /api/v1/articles/:slug` — Detail artikel + `relatedArticles` + `sameCategoryArticles`
- `POST /api/v1/articles/:slug/views` — Increment view dengan rate-limit & deduplikasi ringan
- `GET /api/v1/categories` — Daftar 5 rubrik + jumlah artikel terbit
- `GET /api/v1/archive/summary` — Ringkasan arsip tahun/bulan berbahasa Indonesia
- `GET /api/v1/multimedia` & `GET /api/v1/multimedia/categories` — Galeri foto & video
- `GET /api/v1/team` — Daftar anggota redaksi aktif sesuai urutan 8 peran resmi
- `GET /api/v1/pages/:slug` — `tentang-kami`, `pedoman-redaksi`, `kebijakan-privasi`, `kontak-info`
- `POST /api/v1/contact` — Kirim pesan ke kotak masuk redaksi (validasi ketat + rate limit)

### Auth Endpoints
- `POST /api/v1/auth/login` — Login `{ username, password }` → set HTTP-only cookie `tls_session`
- `POST /api/v1/auth/logout` — Cabut sesi di DB & hapus cookie
- `GET /api/v1/auth/me` — Profil akun yang sedang masuk
- `POST /api/v1/auth/change-password` — Ubah password & cabut seluruh sesi lain

### Editorial / Admin Endpoints (Wajib Login + RBAC)
- `GET/POST/PATCH/DELETE /api/v1/admin/articles`, `POST /api/v1/admin/articles/:id/publish`, `POST /api/v1/admin/articles/:id/archive`
- `GET/POST/PATCH/DELETE /api/v1/admin/multimedia`
- `GET/POST/PATCH/DELETE /api/v1/admin/team` (`EDITOR`, `SUPER_ADMIN`)
- `GET/PATCH /api/v1/admin/contact-messages` (`EDITOR`, `SUPER_ADMIN`)
- `PUT /api/v1/admin/pages/:slug` (`EDITOR`, `SUPER_ADMIN`)
- `GET/POST/PATCH /api/v1/admin/users` (`SUPER_ADMIN`)

### Media Storage Endpoints (Wajib Login)
- `POST /api/v1/media/upload` — Upload gambar JPEG/PNG/WebP ≤ 5 MB (validasi magic bytes, tolak SVG, strip EXIF/GPS, hasilkan WebP utama + thumbnail 640px + varian OG `1200×630` JPEG untuk `article_cover`)
- `POST /api/v1/media/presign` — Presigned PUT URL 5 menit untuk video MP4/WebM ≤ 50 MB
- `POST /api/v1/media/confirm` — Verifikasi objek di bucket & catat ke `media_assets`
- `GET /api/v1/media` & `DELETE /api/v1/media/:id` (mengembalikan `409 MEDIA_IN_USE` jika masih dipakai)

---

## Panduan Konfigurasi Produksi

Cukup ubah environment variable tanpa mengubah kode aplikasi:

### 1. Database PostgreSQL (Neon / Supabase / Railway)
- Atur `DATABASE_URL` dengan SSL aktif (`?sslmode=require`).
- Jalankan `npm run prisma:migrate:deploy` pada langkah release CI/CD.

### 2. Object Storage S3-Compatible
- **Cloudflare R2:**
  - `S3_ENDPOINT=https://<ACCOUNT_ID>.r2.cloudflarestorage.com`
  - `S3_REGION=auto`
  - `S3_BUCKET=tls-media`
  - `S3_PUBLIC_BASE_URL=https://media.thelensa-smada.sch.id`
  - `S3_FORCE_PATH_STYLE=false`
- **Supabase Storage (S3 Protocol):**
  - `S3_ENDPOINT=https://<PROJECT_REF>.supabase.co/storage/v1/s3`
  - `S3_REGION=<PROJECT_REGION>`
  - `S3_FORCE_PATH_STYLE=true`

### 3. Keamanan Produksi
- Wajib atur `NODE_ENV=production` (mengaktifkan cookie `Secure`, menonaktifkan `/docs`, dan menegakkan validasi `SESSION_SECRET`).
- Atur `CORS_ALLOWED_ORIGINS` ke domain resmi frontend TLS saja (mis. `https://thelensa-smada.sch.id`).
- Gunakan `SESSION_SECRET` acak minimal 64 karakter dan `IP_HASH_SALT` acak minimal 32 karakter.
- Jika berjalan di belakang reverse proxy (Railway / Cloudflare / Nginx), set `TRUST_PROXY=true`.
