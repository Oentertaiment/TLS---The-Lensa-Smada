# Panduan Deployment Produksi (Tahap 5 — Go Live) — THE LENSA SMADA (TLS)

Dokumen ini memandu langkah demi langkah untuk menayangkan portal berita **THE LENSA SMADA (TLS)** beserta Ruang Redaksi (`/redaksi/*`) ke lingkungan produksi.

---

## Arsitektur Produksi yang Direkomendasikan

| Komponen | Rekomendasi 100% Gratis (Tanpa Kartu) | Alternatif Dedicated Container |
| :--- | :--- | :--- |
| **Database PostgreSQL 16** | **Supabase Postgres** (Gratis, Session Pooler) | Neon / Managed Postgres |
| **Object Storage (S3)** | **Supabase Storage S3** (Bucket publik `tls-media`) | Cloudflare R2 / AWS S3 |
| **Backend REST API** | **Vercel Serverless (`api/index.mjs`)** — 1 project bersama Frontend! | `backend/Dockerfile` di Railway / Render / VPS |
| **Frontend SPA** | **Vercel Hobby** (`vercel.json`) | Cloudflare Pages (`public/_redirects`) |

---

## Panduan Cepat Stack 100% Gratis Tanpa Kartu Kredit (**GitHub + Supabase + Vercel Full-Stack**)

Dengan adapter `api/index.mjs` dan `vercel.json`, Frontend SPA sekaligus Backend Fastify (`/api/v1/*` & `/sitemap.xml`) berjalan di **1 project Vercel yang sama**:
- **0 kartu kredit/ATM** (cukup login GitHub di Supabase & Vercel Hobby).
- **Otomatis Same-Origin (`*.vercel.app`)** → cookie `HttpOnly; SameSite=Lax; Secure` langsung berstatus *first-party*.
- **Tidak tidur 50 detik** seperti free PaaS container biasa.

### Langkah Ringkas:
1. **Supabase PostgreSQL (Session Pooler):**
   - Buat project gratis di Supabase (region **Singapore / `ap-southeast-1`**).
   - Klik **Connect** → salin URI tab **Session Pooler** (port `5432`, host `aws-0-<region>.pooler.supabase.com`).
   - Jalankan migrasi & seed produksi bersih dari terminal lokal:
     `npx prisma migrate deploy` dan `npm run prisma:seed:prod`.
2. **Supabase Storage S3 (`tls-media`):**
   - Buka **Storage → New bucket** → nama **`tls-media`** → centang **Public bucket** → Create.
   - Buka **Project Settings → Storage → S3 Access Keys** → buat access key baru.
3. **Import Repo di Vercel (`https://vercel.com/new`):**
   - Pilih repo GitHub Anda (Root Directory: `.`, Framework Preset: **Vite** — otomatis membaca `vercel.json`).
   - Isi **Environment Variables** berikut (untuk Production):
     - `VITE_API_MODE=rest`
     - `VITE_API_BASE_URL=/api/v1`
     - `NODE_ENV=production`
     - `TRUST_PROXY=true`
     - `BCRYPT_ROUNDS=12`
     - `SESSION_COOKIE_NAME=tls_session`
     - `SESSION_TTL_HOURS=168`
     - `SESSION_SECRET=<64-hex-acak>`
     - `IP_HASH_SALT=<64-hex-acak>`
     - `DATABASE_URL=<SUPABASE_SESSION_POOLER_URI>`
     - `CORS_ALLOWED_ORIGINS=https://<nama-app-anda>.vercel.app`
     - `SITE_PUBLIC_URL=https://<nama-app-anda>.vercel.app`
     - `S3_ENDPOINT=https://<project-ref>.storage.supabase.co/storage/v1/s3`
     - `S3_REGION=<region-supabase-mis-ap-southeast-1>`
     - `S3_BUCKET=tls-media`
     - `S3_ACCESS_KEY_ID=<S3_ACCESS_KEY_ID>`
     - `S3_SECRET_ACCESS_KEY=<S3_SECRET_ACCESS_KEY>`
     - `S3_PUBLIC_BASE_URL=https://<project-ref>.supabase.co/storage/v1/object/public/tls-media`
     - `S3_FORCE_PATH_STYLE=true`
   - Klik **Deploy**! (Jika nama domain `*.vercel.app` baru diketahui setelah deploy pertama, update `CORS_ALLOWED_ORIGINS` & `SITE_PUBLIC_URL` di Vercel lalu klik **Redeploy**).

---

## Langkah 1 — Siapkan PostgreSQL Produksi (Neon / Supabase)

1. Buat project PostgreSQL 16 di **Neon** atau **Supabase** dan salin connection string ber-SSL (`?sslmode=require`).
2. Jalankan migrasi skema dan **seed produksi bersih** (hanya 5 kategori resmi, 4 halaman institusional, dan 1 akun `SUPER_ADMIN` awal — tanpa data demo & tanpa akun dev):

```bash
cd backend
export DATABASE_URL="postgresql://user:pass@host/tls_prod?sslmode=require"
export PROD_ADMIN_USERNAME="pemred.smada"
export PROD_ADMIN_PASSWORD="<password-kuat-minimal-12-karakter>"
export PROD_ADMIN_DISPLAY_NAME="Pemimpin Redaksi TLS"

npx prisma migrate deploy
npm run prisma:seed:prod
```

> **Penting:** Jangan menjalankan `npm run prisma:seed` di produksi karena script tersebut berisi artikel demo dan akun dev default.

---

## Langkah 2 — Siapkan Object Storage Media (Cloudflare R2)

1. Buat bucket baru di Cloudflare R2, misalnya `tls-media`.
2. Hubungkan **Custom Domain** publik (mis. `https://media.thelensasmada.sch.id`) agar URL gambar & video dapat diakses pembaca.
3. Buat **R2 API Token** (izin *Object Read & Write* hanya untuk bucket `tls-media`).
4. Pasang **CORS Policy** pada bucket agar fitur unggah video presigned 3 langkah (`PUT` langsung dari browser) berjalan lancar:

```json
[
  {
    "AllowedOrigins": ["https://thelensasmada.sch.id"],
    "AllowedMethods": ["GET", "HEAD", "PUT"],
    "AllowedHeaders": ["Content-Type", "Content-Length"],
    "ExposeHeaders": ["ETag"],
    "MaxAgeSeconds": 3600
  }
]
```

---

## Langkah 3 — Deploy Backend REST API (`backend/Dockerfile`)

Deploy folder `backend/` ke **Railway**, **Render**, atau **Fly.io** menggunakan `backend/Dockerfile`, lalu atur seluruh environment variable berikut:

| Variable | Contoh Nilai Produksi | Keterangan |
| :--- | :--- | :--- |
| `NODE_ENV` | `production` | Mengaktifkan cookie `Secure`, CSP Helmet, & menonaktifkan `/docs` publik |
| `PORT` | `4000` | Disesuaikan dengan port platform |
| `TRUST_PROXY` | `true` | **Wajib `true`** di balik reverse proxy/TLS agar rate-limit & cookie akurat |
| `DATABASE_URL` | `postgresql://...?sslmode=require` | Koneksi PostgreSQL produksi |
| `CORS_ALLOWED_ORIGINS` | `https://thelensasmada.sch.id` | Domain frontend persis (tanpa trailing slash) |
| `SITE_PUBLIC_URL` | `https://thelensasmada.sch.id` | Dipakai untuk menghasilkan `<loc>` pada `/api/v1/sitemap.xml` |
| `SESSION_COOKIE_NAME` | `tls_session` | Nama cookie HTTP-only |
| `SESSION_SECRET` | *(32–64 byte hex acak)* | Hasilkan dengan `openssl rand -hex 32` |
| `SESSION_TTL_HOURS` | `168` | Masa aktif sesi (7 hari) |
| `BCRYPT_ROUNDS` | `12` | Minimal `12` di produksi |
| `IP_HASH_SALT` | *(32 byte hex acak)* | Garam hash IP untuk audit pesan kontak |
| `S3_ENDPOINT` | `https://<account-id>.r2.cloudflarestorage.com` | Endpoint S3-compatible R2 |
| `S3_REGION` | `auto` | Region R2 (`auto`) atau region AWS S3 |
| `S3_BUCKET` | `tls-media` | Nama bucket media |
| `S3_ACCESS_KEY_ID` | `<r2-access-key>` | Kredensial R2 |
| `S3_SECRET_ACCESS_KEY` | `<r2-secret-key>` | Kredensial R2 |
| `S3_PUBLIC_BASE_URL` | `https://media.thelensasmada.sch.id` | URL publik bucket (tanpa trailing slash) |
| `S3_FORCE_PATH_STYLE` | `false` | `false` untuk Cloudflare R2 / AWS S3 (`true` hanya untuk MinIO lokal) |

Setelah backend aktif, verifikasi:
- `GET https://api.thelensasmada.sch.id/api/v1/health` → `ok: true`, `database.ok: true`, `storage.ok: true`.
- `GET https://api.thelensasmada.sch.id/api/v1/sitemap.xml` → `200 OK` berformat XML valid.

> **Catatan Cookie Cross-Site:** Jika frontend (`thelensasmada.sch.id`) dan backend (`api.thelensasmada.sch.id`) berada dalam satu *registrable domain* yang sama, cookie `HttpOnly` dengan `SameSite=Lax` + `Secure` bekerja otomatis tanpa perlu cookie lintas domain.

---

## Langkah 4 — Deploy Frontend SPA (Vercel / Cloudflare Pages)

1. Hubungkan repositori root ke **Vercel** (otomatis membaca `vercel.json`) atau **Cloudflare Pages** (otomatis membaca `public/_redirects`).
2. Atur Environment Variables build:
   - `VITE_API_MODE=rest`
   - `VITE_API_BASE_URL=https://api.thelensasmada.sch.id/api/v1`
3. Build command: `npm run build` • Output directory: `dist`.
4. Perbarui baris `Sitemap:` di `public/robots.txt` agar menunjuk ke `https://api.thelensasmada.sch.id/api/v1/sitemap.xml` sebelum rilis final.

---

## Langkah 5 — DNS, HTTPS, SEO & Verifikasi Go Live

- [ ] Arahkan DNS:
  - `thelensasmada.sch.id` → Frontend (Vercel / Cloudflare Pages)
  - `api.thelensasmada.sch.id` → Backend (Railway / Render / Fly.io)
  - `media.thelensasmada.sch.id` → Cloudflare R2 Custom Domain
- [ ] Pastikan seluruh domain menggunakan **HTTPS** (sertifikat TLS aktif).
- [ ] Uji refresh langsung di URL dalam (`/artikel/<slug>`, `/redaksi/artikel`, `/tim-redaksi`) — pastikan tidak 404.
- [ ] Login ke `/login` memakai akun `SUPER_ADMIN` hasil `prisma:seed:prod`, lalu buat akun editor & reporter di `/redaksi/pengguna`.
- [ ] Publikasikan artikel perdana, lalu uji tautan di **WhatsApp / Telegram / Facebook Sharing Debugger** untuk memastikan pratinjau OpenGraph (`1200×630` JPEG/PNG) tampil sempurna.
- [ ] Daftarkan `https://api.thelensasmada.sch.id/api/v1/sitemap.xml` di **Google Search Console**.
- [ ] Verifikasi `GET /docs` tidak aktif di `NODE_ENV=production` dan tidak ada berkas `.env` yang tersimpan di Git.
