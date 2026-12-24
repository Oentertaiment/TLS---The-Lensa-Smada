# Youth Broadcasting Corporation (YBC)

**Stories • Facts • Perspectives** — *Official Student Journalism Media.*

Portal berita dan jurnalisme sekolah yang dikelola ekstrakurikuler jurnalistik. Repositori ini berisi **frontend** (tahap 1). Belum ada backend, database, API, atau layanan autentikasi eksternal. Seluruh artikel, foto, tim, dan akun adalah **konten sampel/demo**.

## Teknologi

React 19 · TypeScript · Vite 8 · Tailwind CSS v4 · React Router · Lucide React · Playwright (E2E)

## Struktur Folder

```
src/
  assets/       Gambar SVG lokal (artikel, multimedia, tim)
  components/   Komponen reusable (articles, brand, common, home, layout, multimedia)
  data/         Data dummy terstruktur (artikel, kategori, multimedia, tim, navigasi)
  hooks/        useTheme, useBookmarks, useFontScale, useReadingProgress, dll.
  pages/        16 halaman + 404
  services/     Data layer siap-API (apiClient, article/archive/multimedia/editorial/auth)
  types/        Tipe TypeScript
  utils/        Util tanggal, search, share, storage, dll.
e2e/            Suite E2E Playwright (219 test, Tier 1–5)
```

## Halaman

| Halaman | Rute |
| --- | --- |
| Homepage | `/` (alias `/homepage`) |
| Berita | `/berita` |
| Kegiatan Sekolah | `/kegiatan-sekolah` |
| Prestasi | `/prestasi` |
| Cerita Siswa | `/cerita-siswa` |
| Opini | `/opini` |
| Multimedia | `/multimedia` |
| Detail Artikel | `/artikel/:slug` (alias `/artikel`) |
| Search Results | `/search` (alias `/cari`) |
| Arsip Digital | `/arsip` (alias `/arsip-digital`) |
| Tentang Kami | `/tentang-kami` |
| Tim Redaksi | `/tim-redaksi` |
| Kontak | `/kontak` |
| Kebijakan Privasi | `/kebijakan-privasi` |
| Pedoman Redaksi | `/pedoman-redaksi` |
| Login | `/login` |

Rute lain menampilkan halaman 404.

## Palet Warna

Primary Maroon `#641E2B` · Deep Maroon `#43131D` · Charcoal `#202124` · White `#FFFFFF` · Off White `#F7F7F5` · Muted Gold `#C5A15B` · Neutral Gray `#777777`

## Fitur & Kebijakan Penyimpanan

Pencarian global, filter & sorting kategori, pagination / Muat Lebih Banyak, dark/light mode, navigasi mobile, bookmark, share WhatsApp/Facebook, salin tautan, progress baca, ukuran font, lightbox, scroll-to-top, dan Error Boundary.

`localStorage` hanya dipakai untuk preferensi frontend: `tls_theme` dan `tls_bookmarks`.

### Simulasi Demo

- **Login** hanya memiliki `Nama Pengguna` dan `Password`. Ini **simulasi** tanpa autentikasi nyata dan tanpa sesi tersimpan. Nama pengguna `gagal`, `invalid`, `error`, atau `tolak` memicu simulasi gagal. Validasi kredensial sesungguhnya harus dilakukan backend.
- **Kontak** adalah formulir demo yang divalidasi lokal dan tidak mengirim data ke jaringan.

## Menjalankan

```bash
npm install
npm run dev          # server pengembangan
npm run typecheck    # pengecekan TypeScript
npm run build        # build produksi (dist/)
npm run preview      # pratinjau build
```

## Pengujian E2E

```bash
npm run test:e2e          # seluruh suite (219 test)
npm run test:e2e:smoke    # smoke
npm run test:e2e:tier1    # Tier 1
npm run test:e2e:tier5    # Tier 5 (adversarial)
```

Membutuhkan Google Chrome terpasang. Suite memeriksa 16 rute, fitur interaktif, error konsol, gambar rusak, overflow responsif, dan aksesibilitas.

## Integrasi Backend/API Tahap Berikutnya

Seluruh akses data melewati `src/services/*`. Untuk menghubungkan backend:

1. Setel `VITE_API_BASE_URL` pada environment.
2. Ubah `API_CLIENT_CONFIG.mode` di `src/services/apiClient.ts` dari `demo` ke `rest` dan implementasikan pemanggilan HTTP pada `resolveLocalRepository`.
3. Ganti sumber data di `articleService`, `archiveService`, `multimediaService`, `editorialService`, dan `authService`.
4. Pindahkan autentikasi ke backend (sesi/token aman), jangan memvalidasi kredensial di frontend.
