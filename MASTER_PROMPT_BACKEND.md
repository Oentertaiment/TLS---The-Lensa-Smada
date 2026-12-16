# MASTER PROMPT — THE LENSA SMADA (TLS)
## Tahap 1: Backend API, Database & Storage Media

Bertindaklah sebagai Senior Backend Architect, Database Engineer, dan DevSecOps Engineer profesional. Bangun fondasi **Backend REST API, Database Relasional, dan Storage Media** yang aman, modular, terdokumentasi, dan siap produksi untuk platform media jurnalistik sekolah **THE LENSA SMADA (TLS)**.

Frontend aplikasi sudah selesai dibangun di workspace `c:\Users\damka\OneDrive\Documents\Project-TLS` (React 19 + TypeScript + Vite). Backend ini **wajib 100% kompatibel** dengan kontrak data frontend di `src/types/editorial.ts` dan `src/services/apiClient.ts`.

---

# 1. RUANG LINGKUP & BATASAN TAHAP 1

### Yang HARUS Dibangun:
1. **Backend REST API (`/api/v1/*`)** untuk publik dan redaksi (CRUD + workflow publikasi).
2. **Database PostgreSQL + ORM + Migrasi + Seed** lengkap untuk seluruh entitas TLS.
3. **Storage Media (S3-Compatible Object Storage)** untuk unggah, validasi, optimasi, dan distribusi foto artikel, foto inline, galeri foto/video multimedia, potret tim redaksi, serta `og:image` PNG/JPG.
4. **Fondasi Autentikasi & RBAC** (hanya **Nama Pengguna (`username`) + Password** — tanpa email login, Google/social login, nomor telepon, atau registrasi publik).
5. **Pengujian Otomatis (Unit, Integrasi API, Keamanan, dan Upload Media)** + dokumentasi OpenAPI/Swagger + `docker-compose.yml` untuk development lokal.

### Batasan Ketat:
- **JANGAN memodifikasi kode UI/halaman frontend** di `src/` pada tahap ini (integrasi frontend & dashboard CMS dikerjakan pada Tahap 2–3).
- Letakkan seluruh kode backend dalam direktori terpisah yang rapi: `backend/` (di dalam repo yang sama) agar struktur monorepo bersih dan mudah di-deploy terpisah.
- Jangan menanamkan secret/password produksi di kode; seluruh kredensial wajib lewat `.env` (sediakan `.env.example` yang lengkap).

---

# 2. TEKNOLOGI DAN ARSITEKTUR BACKEND

Gunakan stack modern berbasis TypeScript agar selaras dengan frontend:
- **Runtime & Bahasa:** Node.js (v22+) + TypeScript (strict mode)
- **Framework HTTP:** Fastify (atau Express dengan struktur modular; prioritaskan Fastify + `@fastify/cors`, `@fastify/helmet`, `@fastify/rate-limit`, `@fastify/multipart`, `@fastify/cookie`, `@fastify/swagger`)
- **Database:** PostgreSQL 16
- **ORM & Migrasi:** Prisma ORM (atau Drizzle ORM) dengan migrasi deterministik
- **Validasi Schema:** Zod (validasi body, query params, params, dan env vars)
- **Keamanan Password & Sesi:** `argon2` (atau `bcryptjs` cost ≥ 12) + sesi aman (HTTP-only `Secure`, `SameSite=Lax` cookie + refresh/session table di DB, sehingga bisa di-revoke)
- **Storage Media:** S3-compatible client (`@aws-sdk/client-s3` + `@aws-sdk/s3-request-presigner`) yang berjalan dengan **MinIO** di lokal (`docker-compose.yml`) dan siap pindah ke **Cloudflare R2 / AWS S3 / Supabase Storage** cukup lewat `.env`
- **Pemrosesan Gambar:** `sharp` (konversi ke WebP/AVIF + generasi thumbnail & varian OG 1200×630 PNG/JPG + strip EXIF GPS demi privasi siswa)
- **Logging & Observability:** `pino` structured JSON logger + request ID
- **Testing:** Vitest + Supertest / Fastify `inject()`

### Struktur Folder `backend/`:
```text
backend/
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed.ts
├── src/
│   ├── config/          # env validation (Zod), database, s3/storage client
│   ├── modules/
│   │   ├── health/
│   │   ├── auth/        # login (username+password), logout, me, session management
│   │   ├── articles/    # list, filter, search, detail, views, CRUD, publish workflow
│   │   ├── archive/     # summary by year/month + chronological archive
│   │   ├── multimedia/  # photo & video gallery CRUD + filter
│   │   ├── team/        # 8 editorial roles CRUD + ordering
│   │   ├── pages/       # Tentang Kami, Pedoman Redaksi, Kebijakan Privasi, Info Kontak
│   │   ├── contact/     # public submit + inbox redaksi
│   │   └── media/       # upload, image processing, presigned URL, delete
│   ├── middlewares/     # auth guard, RBAC guard, error handler, rate limiter
│   ├── utils/           # ApiResponse envelope, slugify, readingTime, pagination, sanitize
│   ├── app.ts
│   └── server.ts
├── tests/
│   ├── integration/
│   └── unit/
├── docker-compose.yml   # PostgreSQL + MinIO (+ auto-create bucket)
├── .env.example
├── package.json
├── tsconfig.json
└── README.md
```

---

# 3. KONTRAK RESPONSE & KESESUAIAN TIPE FRONTEND

Seluruh endpoint WAJIB mengembalikan amplop JSON konsisten yang kompatibel dengan `ApiResponse<T>` di `src/services/apiClient.ts`:

```json
{
  "ok": true,
  "status": 200,
  "mode": "rest",
  "data": {},
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 18,
    "totalPages": 2
  },
  "timestamp": "2026-12-15T06:00:00.000Z"
}
```

Format error standar:
```json
{
  "ok": false,
  "status": 400,
  "mode": "rest",
  "data": null,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Periksa kembali data yang dikirimkan.",
    "status": 400,
    "fields": {
      "username": "Nama pengguna wajib diisi."
    }
  },
  "timestamp": "2026-12-15T06:00:00.000Z"
}
```

---

# 4. DESAIN SKEMA DATABASE (POSTGRESQL)

Rancang skema relasional yang ternormalisasi, terindeks dengan baik, dan menggunakan UUID/CUID sebagai primary key:

1. **`users`** (Akun Internal Redaksi — tidak ada registrasi publik)
   - `id`, `username` (UNIQUE, lowercase, 3–32 char, hanya `[a-z0-9._-]`), `passwordHash`, `displayName`, `editorialRole` (ENUM 8 peran resmi TLS), `accessLevel` (`SUPER_ADMIN`, `EDITOR`, `CONTRIBUTOR`), `isActive`, `lastLoginAt`, `createdAt`, `updatedAt`.
   - **8 Peran Redaksi (wajib persis):**
     - `Pemimpin Ekskul Jurnalistik`
     - `Redaktur`
     - `Editor`
     - `Reporter`
     - `Fotografer`
     - `Videografer`
     - `Desainer`
     - `Anggota tim`

2. **`sessions`**
   - `id`, `userId` (FK -> `users.id` ON DELETE CASCADE), `tokenHash` (SHA-256), `userAgent`, `ipAddress`, `expiresAt`, `revokedAt`, `createdAt`.

3. **`categories`**
   - `id`, `slug` (UNIQUE: `berita`, `kegiatan-sekolah`, `prestasi`, `cerita-siswa`, `opini`), `label`, `description`, `accentLabel`, `sortOrder`.

4. **`articles`**
   - `id`, `slug` (UNIQUE, indexed), `title`, `subheadline`, `excerpt`, `categoryId` (FK -> `categories.id`), `authorUserId` (nullable FK -> `users.id`), `authorName`, `authorRole`, `status` (`DRAFT`, `IN_REVIEW`, `PUBLISHED`, `ARCHIVED`), `publishedAt` (nullable, indexed DESC), `readingTimeMinutes` (dihitung otomatis dari `blocks`), `featuredImageId` (FK -> `media_assets.id`), `featuredImageAlt`, `featuredImageCaption`, `featuredImageCredit`, `blocks` (JSONB tervalidasi Zod sesuai `ArticleBlock[]`: `paragraph | heading | subheading | blockquote | image`), `views` (INT default 0, indexed), `isBreaking` (BOOL), `isFeatured` (BOOL), `isEditorsPick` (BOOL), `isDemo` (BOOL default false), `createdAt`, `updatedAt`, `deletedAt` (soft delete).
   - Tambahkan kolom/indeks **Full-Text Search** (`tsvector` + GIN index dengan konfigurasi bahasa Indonesia/simple pada `title`, `subheadline`, `excerpt`, dan `tags`) untuk pencarian cepat.

5. **`tags` & `article_tags`** (many-to-many)
   - `tags`: `id`, `name`, `slug` (UNIQUE).
   - `article_tags`: `articleId`, `tagId` (composite PK).

6. **`multimedia_items`**
   - `id`, `type` (`photo` | `video`), `title`, `category` (string, mis. `Kegiatan Sekolah`, `Prestasi`, `Liputan Khusus`, `Dokumenter`, `Arsip Foto`), `caption`, `documentedAt` (TIMESTAMP, indexed DESC), `creatorName`, `thumbnailAssetId` (FK -> `media_assets.id`), `mediaAssetId` (FK -> `media_assets.id`), `alt`, `duration` (nullable string `MM:SS` untuk video), `status` (`DRAFT` | `PUBLISHED`), `isDemo` (BOOL default false), `createdAt`, `updatedAt`.

7. **`editorial_members`** (Halaman Tim Redaksi publik)
   - `id`, `userId` (nullable FK -> `users.id`), `name`, `role` (ENUM 8 peran resmi), `roleDescription`, `division`, `bio`, `photoAssetId` (FK -> `media_assets.id`), `photoAlt`, `sortOrder`, `isActive`, `isDemo` (BOOL default false), `createdAt`, `updatedAt`.

8. **`media_assets`** (Katalog terpusat untuk semua file di Object Storage)
   - `id`, `objectKey` (UNIQUE di bucket S3/R2/MinIO), `publicUrl`, `thumbnailKey`, `thumbnailUrl`, `ogVariantKey` (opsional 1200×630 JPG/PNG), `ogVariantUrl`, `kind` (`article_cover`, `article_inline`, `multimedia_photo`, `multimedia_video`, `team_avatar`, `site_og`), `mimeType`, `sizeBytes`, `width`, `height`, `sha256`, `uploadedById` (FK -> `users.id`), `createdAt`.

9. **`contact_messages`** (Pesan masuk dari halaman `/kontak`)
   - `id`, `name`, `email`, `topic`, `subject`, `message`, `status` (`NEW`, `READ`, `REPLIED`, `ARCHIVED`), `ipHash` (untuk anti-spam tanpa menyimpan IP mentah berlebih), `createdAt`, `updatedAt`.

10. **`site_pages`** (Konten dinamis halaman institusional)
    - `slug` (PK: `tentang-kami`, `pedoman-redaksi`, `kebijakan-privasi`, `kontak-info`), `title`, `contentJson` (JSONB), `updatedById`, `updatedAt`.

11. **`audit_logs`**
    - `id`, `actorUserId`, `action` (mis. `ARTICLE_PUBLISH`, `MEDIA_UPLOAD`, `LOGIN_FAILED`, `USER_CREATE`), `entityType`, `entityId`, `metadata` (JSONB), `createdAt`.

---

# 5. SPESIFIKASI ENDPOINT REST API (`/api/v1`)

### A. Public Endpoints (Tanpa Login — Hanya Mengembalikan Status `PUBLISHED`)
1. `GET /api/v1/health` — status server, koneksi DB, dan koneksi Object Storage.
2. `GET /api/v1/homepage` — payload agregat teroptimasi untuk 12 section Homepage (`breakingNews`, `featuredHeadline`, `supportingHeadlines`, `latestStories`, `editorsPicks`, `schoolSpotlight`, `trendingNow`, `achievements`, `multimediaPreview`, `archiveSummary`).
3. `GET /api/v1/articles`
   - Query: `categorySlug`, `timeRange` (`all|week|month|year`), `sort` (`latest|popular`), `year`, `month`, `q` (search), `page`, `limit`, `ids` (untuk memuat daftar artikel ter-bookmark).
   - Harus mengembalikan struktur `Article` persis seperti `src/types/editorial.ts` (`featuredImage: { url, alt, caption, credit }`, `blocks`, `tags: string[]`, dll.).
4. `GET /api/v1/articles/:slug` — detail artikel + `relatedArticles` (berdasarkan tag & kategori yang sama) + `sameCategoryArticles`.
5. `POST /api/v1/articles/:slug/views` — increment view counter secara aman (dilindungi rate limit / deduplikasi ringan agar tidak mudah di-spam).
6. `GET /api/v1/categories` — daftar 5 rubrik + jumlah artikel terbit masing-masing.
7. `GET /api/v1/archive/summary` — agregasi tahun & bulan persis format `ArchiveYearSummary[]` (`year`, `totalCount`, `months: [{ month, label, count }]` dalam bahasa Indonesia).
8. `GET /api/v1/multimedia` — query `type` (`all|photo|video`), `category`, `page`, `limit` + `GET /api/v1/multimedia/categories`.
9. `GET /api/v1/team` — daftar anggota redaksi aktif terurut sesuai `EDITORIAL_ROLE_ORDER` (query opsional `role`).
10. `GET /api/v1/pages/:slug` — konten `tentang-kami`, `pedoman-redaksi`, `kebijakan-privasi`, `kontak-info`.
11. `POST /api/v1/contact` — validasi ketat (`name` ≥ 2, email valid, `subject` ≥ 4, `message` ≥ 10), honeypot anti-bot opsional, rate limit ketat (mis. maks 5 pesan/15 menit/IP), simpan ke `contact_messages`.

### B. Auth Endpoints (Strict Username + Password Only)
1. `POST /api/v1/auth/login` — menerima **HANYA** `{ username, password }`. Validasi password hash dengan Argon2/bcrypt, proteksi brute-force (rate limit per IP + per username), buat record di `sessions`, set HTTP-only cookie (`tls_session`). **Dilarang ada endpoint register publik, Google OAuth, email login, atau phone login.**
2. `POST /api/v1/auth/logout` — revoke session di DB dan hapus cookie.
3. `GET /api/v1/auth/me` — kembalikan profil user aktif (`id`, `username`, `displayName`, `editorialRole`, `accessLevel`).
4. `POST /api/v1/auth/change-password` — wajib login, verifikasi password lama, revoke sesi lain.

### C. Editorial / Admin Endpoints (Wajib Login + RBAC)
- `POST/PATCH/DELETE /api/v1/admin/articles`, `POST /api/v1/admin/articles/:id/publish`, `POST /api/v1/admin/articles/:id/archive`
  - `CONTRIBUTOR` boleh membuat & mengedit `DRAFT` miliknya sendiri dan mengajukan ke `IN_REVIEW`.
  - `EDITOR` & `SUPER_ADMIN` boleh menyetujui, mempublikasikan (`PUBLISHED`), menetapkan flag `isBreaking`/`isFeatured`/`isEditorsPick`, dan mengarsipkan.
- `POST/PATCH/DELETE /api/v1/admin/multimedia`
- `POST/PATCH/DELETE /api/v1/admin/team` (khusus `SUPER_ADMIN` / `EDITOR`)
- `GET/PATCH /api/v1/admin/contact-messages` (baca, ubah status `READ`/`REPLIED`/`ARCHIVED`)
- `PUT /api/v1/admin/pages/:slug` (khusus `SUPER_ADMIN` / `EDITOR`)
- `GET/POST/PATCH /api/v1/admin/users` (khusus `SUPER_ADMIN` — pembuatan akun anggota redaksi baru oleh Pemimpin Ekskul Jurnalistik/admin)

### D. Storage Media Endpoints (Wajib Login)
1. `POST /api/v1/media/upload` (multipart upload untuk gambar):
   - Validasi MIME + **magic bytes** file (hanya izinkan `image/jpeg`, `image/png`, `image/webp`; tolak SVG mentah dari upload user demi mencegah XSS).
   - Batas ukuran gambar: maks **5 MB**.
   - Proses dengan `sharp`: rotasi otomatis, **hapus seluruh metadata EXIF/GPS**, simpan versi WebP teroptimasi (`maxWidth: 1600px`), buat thumbnail (`640px`), dan untuk `kind = article_cover` buat juga varian `og:image` `1200×630` JPEG/PNG agar pratinjau link WhatsApp & Facebook tampil sempurna.
   - Simpan ke Object Storage (`S3/MinIO/R2`) dengan struktur path rapi: `tls/{kind}/{YYYY}/{MM}/{uuid}.{ext}` dan catat di tabel `media_assets`.
2. `POST /api/v1/media/presign` (untuk video multimedia maks **50 MB**, hanya `video/mp4` / `video/webm`):
   - Kembalikan presigned PUT URL berdurasi singkat (5 menit) + `POST /api/v1/media/confirm` untuk verifikasi objek di bucket dan mencatat ke `media_assets`.
3. `GET /api/v1/media` & `DELETE /api/v1/media/:id` (cegah hapus jika masih dipakai artikel/tim aktif, atau kembalikan error 409 `MEDIA_IN_USE`).

---

# 6. KEAMANAN, PERFORMA & KESIAPAN PRODUKSI

Wajib diimplementasikan sejak awal:
- **Security Headers:** Helmet (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, dll.).
- **CORS ketat:** Hanya izinkan origin dari `CORS_ALLOWED_ORIGINS` (mis. `http://localhost:5173` saat dev, domain TLS saat produksi) dengan `credentials: true`.
- **Rate Limiting:** Global limit + limit ketat pada `/auth/login` dan `/contact`.
- **Anti-Injection & Sanitasi:** Parameterized query via ORM, validasi ketat seluruh `blocks` JSONB via Zod (tolak URL `javascript:`/`data:` pada `imageUrl`), pembatasan panjang string dan ukuran payload JSON.
- **Caching Header:** `Cache-Control: public, max-age=31536000, immutable` untuk objek media di bucket; `ETag` / short `Cache-Control` untuk endpoint GET publik.
- **Graceful Shutdown:** Tutup HTTP server dan koneksi DB bersih saat `SIGINT`/`SIGTERM`.

---

# 7. SEED DATA & ENVIRONMENT LOKAL

1. Buat `backend/docker-compose.yml` berisi:
   - `postgres:16-alpine` (dengan healthcheck & named volume)
   - `minio/minio` (S3-compatible storage + console web) + init service `minio/mc` untuk membuat bucket `tls-media` dan policy public-read otomatis.
2. Buat `backend/prisma/seed.ts` yang idempoten (aman dijalankan berulang) untuk mengisi:
   - 5 kategori resmi (`berita`, `kegiatan-sekolah`, `prestasi`, `cerita-siswa`, `opini`).
   - 3 akun redaksi awal untuk pengujian lokal (1 `SUPER_ADMIN`, 1 `EDITOR`, 1 `CONTRIBUTOR`) dengan password dev dari env/seed terdokumentasi jelas di `backend/README.md` (ditandai hanya untuk dev).
   - Minimal 12 artikel awal, item multimedia, 8 peran tim redaksi, dan 4 halaman institusional (merujuk struktur data contoh di `src/data/`).

---

# 8. PENGUJIAN & KRITERIA DITERIMA (ACCEPTANCE CRITERIA)

Backend baru dianggap selesai apabila seluruh poin berikut terverifikasi dengan exit code `0`:
- [ ] `npm run typecheck` dan `npm run build` di `backend/` lulus dengan 0 error.
- [ ] Migrasi database (`prisma migrate deploy` / `db push`) dan `seed.ts` berjalan bersih & idempoten pada PostgreSQL.
- [ ] `GET /api/v1/health` mengembalikan `ok: true` dengan status DB & Object Storage sehat.
- [ ] Seluruh kontrak endpoint publik (`/homepage`, `/articles`, `/articles/:slug`, `/archive/summary`, `/multimedia`, `/team`, `/pages/:slug`, `/contact`) mengembalikan struktur JSON yang 100% cocok dengan tipe di `src/types/editorial.ts`.
- [ ] Uji autentikasi: login berhasil dengan username+password valid (set HTTP-only cookie), gagal dengan 401 untuk kredensial salah, rate-limit aktif, endpoint admin menolak request tanpa sesi (401) dan menolak role tidak berwenang (403).
- [ ] Uji storage media: upload gambar JPEG/PNG/WebP berhasil menghasilkan URL WebP + thumbnail + OG variant (EXIF terhapus), menolak file non-gambar / magic bytes palsu / SVG (400/415) dan file > 5 MB (413), serta tidak mengizinkan hapus media yang masih dirujuk artikel (409).
- [ ] Dokumentasi OpenAPI/Swagger aktif di `/docs` (mode non-produksi) dan `backend/README.md` menjelaskan cara setup lokal (`docker compose up -d`, migrate, seed, run dev, run tests) serta konfigurasi deploy produksi (Cloudflare R2 / Supabase / Railway / Neon).
- [ ] Frontend di `src/` tidak rusak dan tetap lulus `npm run build`.

---

# 9. URUTAN EKSEKUSI BERTAHAP (DISARANKAN UNTUK 1 AGEN + `/plan`)

1. **Tahap 1A:** Inisialisasi proyek `backend/`, `docker-compose.yml` (PostgreSQL + MinIO), `.env.example`, skema Prisma, migrasi, dan `seed.ts`.
2. **Tahap 1B:** Implementasi Auth (`username` + `password`, sesi HTTP-only cookie, RBAC) dan seluruh Public API (`/health`, `/homepage`, `/articles`, `/archive`, `/multimedia`, `/team`, `/pages`, `/contact`).
3. **Tahap 1C:** Implementasi Admin CRUD API, Storage Media (`sharp` WebP/thumbnail/OG variant + presigned video), OpenAPI `/docs`, `backend/README.md`, serta seluruh pengujian otomatis hingga semua Acceptance Criteria lulus.
