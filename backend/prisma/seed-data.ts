import type {
  AccessLevel,
  EditorialRole,
  MediaKind,
  MultimediaType,
} from '@prisma/client';

export interface SeedCategory {
  slug: string;
  label: string;
  accentLabel: string;
  description: string;
  sortOrder: number;
}

export interface SeedArticleBlock {
  type: 'paragraph' | 'heading' | 'subheading' | 'blockquote' | 'image';
  text?: string;
  imageUrl?: string;
  imageAlt?: string;
  caption?: string;
  credit?: string;
}

export interface SeedArticle {
  id: string;
  slug: string;
  title: string;
  subheadline: string;
  excerpt: string;
  categorySlug: string;
  authorName: string;
  authorRole: EditorialRole;
  publishedAt: string;
  featuredImageKey: string;
  featuredImageAlt: string;
  featuredImageCaption: string;
  featuredImageCredit: string;
  blocks: SeedArticleBlock[];
  tags: string[];
  views: number;
  isBreaking?: boolean;
  isFeatured?: boolean;
  isEditorsPick?: boolean;
  isDemo: boolean;
}

export interface SeedMultimedia {
  id: string;
  type: MultimediaType;
  title: string;
  category: string;
  caption: string;
  documentedAt: string;
  creatorName: string;
  thumbnailKey: string;
  mediaKey: string;
  alt: string;
  duration?: string;
  isDemo: boolean;
}

export interface SeedEditorialMember {
  id: string;
  name: string;
  role: EditorialRole;
  roleDescription: string;
  division: string;
  bio: string;
  photoKey: string;
  photoAlt: string;
  sortOrder: number;
  isDemo: boolean;
}

export interface SeedSitePage {
  slug: 'tentang-kami' | 'pedoman-redaksi' | 'kebijakan-privasi' | 'kontak-info';
  title: string;
  contentJson: Record<string, unknown>;
}

export interface SeedUser {
  username: string;
  passwordEnvKey: 'SEED_ADMIN_PASSWORD' | 'SEED_EDITOR_PASSWORD' | 'SEED_CONTRIBUTOR_PASSWORD';
  fallbackPassword: string;
  displayName: string;
  editorialRole: EditorialRole;
  accessLevel: AccessLevel;
}

export const SEED_USERS: SeedUser[] = [
  {
    username: 'admin.tls',
    passwordEnvKey: 'SEED_ADMIN_PASSWORD',
    fallbackPassword: 'TlsAdmin!2026Dev',
    displayName: 'Nadia Kusuma',
    editorialRole: 'PEMIMPIN_EKSKUL_JURNALISTIK',
    accessLevel: 'SUPER_ADMIN',
  },
  {
    username: 'editor.tls',
    passwordEnvKey: 'SEED_EDITOR_PASSWORD',
    fallbackPassword: 'TlsEditor!2026Dev',
    displayName: 'Alya Permata',
    editorialRole: 'EDITOR',
    accessLevel: 'EDITOR',
  },
  {
    username: 'reporter.tls',
    passwordEnvKey: 'SEED_CONTRIBUTOR_PASSWORD',
    fallbackPassword: 'TlsReporter!2026Dev',
    displayName: 'Rafi Santoso',
    editorialRole: 'REPORTER',
    accessLevel: 'CONTRIBUTOR',
  },
];

export const SEED_CATEGORIES: SeedCategory[] = [
  {
    slug: 'berita',
    label: 'Berita',
    accentLabel: 'Kabar Sekolah',
    description:
      'Kabar utama, kebijakan sekolah, serta laporan aktual kegiatan akademik dan kesiswaan.',
    sortOrder: 1,
  },
  {
    slug: 'kegiatan-sekolah',
    label: 'Kegiatan Sekolah',
    accentLabel: 'Sorotan Kegiatan',
    description:
      'Liputan agenda OSIS, ekstrakurikuler, upacara, serta festival tahunan SMA Negeri 2 Baubau.',
    sortOrder: 2,
  },
  {
    slug: 'prestasi',
    label: 'Prestasi',
    accentLabel: 'Prestasi & Inspirasi',
    description:
      'Capaian membanggakan siswa, guru, dan tim SMA Negeri 2 Baubau di tingkat daerah hingga nasional.',
    sortOrder: 3,
  },
  {
    slug: 'cerita-siswa',
    label: 'Cerita Siswa',
    accentLabel: 'Potret Pelajar',
    description:
      'Kisah keseharian, pengalaman inspiratif, dan potret kehidupan pelajar SMA Negeri 2 Baubau.',
    sortOrder: 4,
  },
  {
    slug: 'opini',
    label: 'Opini',
    accentLabel: 'Tajuk & Gagasan',
    description:
      'Tajuk rencana, esai, dan sudut pandang kritis pelajar mengenai isu pendidikan dan sosial.',
    sortOrder: 5,
  },
];

export const SEED_MEDIA_DEFS: Array<{
  key: string;
  kind: MediaKind;
  mimeType: string;
  width: number;
  height: number;
}> = [
  { key: 'tls/seed/article_cover/berita-01.webp', kind: 'article_cover', mimeType: 'image/webp', width: 1600, height: 900 },
  { key: 'tls/seed/article_cover/berita-02.webp', kind: 'article_cover', mimeType: 'image/webp', width: 1600, height: 900 },
  { key: 'tls/seed/article_cover/berita-03.webp', kind: 'article_cover', mimeType: 'image/webp', width: 1600, height: 900 },
  { key: 'tls/seed/article_cover/kegiatan-01.webp', kind: 'article_cover', mimeType: 'image/webp', width: 1600, height: 900 },
  { key: 'tls/seed/article_cover/kegiatan-02.webp', kind: 'article_cover', mimeType: 'image/webp', width: 1600, height: 900 },
  { key: 'tls/seed/article_cover/kegiatan-03.webp', kind: 'article_cover', mimeType: 'image/webp', width: 1600, height: 900 },
  { key: 'tls/seed/article_cover/prestasi-01.webp', kind: 'article_cover', mimeType: 'image/webp', width: 1600, height: 900 },
  { key: 'tls/seed/article_cover/prestasi-02.webp', kind: 'article_cover', mimeType: 'image/webp', width: 1600, height: 900 },
  { key: 'tls/seed/article_cover/prestasi-03.webp', kind: 'article_cover', mimeType: 'image/webp', width: 1600, height: 900 },
  { key: 'tls/seed/article_cover/cerita-01.webp', kind: 'article_cover', mimeType: 'image/webp', width: 1600, height: 900 },
  { key: 'tls/seed/article_cover/cerita-02.webp', kind: 'article_cover', mimeType: 'image/webp', width: 1600, height: 900 },
  { key: 'tls/seed/article_cover/cerita-03.webp', kind: 'article_cover', mimeType: 'image/webp', width: 1600, height: 900 },
  { key: 'tls/seed/article_cover/opini-01.webp', kind: 'article_cover', mimeType: 'image/webp', width: 1600, height: 900 },
  { key: 'tls/seed/article_cover/opini-02.webp', kind: 'article_cover', mimeType: 'image/webp', width: 1600, height: 900 },
  { key: 'tls/seed/article_cover/opini-03.webp', kind: 'article_cover', mimeType: 'image/webp', width: 1600, height: 900 },
  { key: 'tls/seed/multimedia_photo/mm-photo-01.webp', kind: 'multimedia_photo', mimeType: 'image/webp', width: 1600, height: 1067 },
  { key: 'tls/seed/multimedia_photo/mm-photo-02.webp', kind: 'multimedia_photo', mimeType: 'image/webp', width: 1600, height: 1067 },
  { key: 'tls/seed/multimedia_photo/mm-photo-03.webp', kind: 'multimedia_photo', mimeType: 'image/webp', width: 1600, height: 1067 },
  { key: 'tls/seed/multimedia_photo/mm-photo-04.webp', kind: 'multimedia_photo', mimeType: 'image/webp', width: 1600, height: 1067 },
  { key: 'tls/seed/multimedia_photo/mm-photo-05.webp', kind: 'multimedia_photo', mimeType: 'image/webp', width: 1600, height: 1067 },
  { key: 'tls/seed/multimedia_photo/mm-photo-06.webp', kind: 'multimedia_photo', mimeType: 'image/webp', width: 1600, height: 1067 },
  { key: 'tls/seed/multimedia_photo/mm-photo-07.webp', kind: 'multimedia_photo', mimeType: 'image/webp', width: 1600, height: 1067 },
  { key: 'tls/seed/multimedia_photo/mm-photo-08.webp', kind: 'multimedia_photo', mimeType: 'image/webp', width: 1600, height: 1067 },
  { key: 'tls/seed/multimedia_video/mm-video-01.mp4', kind: 'multimedia_video', mimeType: 'video/mp4', width: 1920, height: 1080 },
  { key: 'tls/seed/multimedia_video/mm-video-02.mp4', kind: 'multimedia_video', mimeType: 'video/mp4', width: 1920, height: 1080 },
  { key: 'tls/seed/multimedia_video/mm-video-03.mp4', kind: 'multimedia_video', mimeType: 'video/mp4', width: 1920, height: 1080 },
  { key: 'tls/seed/multimedia_video/mm-video-04.mp4', kind: 'multimedia_video', mimeType: 'video/mp4', width: 1920, height: 1080 },
  { key: 'tls/seed/team_avatar/team-01.webp', kind: 'team_avatar', mimeType: 'image/webp', width: 640, height: 640 },
  { key: 'tls/seed/team_avatar/team-02.webp', kind: 'team_avatar', mimeType: 'image/webp', width: 640, height: 640 },
  { key: 'tls/seed/team_avatar/team-03.webp', kind: 'team_avatar', mimeType: 'image/webp', width: 640, height: 640 },
  { key: 'tls/seed/team_avatar/team-04.webp', kind: 'team_avatar', mimeType: 'image/webp', width: 640, height: 640 },
  { key: 'tls/seed/team_avatar/team-05.webp', kind: 'team_avatar', mimeType: 'image/webp', width: 640, height: 640 },
  { key: 'tls/seed/team_avatar/team-06.webp', kind: 'team_avatar', mimeType: 'image/webp', width: 640, height: 640 },
  { key: 'tls/seed/team_avatar/team-07.webp', kind: 'team_avatar', mimeType: 'image/webp', width: 640, height: 640 },
  { key: 'tls/seed/team_avatar/team-08.webp', kind: 'team_avatar', mimeType: 'image/webp', width: 640, height: 640 },
  { key: 'tls/seed/team_avatar/team-09.webp', kind: 'team_avatar', mimeType: 'image/webp', width: 640, height: 640 },
  { key: 'tls/seed/team_avatar/team-10.webp', kind: 'team_avatar', mimeType: 'image/webp', width: 640, height: 640 },
];

export const SEED_ARTICLES: SeedArticle[] = [
  {
    id: 'art-01',
    slug: 'pembaruan-ruang-belajar-digital-smada-2026',
    title: 'Sekolah Resmikan Pembaruan Ruang Belajar Digital dan Studio Literasi Terpadu',
    subheadline: 'Fasilitas pembelajaran berbasis perangkat kolaboratif disiapkan untuk mendukung kelas proyek lintas mata pelajaran.',
    excerpt: 'Pengaktifan ruang belajar digital baru memadukan sudut diskusi kelompok, perangkat presentasi, dan akses katalog pustaka sekolah.',
    categorySlug: 'berita',
    authorName: 'Rafi Santoso',
    authorRole: 'REPORTER',
    publishedAt: '2026-11-26T09:00:00+07:00',
    featuredImageKey: 'tls/seed/article_cover/berita-01.webp',
    featuredImageAlt: 'Tata ruang belajar digital dan studio literasi terpadu SMA Negeri 2',
    featuredImageCaption: 'Ruang belajar digital dan panel data literasi sekolah siap digunakan siswa.',
    featuredImageCredit: 'Redaksi TLS / Kirana Putri',
    blocks: [
      {
        type: 'paragraph',
        text: 'Pengelola sarana akademik memperkenalkan pembaruan dua ruang belajar digital yang dirancang untuk mendukung pembelajaran berbasis proyek dan diskusi kelompok kecil di lingkungan SMA Negeri 2.',
      },
      {
        type: 'heading',
        text: 'Integrasi Perangkat Kolaboratif dan Pustaka Kelas',
      },
      {
        type: 'paragraph',
        text: 'Setiap ruang dilengkapi meja modular yang mudah disusun ulang sesuai kebutuhan presentasi, papan tulis interaktif, serta akses katalog buku rujukan lokal. Guru mata pelajaran dapat memesan jadwal penggunaan ruang secara bergantian melalui koordinator kurikulum.',
      },
      {
        type: 'blockquote',
        text: '“Ruang belajar yang fleksibel membantu siswa berlatih menyusun argumen, mengolah data, dan mempresentasikan temuan secara kolaboratif.” — Tim Kurikulum SMA Negeri 2',
      },
      {
        type: 'subheading',
        text: 'Jadwal Pemanfaatan oleh Ekstrakurikuler',
      },
      {
        type: 'paragraph',
        text: 'Selepas jam pelajaran reguler, ruang studio literasi di sisi timur turut dibuka bagi klub riset ilmiah dan ekstrakurikuler jurnalistik untuk sesi penyuntingan naskah maupun pelatihan tata letak buletin pelajar.',
      },
    ],
    tags: ['berita sekolah', 'ruang belajar', 'literasi digital', 'kurikulum'],
    views: 2680,
    isBreaking: true,
    isFeatured: true,
    isEditorsPick: false,
    isDemo: true,
  },
  {
    id: 'art-02',
    slug: 'pekan-literasi-dan-seni-pelajar-2026',
    title: 'Pekan Literasi dan Seni Hadirkan Pameran Karya Tulis serta Panggung Ekspresi Siswa',
    subheadline: 'Kegiatan tahunan sekolah mempertemukan kelompok baca, teater, musik akustik, dan redaksi majalah dinding.',
    excerpt: 'Pembukaan Pekan Literasi dan Seni menampilkan empat zona kegiatan di lapangan utama dan koridor aula sekolah.',
    categorySlug: 'kegiatan-sekolah',
    authorName: 'Tari Lestari',
    authorRole: 'REPORTER',
    publishedAt: '2026-11-25T11:30:00+07:00',
    featuredImageKey: 'tls/seed/article_cover/kegiatan-01.webp',
    featuredImageAlt: 'Panggung Pekan Literasi dan Seni pelajar SMA Negeri 2',
    featuredImageCaption: 'Panggung utama dan empat zona pameran Pekan Literasi & Seni.',
    featuredImageCredit: 'Redaksi TLS / Dimas Aditya',
    blocks: [
      {
        type: 'paragraph',
        text: 'Suasana halaman tengah tampak semarak sejak pagi ketika panitia OSIS bersama perwakilan ekstrakurikuler membuka rangkaian Pekan Literasi dan Seni tahunan SMA Negeri 2.',
      },
      {
        type: 'heading',
        text: 'Empat Zona Eksplorasi untuk Seluruh Angkatan',
      },
      {
        type: 'paragraph',
        text: 'Panitia membagi area kegiatan ke dalam empat zona tematik agar pengunjung dapat berpindah dari panggung pembacaan puisi menuju galeri foto jurnalistik, lokakarya menulis singkat, dan pojok demonstrasi riset pelajar.',
      },
    ],
    tags: ['pekan literasi', 'seni pelajar', 'osis', 'kegiatan sekolah'],
    views: 2140,
    isBreaking: true,
    isFeatured: false,
    isEditorsPick: true,
    isDemo: true,
  },
  {
    id: 'art-03',
    slug: 'tim-olimpiade-sains-raih-medali-nasional-2026',
    title: 'Tim Olimpiade Sains SMA Negeri 2 Raih Tiga Medali pada Kompetisi Pelajar Nasional',
    subheadline: 'Perwakilan bidang Fisika, Informatika, dan Kebumian mencatatkan hasil terbaik sepanjang tiga tahun terakhir.',
    excerpt: 'Latihan terstruktur bersama alumni dan guru pembina mengantarkan tiga siswa membawa pulang medali emas dan perak.',
    categorySlug: 'prestasi',
    authorName: 'Tari Lestari',
    authorRole: 'REPORTER',
    publishedAt: '2026-11-23T14:15:00+07:00',
    featuredImageKey: 'tls/seed/article_cover/prestasi-01.webp',
    featuredImageAlt: 'Tim olimpiade sains SMA Negeri 2 menerima medali penghargaan',
    featuredImageCaption: 'Penyerahan medali kepada delegasi olimpiade sains sekolah.',
    featuredImageCredit: 'Redaksi TLS / Dimas Aditya',
    blocks: [
      {
        type: 'paragraph',
        text: 'Tiga perwakilan SMA Negeri 2 berhasil meraih satu medali emas dan dua medali perak pada ajang Olimpiade Sains Pelajar tingkat nasional yang berlangsung pekan lalu.',
      },
      {
        type: 'heading',
        text: 'Konsistensi Pembinaan Berbasis Riset Mandiri',
      },
      {
        type: 'paragraph',
        text: 'Pembina klub olimpiade menjelaskan bahwa program diskusi mingguan dan simulasi soal eksperimen menjadi kunci peningkatan ketahanan analitis peserta.',
      },
    ],
    tags: ['olimpiade sains', 'prestasi nasional', 'fisika', 'informatika'],
    views: 3120,
    isBreaking: true,
    isFeatured: false,
    isEditorsPick: true,
    isDemo: true,
  },
  {
    id: 'art-04',
    slug: 'catatan-pagi-gerbang-sekolah-dan-persahabatan',
    title: 'Catatan Pagi di Gerbang Sekolah: Ritual Kecil yang Menumbuhkan Kebersamaan',
    subheadline: 'Dari sapaan satgas kedisiplinan hingga obrolan singkat sebelum bel pertama, pagi hari menyimpan banyak kisah.',
    excerpt: 'Potret keseharian pelajar kelas X hingga XII yang mengawali hari dengan semangat literasi dan gotong royong.',
    categorySlug: 'cerita-siswa',
    authorName: 'Tari Lestari',
    authorRole: 'REPORTER',
    publishedAt: '2026-11-21T08:30:00+07:00',
    featuredImageKey: 'tls/seed/article_cover/cerita-01.webp',
    featuredImageAlt: 'Suasana pagi hari di gerbang utama SMA Negeri 2',
    featuredImageCaption: 'Siswa saling menyapa sebelum jam pelajaran pertama dimulai.',
    featuredImageCredit: 'Redaksi TLS / Dimas Aditya',
    blocks: [
      {
        type: 'paragraph',
        text: 'Pukul 06.35 WIB, koridor utama mulai ramai oleh langkah kaki siswa yang membawa buku catatan, gitar akustik, dan kotak bekal dari rumah.',
      },
      {
        type: 'paragraph',
        text: 'Kebiasaan saling menyapa antara siswa, guru piket, dan petugas kebersihan menjadi pengingat sederhana bahwa sekolah adalah ruang tumbuh bersama.',
      },
    ],
    tags: ['cerita siswa', 'kehidupan sekolah', 'persahabatan'],
    views: 1580,
    isBreaking: false,
    isFeatured: false,
    isEditorsPick: true,
    isDemo: true,
  },
  {
    id: 'art-05',
    slug: 'opini-literasi-kritis-di-arus-informasi-cepat',
    title: 'Opini: Merawat Literasi Kritis Pelajar di Tengah Arus Informasi Serba Cepat',
    subheadline: 'Kemampuan memeriksa sumber dan menimbang konteks menjadi bekal paling relevan bagi generasi pelajar digital.',
    excerpt: 'Mengapa verifikasi dua langkah sederhana sebelum membagikan tautan dapat membangun ekosistem informasi sekolah yang sehat.',
    categorySlug: 'opini',
    authorName: 'Bagas Wijaya',
    authorRole: 'REDAKTUR',
    publishedAt: '2026-11-19T16:00:00+07:00',
    featuredImageKey: 'tls/seed/article_cover/opini-01.webp',
    featuredImageAlt: 'Ilustrasi tajuk opini literasi kritis pelajar di era digital',
    featuredImageCaption: 'Literasi media membantu pelajar menyaring informasi secara objektif.',
    featuredImageCredit: 'Grafis Redaksi TLS / Kirana Putri',
    blocks: [
      {
        type: 'paragraph',
        text: 'Di linimasa media sosial, sebuah potongan kabar bisa menyebar ke ratusan grup percakapan hanya dalam hitungan menit sebelum kebenarannya sempat dikonfirmasi.',
      },
      {
        type: 'blockquote',
        text: '“Kecepatan bukan ukuran kebenaran; ketelitian memeriksa fakta adalah bentuk tanggung jawab pembaca modern.”',
      },
      {
        type: 'paragraph',
        text: 'Melalui rubrik sekolah dan diskusi kelas, pelajar dapat membiasakan diri menanyakan siapa sumbernya, kapan peristiwa terjadi, dan apakah ada perspektif pembanding.',
      },
    ],
    tags: ['opini', 'literasi digital', 'jurnalisme pelajar', 'verifikasi'],
    views: 1890,
    isBreaking: false,
    isFeatured: false,
    isEditorsPick: true,
    isDemo: true,
  },
  {
    id: 'art-06',
    slug: 'renovasi-perpustakaan-dan-zona-baca-tenang',
    title: 'Perpustakaan Sekolah Tambah Zona Baca Tenang dan Katalog Pencarian Digital',
    subheadline: 'Penataan ulang ruang baca memudahkan siswa mencari koleksi fiksi, referensi olimpiade, dan arsip karya ilmiah.',
    excerpt: 'Pengelola perpustakaan meresmikan area baca hening berkapasitas 40 kursi dan terminal pencarian buku berbasis judul dan topik.',
    categorySlug: 'berita',
    authorName: 'Rafi Santoso',
    authorRole: 'REPORTER',
    publishedAt: '2026-11-15T10:20:00+07:00',
    featuredImageKey: 'tls/seed/article_cover/berita-02.webp',
    featuredImageAlt: 'Zona baca tenang perpustakaan SMA Negeri 2 setelah penataan ulang',
    featuredImageCaption: 'Area baca baru dengan pencahayaan alami dan rak tematik.',
    featuredImageCredit: 'Redaksi TLS / Dimas Aditya',
    blocks: [
      {
        type: 'paragraph',
        text: 'Perpustakaan SMA Negeri 2 membuka zona baca tenang baru di lantai dua yang dirancang khusus bagi siswa yang mempersiapkan tugas riset dan ujian.',
      },
      {
        type: 'paragraph',
        text: 'Selain tata ruang, koleksi referensi kini terindeks dalam katalog digital lokal sehingga peminjaman buku berlangsung lebih cepat.',
      },
    ],
    tags: ['perpustakaan', 'berita sekolah', 'literasi'],
    views: 1420,
    isBreaking: false,
    isFeatured: false,
    isEditorsPick: false,
    isDemo: true,
  },
  {
    id: 'art-07',
    slug: 'lokakarya-jurnalistik-dan-fotografi-pelajar',
    title: 'Lokakarya Jurnalistik dan Fotografi Latih 60 Anggota Baru Mengolah Liputan Lapangan',
    subheadline: 'Peserta mempraktikkan teknik wawancara, penulisan lead berita, dan komposisi foto jurnalistik beretika.',
    excerpt: 'Ekstrakurikuler THE LENSA SMADA menggelar pelatihan intensif akhir pekan untuk menyiapkan reporter dan fotografer muda.',
    categorySlug: 'kegiatan-sekolah',
    authorName: 'Alya Permata',
    authorRole: 'EDITOR',
    publishedAt: '2026-11-08T13:00:00+07:00',
    featuredImageKey: 'tls/seed/article_cover/kegiatan-02.webp',
    featuredImageAlt: 'Peserta lokakarya jurnalistik dan fotografi pelajar mempraktikkan reportase',
    featuredImageCaption: 'Sesi klinik penyuntingan naskah dan ulasan foto bersama mentor.',
    featuredImageCredit: 'Redaksi TLS / Dimas Aditya',
    blocks: [
      {
        type: 'paragraph',
        text: 'Sebanyak 60 siswa kelas X dan XI mengikuti lokakarya jurnalistik dan fotografi yang diselenggarakan pengurus ekstrakurikuler THE LENSA SMADA di aula sekolah.',
      },
      {
        type: 'paragraph',
        text: 'Setiap kelompok peserta ditantang menghasilkan satu laporan singkat 300 kata beserta tiga foto liputan bertakarir lengkap.',
      },
    ],
    tags: ['jurnalistik', 'fotografi', 'lokakarya', 'ekstrakurikuler'],
    views: 1350,
    isBreaking: false,
    isFeatured: false,
    isEditorsPick: false,
    isDemo: true,
  },
  {
    id: 'art-08',
    slug: 'tim-robotika-kenalkan-purwarupa-pemantau-air',
    title: 'Tim Robotika SMADA Kenalkan Purwarupa Sensor Pemantau Kualitas Air Ramah Lingkungan',
    subheadline: 'Inovasi berbasis mikrokontroler hemat daya ini meraih juara favorit pada pameran teknologi pelajar regional.',
    excerpt: 'Purwarupa mampu membaca tingkat kekeruhan dan pH air secara berkala untuk mendukung edukasi lingkungan sekolah.',
    categorySlug: 'prestasi',
    authorName: 'Rafi Santoso',
    authorRole: 'REPORTER',
    publishedAt: '2026-10-22T15:10:00+07:00',
    featuredImageKey: 'tls/seed/article_cover/prestasi-02.webp',
    featuredImageAlt: 'Purwarupa sensor pemantau kualitas air buatan tim robotika SMADA',
    featuredImageCaption: 'Pengujian kalibrasi sensor pH dan kekeruhan di laboratorium.',
    featuredImageCredit: 'Redaksi TLS / Kirana Putri',
    blocks: [
      {
        type: 'paragraph',
        text: 'Tim ekstrakurikuler robotika berhasil mengembangkan alat pemantau kualitas air kolam edukasi sekolah menggunakan sensor pH, suhu, dan kekeruhan berbasis mikrokontroler.',
      },
      {
        type: 'paragraph',
        text: 'Karya ini mendapat apresiasi juri atas kejelasan dokumentasi teknis dan biaya perakitan yang terjangkau bagi sekolah.',
      },
    ],
    tags: ['robotika', 'inovasi', 'prestasi', 'lingkungan'],
    views: 2450,
    isBreaking: false,
    isFeatured: false,
    isEditorsPick: false,
    isDemo: true,
  },
  {
    id: 'art-09',
    slug: 'ruang-hening-di-sudut-baca-sore',
    title: 'Ruang Hening di Sudut Baca Sore: Cara Siswa Mengisi Jeda Sebelum Latihan Ekskul',
    subheadline: 'Sejumlah siswa memilih menghabiskan 45 menit selepas jam terakhir untuk membaca novel atau berdiskusi tugas.',
    excerpt: 'Kisah hangat dari lantai dua perpustakaan yang perlahan menjadi tempat singgah favorit lintas jurusan.',
    categorySlug: 'cerita-siswa',
    authorName: 'Tari Lestari',
    authorRole: 'REPORTER',
    publishedAt: '2026-10-14T16:45:00+07:00',
    featuredImageKey: 'tls/seed/article_cover/cerita-02.webp',
    featuredImageAlt: 'Siswa membaca buku di sudut baca sore perpustakaan sekolah',
    featuredImageCaption: 'Cahaya senja menyinari meja baca selepas bel pulang.',
    featuredImageCredit: 'Redaksi TLS / Dimas Aditya',
    blocks: [
      {
        type: 'paragraph',
        text: 'Ketika sebagian besar ruang kelas sudah sepi selepas pukul 15.00 WIB, beberapa kursi di sisi barat perpustakaan justru tetap terisi oleh siswa dari berbagai ekstrakurikuler.',
      },
      {
        type: 'paragraph',
        text: 'Bagi mereka, membaca beberapa bab sebelum berlatih menjadi cara efektif menenangkan pikiran setelah jadwal pelajaran padat.',
      },
    ],
    tags: ['cerita siswa', 'perpustakaan', 'literasi'],
    views: 1190,
    isBreaking: false,
    isFeatured: false,
    isEditorsPick: false,
    isDemo: true,
  },
  {
    id: 'art-10',
    slug: 'forum-koordinasi-komite-dan-orang-tua-siswa',
    title: 'Forum Koordinasi Komite dan Orang Tua Bahas Program Pendampingan Karier Kelas XII',
    subheadline: 'Rangkaian sesi konsultasi jurusan dan simulasi seleksi perguruan tinggi akan dimulai pada awal semester genap.',
    excerpt: 'Sekolah bersama perwakilan orang tua menyepakati kalender bimbingan belajar terpadu dan dialog bersama alumni.',
    categorySlug: 'berita',
    authorName: 'Rafi Santoso',
    authorRole: 'REPORTER',
    publishedAt: '2026-09-28T11:00:00+07:00',
    featuredImageKey: 'tls/seed/article_cover/berita-03.webp',
    featuredImageAlt: 'Suasana forum koordinasi komite dan orang tua siswa di aula sekolah',
    featuredImageCaption: 'Pemaparan kalender pendampingan akademik kelas XII.',
    featuredImageCredit: 'Redaksi TLS / Dimas Aditya',
    blocks: [
      {
        type: 'paragraph',
        text: 'Manajemen sekolah dan komite menyelenggarakan forum koordinasi terbuka guna menyelaraskan program pendampingan studi lanjut bagi seluruh siswa kelas XII.',
      },
      {
        type: 'paragraph',
        text: 'Salah satu agenda utama adalah menghadirkan alumni lintas bidang untuk berbagi gambaran nyata kehidupan kampus dan dunia kerja.',
      },
    ],
    tags: ['berita sekolah', 'kelas xii', 'komite', 'alumni'],
    views: 1310,
    isBreaking: false,
    isFeatured: false,
    isEditorsPick: false,
    isDemo: true,
  },
  {
    id: 'art-11',
    slug: 'musyawarah-kerja-osis-mpk-rencana-tahunan',
    title: 'Musyawarah Kerja OSIS dan MPK Tetapkan 12 Agenda Prioritas Tahun Pelajaran Baru',
    subheadline: 'Fokus program diarahkan pada penguatan literasi, kepedulian lingkungan, dan kolaborasi antar-ekstrakurikuler.',
    excerpt: 'Sidang pleno menetapkan kalender kegiatan terbuka agar seluruh warga sekolah dapat memantau jadwal acara lebih awal.',
    categorySlug: 'kegiatan-sekolah',
    authorName: 'Bagas Wijaya',
    authorRole: 'REDAKTUR',
    publishedAt: '2026-09-12T14:30:00+07:00',
    featuredImageKey: 'tls/seed/article_cover/kegiatan-03.webp',
    featuredImageAlt: 'Pengurus OSIS dan MPK mempresentasikan rencana kerja tahunan',
    featuredImageCaption: 'Presentasi rancangan agenda kegiatan OSIS dan MPK.',
    featuredImageCredit: 'Redaksi TLS / Dimas Aditya',
    blocks: [
      {
        type: 'paragraph',
        text: 'Pengurus OSIS dan MPK periode baru merampungkan Musyawarah Kerja tahunan dengan menetapkan 12 agenda prioritas lintas bidang.',
      },
      {
        type: 'paragraph',
        text: 'Kalender kegiatan akan diterbitkan berkala melalui portal THE LENSA SMADA agar koordinasi jadwal kelas dan lomba berjalan selaras.',
      },
    ],
    tags: ['osis', 'mpk', 'kegiatan sekolah'],
    views: 1240,
    isBreaking: false,
    isFeatured: false,
    isEditorsPick: false,
    isDemo: true,
  },
  {
    id: 'art-12',
    slug: 'tim-debat-bahasa-indonesia-melaju-ke-final',
    title: 'Tim Debat Bahasa Indonesia Melaju ke Babak Final Kompetisi Pelajar Provinsi',
    subheadline: 'Argumentasi terstruktur mengenai etika kecerdasan buatan di pendidikan mengantarkan tim unggul tiga ronde beruntun.',
    excerpt: 'Tiga pembicara muda SMADA mendapat nilai tertinggi pada aspek ketajaman data dan kesantunan sanggahan.',
    categorySlug: 'prestasi',
    authorName: 'Alya Permata',
    authorRole: 'EDITOR',
    publishedAt: '2026-08-24T13:20:00+07:00',
    featuredImageKey: 'tls/seed/article_cover/prestasi-03.webp',
    featuredImageAlt: 'Tim debat bahasa Indonesia SMA Negeri 2 saat babak semifinal provinsi',
    featuredImageCaption: 'Sesi penyusunan argumen sebelum mosi babak semifinal.',
    featuredImageCredit: 'Redaksi TLS / Dimas Aditya',
    blocks: [
      {
        type: 'paragraph',
        text: 'Tim debat bahasa Indonesia SMA Negeri 2 memastikan tiket ke babak final tingkat provinsi setelah memenangi tiga ronde penyisihan tanpa kekalahan.',
      },
      {
        type: 'paragraph',
        text: 'Mosi mengenai pemanfaatan teknologi kecerdasan buatan secara bertanggung jawab di kelas menjadi panggung terbaik tim pada semifinal.',
      },
    ],
    tags: ['debat', 'prestasi', 'bahasa indonesia'],
    views: 1760,
    isBreaking: false,
    isFeatured: false,
    isEditorsPick: false,
    isDemo: true,
  },
  {
    id: 'art-13',
    slug: 'opini-mengatur-ritme-gawai-di-ruang-belajar',
    title: 'Opini: Mengatur Ritme Gawai agar Tetap Menjadi Alat Bantu, Bukan Pengalih Fokus',
    subheadline: 'Kesepakatan sederhana bersama di dalam kelas jauh lebih efektif dibanding larangan kaku tanpa dialog.',
    excerpt: 'Refleksi pelajar tentang membangun jeda bebas notifikasi selama sesi diskusi dan latihan mandiri.',
    categorySlug: 'opini',
    authorName: 'Nadia Kusuma',
    authorRole: 'PEMIMPIN_EKSKUL_JURNALISTIK',
    publishedAt: '2025-11-18T09:45:00+07:00',
    featuredImageKey: 'tls/seed/article_cover/opini-02.webp',
    featuredImageAlt: 'Ilustrasi manajemen penggunaan gawai di ruang belajar siswa',
    featuredImageCaption: 'Keseimbangan digital membantu kualitas konsentrasi di kelas.',
    featuredImageCredit: 'Grafis Redaksi TLS / Kirana Putri',
    blocks: [
      {
        type: 'paragraph',
        text: 'Gawai telah membantu pelajar mengakses kamus, jurnal ilmiah, dan materi presentasi dalam sekejap, namun notifikasi yang terus berdatangan sering memecah konsentrasi belajar.',
      },
      {
        type: 'paragraph',
        text: 'Menerapkan mode senyap terencana selama 40 menit sesi inti terbukti membantu diskusi kelas berlangsung lebih hidup.',
      },
    ],
    tags: ['opini', 'gawai', 'belajar'],
    views: 1520,
    isBreaking: false,
    isFeatured: false,
    isEditorsPick: false,
    isDemo: true,
  },
  {
    id: 'art-14',
    slug: 'di-balik-latihan-senja-ekstrakurikuler-sekolah',
    title: 'Di Balik Latihan Senja: Cerita Disiplin dan Tawa Siswa di Lapangan Sekolah',
    subheadline: 'Dari paskibra, paduan suara, hingga tim basket, sore hari adalah ruang menempa ketekunan di luar buku teks.',
    excerpt: 'Menyusuri sudut-sudut lapangan saat jam ekstrakurikuler berlangsung penuh semangat kebersamaan.',
    categorySlug: 'cerita-siswa',
    authorName: 'Tari Lestari',
    authorRole: 'REPORTER',
    publishedAt: '2025-10-10T17:10:00+07:00',
    featuredImageKey: 'tls/seed/article_cover/cerita-03.webp',
    featuredImageAlt: 'Kegiatan latihan sore berbagai ekstrakurikuler di lapangan sekolah',
    featuredImageCaption: 'Semangat kolaborasi siswa pada sesi latihan ekstrakurikuler.',
    featuredImageCredit: 'Redaksi TLS / Dimas Aditya',
    blocks: [
      {
        type: 'paragraph',
        text: 'Setiap Rabu dan Jumat sore, lapangan utama berubah menjadi ruang latihan bersama berbagai ekstrakurikuler dengan irama yang saling melengkapi.',
      },
      {
        type: 'paragraph',
        text: 'Di sana siswa belajar manajemen waktu, sportivitas, serta rasa saling menghargai antar-angkatan.',
      },
    ],
    tags: ['cerita siswa', 'ekstrakurikuler', 'kebersamaan'],
    views: 1105,
    isBreaking: false,
    isFeatured: false,
    isEditorsPick: false,
    isDemo: true,
  },
  {
    id: 'art-15',
    slug: 'opini-menjaga-ruang-pendapat-siswa-yang-santun',
    title: 'Opini: Menjaga Ruang Pendapat Siswa agar Tetap Kritis, Santun, dan Berbasis Data',
    subheadline: 'Perbedaan gagasan di lingkungan sekolah adalah latihan demokrasi paling nyata ketika disampaikan secara jernih.',
    excerpt: 'Catatan arsip redaksi tentang etika menulis kolom opini pelajar yang konstruktif.',
    categorySlug: 'opini',
    authorName: 'Bagas Wijaya',
    authorRole: 'REDAKTUR',
    publishedAt: '2024-11-20T10:00:00+07:00',
    featuredImageKey: 'tls/seed/article_cover/opini-03.webp',
    featuredImageAlt: 'Ilustrasi dialog dan ruang pendapat pelajar SMA Negeri 2',
    featuredImageCaption: 'Gagasan kritis yang ditopang data memperkaya budaya sekolah.',
    featuredImageCredit: 'Grafis Redaksi TLS / Kirana Putri',
    blocks: [
      {
        type: 'paragraph',
        text: 'Media sekolah hadir bukan sekadar sebagai papan pengumuman, melainkan forum tempat gagasan siswa diuji secara terbuka dengan argumen yang jernih dan menghormati sesama.',
      },
      {
        type: 'paragraph',
        text: 'Kritik yang disertai usulan solusi konkret selalu membuka pintu dialog yang jauh lebih produktif.',
      },
    ],
    tags: ['opini', 'etika', 'jurnalisme pelajar'],
    views: 980,
    isBreaking: false,
    isFeatured: false,
    isEditorsPick: false,
    isDemo: true,
  },
];

export const SEED_MULTIMEDIA: SeedMultimedia[] = [
  {
    id: 'mm-01',
    type: 'photo',
    title: 'Pembukaan Pekan Literasi dan Seni SMADA',
    category: 'Kegiatan Sekolah',
    caption: 'Dokumentasi pembukaan Pekan Literasi dan Seni di lapangan utama sekolah yang diikuti perwakilan seluruh kelas.',
    documentedAt: '2026-11-24T09:00:00+07:00',
    creatorName: 'Dimas Aditya',
    thumbnailKey: 'tls/seed/multimedia_photo/mm-photo-01.webp',
    mediaKey: 'tls/seed/multimedia_photo/mm-photo-01.webp',
    alt: 'Foto dokumentasi pembukaan Pekan Literasi dan Seni SMADA',
    isDemo: true,
  },
  {
    id: 'mm-02',
    type: 'photo',
    title: 'Pameran Majalah Dinding dan Foto Jurnalistik',
    category: 'Kegiatan Sekolah',
    caption: 'Papan pameran karya tulis, kliping berita pelajar, dan foto dokumenter di koridor aula pada sesi kunjungan orang tua.',
    documentedAt: '2026-11-14T11:30:00+07:00',
    creatorName: 'Dimas Aditya',
    thumbnailKey: 'tls/seed/multimedia_photo/mm-photo-02.webp',
    mediaKey: 'tls/seed/multimedia_photo/mm-photo-02.webp',
    alt: 'Foto pameran majalah dinding dan karya fotografi pelajar',
    isDemo: true,
  },
  {
    id: 'mm-03',
    type: 'photo',
    title: 'Penganugerahan Medali Olimpiade Sains Pelajar',
    category: 'Prestasi',
    caption: 'Momen penyerahan piagam dan medali penghargaan kepada perwakilan tim olimpiade sains tingkat nasional.',
    documentedAt: '2026-11-22T14:00:00+07:00',
    creatorName: 'Dimas Aditya',
    thumbnailKey: 'tls/seed/multimedia_photo/mm-photo-03.webp',
    mediaKey: 'tls/seed/multimedia_photo/mm-photo-03.webp',
    alt: 'Foto podium penyerahan medali olimpiade sains pelajar',
    isDemo: true,
  },
  {
    id: 'mm-04',
    type: 'photo',
    title: 'Uji Purwarupa Sensor Tim Robotika',
    category: 'Prestasi',
    caption: 'Tim ekstrakurikuler robotika melakukan kalibrasi sensor pemantau kualitas air di laboratorium teknik sekolah.',
    documentedAt: '2026-10-19T15:20:00+07:00',
    creatorName: 'Kirana Putri',
    thumbnailKey: 'tls/seed/multimedia_photo/mm-photo-04.webp',
    mediaKey: 'tls/seed/multimedia_photo/mm-photo-04.webp',
    alt: 'Foto pengujian purwarupa robotika pemantau air di laboratorium',
    isDemo: true,
  },
  {
    id: 'mm-05',
    type: 'photo',
    title: 'Wawancara Khusus Pengelolaan Ruang Baca',
    category: 'Liputan Khusus',
    caption: 'Reporter TLS mewawancarai pengelola perpustakaan mengenai penataan zona baca tenang dan katalog digital siswa.',
    documentedAt: '2026-11-18T10:15:00+07:00',
    creatorName: 'Rafi Santoso',
    thumbnailKey: 'tls/seed/multimedia_photo/mm-photo-05.webp',
    mediaKey: 'tls/seed/multimedia_photo/mm-photo-05.webp',
    alt: 'Foto sesi wawancara liputan khusus reporter TLS dengan narasumber',
    isDemo: true,
  },
  {
    id: 'mm-06',
    type: 'photo',
    title: 'Rapat Proyeksi dan Penyuntingan Redaksi TLS',
    category: 'Liputan Khusus',
    caption: 'Suasana meja redaksi mingguan saat menyusun prioritas berita utama dan memeriksa draf naskah sebelum terbit.',
    documentedAt: '2026-11-05T16:00:00+07:00',
    creatorName: 'Bagas Wijaya',
    thumbnailKey: 'tls/seed/multimedia_photo/mm-photo-06.webp',
    mediaKey: 'tls/seed/multimedia_photo/mm-photo-06.webp',
    alt: 'Foto rapat redaksi mingguan THE LENSA SMADA',
    isDemo: true,
  },
  {
    id: 'mm-07',
    type: 'photo',
    title: 'Seri Dokumenter Arsitektur Gedung Utama',
    category: 'Dokumenter',
    caption: 'Potret fasad bersejarah gedung utama sekolah yang menjadi saksi perjalanan lintas angkatan siswa SMA Negeri 2.',
    documentedAt: '2026-08-17T08:00:00+07:00',
    creatorName: 'Dimas Aditya',
    thumbnailKey: 'tls/seed/multimedia_photo/mm-photo-07.webp',
    mediaKey: 'tls/seed/multimedia_photo/mm-photo-07.webp',
    alt: 'Foto dokumenter fasad pilar gedung utama SMA Negeri 2',
    isDemo: true,
  },
  {
    id: 'mm-08',
    type: 'photo',
    title: 'Digitalisasi Arsip Cetak dan Kliping 2024–2026',
    category: 'Dokumenter',
    caption: 'Dokumentasi proses pengarsipan majalah dinding dan kliping berita pelajar ke dalam katalog Arsip Digital TLS.',
    documentedAt: '2025-11-12T13:45:00+07:00',
    creatorName: 'Siti Rahmawati',
    thumbnailKey: 'tls/seed/multimedia_photo/mm-photo-08.webp',
    mediaKey: 'tls/seed/multimedia_photo/mm-photo-08.webp',
    alt: 'Foto koleksi bundel arsip cetak edisi 2024 hingga 2026',
    isDemo: true,
  },
  {
    id: 'mm-09',
    type: 'video',
    title: 'Sorotan Video: Pekan Literasi dan Seni SMADA',
    category: 'Kegiatan Sekolah',
    caption: 'Rekaman kilas balik rangkaian panggung ekspresi, diskusi buku, dan bazar karya tulis pelajar.',
    documentedAt: '2026-11-25T16:30:00+07:00',
    creatorName: 'Fajar Nugroho',
    thumbnailKey: 'tls/seed/multimedia_photo/mm-photo-01.webp',
    mediaKey: 'tls/seed/multimedia_video/mm-video-01.mp4',
    alt: 'Poster video dokumentasi sorotan Pekan Literasi dan Seni SMADA berdurasi 03:42',
    duration: '03:42',
    isDemo: true,
  },
  {
    id: 'mm-10',
    type: 'video',
    title: 'Profil Video: Persiapan Tim Olimpiade & Robotika',
    category: 'Prestasi',
    caption: 'Wawancara singkat bersama peraih medali sains dan tim robotika mengenai manajemen waktu belajar dan latihan mandiri.',
    documentedAt: '2026-11-10T15:00:00+07:00',
    creatorName: 'Fajar Nugroho',
    thumbnailKey: 'tls/seed/multimedia_photo/mm-photo-03.webp',
    mediaKey: 'tls/seed/multimedia_video/mm-video-02.mp4',
    alt: 'Poster video profil tim olimpiade dan robotika berdurasi 04:15',
    duration: '04:15',
    isDemo: true,
  },
  {
    id: 'mm-11',
    type: 'video',
    title: 'Liputan Khusus: Dapur Redaksi THE LENSA SMADA',
    category: 'Liputan Khusus',
    caption: 'Penelusuran proses produksi berita pelajar mulai dari liputan lapangan, penulisan naskah, hingga pemeriksaan fakta oleh editor.',
    documentedAt: '2026-09-20T13:10:00+07:00',
    creatorName: 'Fajar Nugroho',
    thumbnailKey: 'tls/seed/multimedia_photo/mm-photo-06.webp',
    mediaKey: 'tls/seed/multimedia_video/mm-video-03.mp4',
    alt: 'Poster video liputan khusus dapur redaksi THE LENSA SMADA berdurasi 05:08',
    duration: '05:08',
    isDemo: true,
  },
  {
    id: 'mm-12',
    type: 'video',
    title: 'Dokumenter Mini: Sudut Baca dari Masa ke Masa',
    category: 'Dokumenter',
    caption: 'Kilas sejarah perkembangan perpustakaan sekolah dan peran klub literasi dalam merawat budaya membaca warga sekolah.',
    documentedAt: '2025-10-18T10:40:00+07:00',
    creatorName: 'Fajar Nugroho',
    thumbnailKey: 'tls/seed/multimedia_photo/mm-photo-07.webp',
    mediaKey: 'tls/seed/multimedia_video/mm-video-04.mp4',
    alt: 'Poster video dokumenter mini sejarah sudut baca sekolah berdurasi 02:54',
    duration: '02:54',
    isDemo: true,
  },
  {
    id: 'mm-13',
    type: 'photo',
    title: 'Arsip Foto: Kegiatan Jurnalistik Angkatan Pertama',
    category: 'Arsip Foto',
    caption: 'Dokumentasi arsip foto kegiatan liputan awal ekstrakurikuler jurnalistik sekolah yang tersimpan dalam koleksi redaksi.',
    documentedAt: '2024-11-15T09:00:00+07:00',
    creatorName: 'Dimas Aditya',
    thumbnailKey: 'tls/seed/multimedia_photo/mm-photo-08.webp',
    mediaKey: 'tls/seed/multimedia_photo/mm-photo-08.webp',
    alt: 'Arsip foto kegiatan jurnalistik angkatan pertama SMADA',
    isDemo: true,
  },
];

export const SEED_EDITORIAL_TEAM: SeedEditorialMember[] = [
  {
    id: 'team-01',
    name: 'Nadia Kusuma',
    role: 'PEMIMPIN_EKSKUL_JURNALISTIK',
    roleDescription:
      'Memimpin koordinasi program ekstrakurikuler jurnalistik, rapat proyeksi mingguan, serta menjaga standar etika dan independensi redaksi sekolah.',
    division: 'Pimpinan Umum & Redaksi',
    bio: 'Siswa kelas XII yang memimpin rapat koordinasi lintas divisi THE LENSA SMADA dan membimbing kaderisasi anggota baru.',
    photoKey: 'tls/seed/team_avatar/team-01.webp',
    photoAlt: 'Potret Nadia Kusuma, Pemimpin Ekskul Jurnalistik THE LENSA SMADA',
    sortOrder: 1,
    isDemo: true,
  },
  {
    id: 'team-02',
    name: 'Bagas Wijaya',
    role: 'REDAKTUR',
    roleDescription:
      'Menyusun kalender liputan tiap rubrik, membagi penugasan reporter, serta memastikan keseimbangan sudut pandang berita utama.',
    division: 'Meja Redaktur Berita & Opini',
    bio: 'Bertanggung jawab atas penjadwalan penerbitan artikel Berita, Kegiatan Sekolah, dan Opini di redaksi TLS.',
    photoKey: 'tls/seed/team_avatar/team-02.webp',
    photoAlt: 'Potret Bagas Wijaya, Redaktur THE LENSA SMADA',
    sortOrder: 2,
    isDemo: true,
  },
  {
    id: 'team-03',
    name: 'Alya Permata',
    role: 'EDITOR',
    roleDescription:
      'Melakukan penyuntingan bahasa Indonesia baku, verifikasi fakta, pengecekan kutipan narasumber, dan kesesuaian pedoman redaksi.',
    division: 'Penyuntingan & Verifikasi Fakta',
    bio: 'Memeriksa kelengkapan unsur 5W+1H, akurasi ejaan, serta kelayakan judul sebelum naskah ditayangkan ke portal.',
    photoKey: 'tls/seed/team_avatar/team-03.webp',
    photoAlt: 'Potret Alya Permata, Editor THE LENSA SMADA',
    sortOrder: 3,
    isDemo: true,
  },
  {
    id: 'team-04',
    name: 'Rafi Santoso',
    role: 'REPORTER',
    roleDescription:
      'Melakukan peliputan lapangan, wawancara narasumber guru dan siswa, serta menyusun laporan berita faktual dari lokasi kegiatan.',
    division: 'Peliputan Berita & Akademik',
    bio: 'Aktif meliput agenda akademik, pembaruan fasilitas belajar, dan forum komunikasi warga sekolah.',
    photoKey: 'tls/seed/team_avatar/team-04.webp',
    photoAlt: 'Potret Rafi Santoso, Reporter THE LENSA SMADA',
    sortOrder: 4,
    isDemo: true,
  },
  {
    id: 'team-05',
    name: 'Tari Lestari',
    role: 'REPORTER',
    roleDescription:
      'Menulis feature human-interest, profil prestasi pelajar, dan kisah keseharian kegiatan ekstrakurikuler di lingkungan sekolah.',
    division: 'Peliputan Cerita Siswa & Prestasi',
    bio: 'Menggarap rubrik Cerita Siswa dan Prestasi dengan pendekatan naratif yang hangat serta berimbang.',
    photoKey: 'tls/seed/team_avatar/team-05.webp',
    photoAlt: 'Potret Tari Lestari, Reporter THE LENSA SMADA',
    sortOrder: 5,
    isDemo: true,
  },
  {
    id: 'team-06',
    name: 'Dimas Aditya',
    role: 'FOTOGRAFER',
    roleDescription:
      'Mengabadikan momen penting kegiatan sekolah, menyusun takarir foto jurnalistik, dan mengelola arsip dokumentasi visual.',
    division: 'Divisi Fotografi Jurnalistik',
    bio: 'Memastikan setiap berita utama dan galeri multimedia memiliki dokumentasi visual yang informatif dengan kredit jelas.',
    photoKey: 'tls/seed/team_avatar/team-06.webp',
    photoAlt: 'Potret Dimas Aditya, Fotografer THE LENSA SMADA',
    sortOrder: 6,
    isDemo: true,
  },
  {
    id: 'team-07',
    name: 'Fajar Nugroho',
    role: 'VIDEOGRAFER',
    roleDescription:
      'Memproduksi video liputan pendek, dokumenter mini sekolah, serta mengatur kualitas audio dan visual dokumentasi multimedia.',
    division: 'Divisi Video & Dokumenter',
    bio: 'Menyusun naskah visual dan rekaman dokumenter kegiatan tahunan serta profil inspiratif pelajar SMADA.',
    photoKey: 'tls/seed/team_avatar/team-07.webp',
    photoAlt: 'Potret Fajar Nugroho, Videografer THE LENSA SMADA',
    sortOrder: 7,
    isDemo: true,
  },
  {
    id: 'team-08',
    name: 'Kirana Putri',
    role: 'DESAINER',
    roleDescription:
      'Merancang tata letak infografis editorial, ilustrasi tajuk, denah liputan, serta menjaga konsistensi identitas visual TLS.',
    division: 'Tata Letak & Grafis Editorial',
    bio: 'Mengembangkan ilustrasi visual dan infografis pendukung artikel agar data sekolah mudah dipahami pembaca.',
    photoKey: 'tls/seed/team_avatar/team-08.webp',
    photoAlt: 'Potret Kirana Putri, Desainer THE LENSA SMADA',
    sortOrder: 8,
    isDemo: true,
  },
  {
    id: 'team-09',
    name: 'Siti Rahmawati',
    role: 'ANGGOTA_TIM',
    roleDescription:
      'Membantu riset data latar berita, transkripsi hasil wawancara, serta pengelolaan indeks Arsip Digital lintas semester.',
    division: 'Riset & Arsip Digital',
    bio: 'Mendukung tim redaksi dalam pencatatan kliping, klasifikasi rubrik, dan penelusuran arsip edisi terdahulu.',
    photoKey: 'tls/seed/team_avatar/team-09.webp',
    photoAlt: 'Potret Siti Rahmawati, Anggota tim THE LENSA SMADA',
    sortOrder: 9,
    isDemo: true,
  },
  {
    id: 'team-10',
    name: 'Hendra Pratama',
    role: 'ANGGOTA_TIM',
    roleDescription:
      'Mendukung logistik peliputan acara sekolah, koordinasi jadwal narasumber, dan distribusi buletin informasi siswa.',
    division: 'Operasional & Publikasi Redaksi',
    bio: 'Berperan aktif membantu kelancaran liputan festival sekolah serta pencatatan umpan balik pembaca.',
    photoKey: 'tls/seed/team_avatar/team-10.webp',
    photoAlt: 'Potret Hendra Pratama, Anggota tim THE LENSA SMADA',
    sortOrder: 10,
    isDemo: true,
  },
];

export const SEED_SITE_PAGES: SeedSitePage[] = [
  {
    slug: 'tentang-kami',
    title: 'Tentang Kami',
    contentJson: {
      title: 'Tentang Kami',
      subtitle: 'Profil Ekstrakurikuler Jurnalistik',
      tagline: 'Stories • Facts • Perspectives',
      descriptionLabel: 'Media Jurnalisme Resmi Pelajar SMA Negeri 2 Baubau',
      summary:
        'THE LENSA SMADA (TLS) adalah portal jurnalisme dan berita resmi sekolah yang dikelola oleh ekstrakurikuler jurnalistik SMA Negeri 2 Baubau sebagai ruang informasi faktual, dokumentasi kegiatan, dan wadah gagasan pelajar bagi siswa, guru, orang tua, alumni, serta masyarakat umum.',
      vision:
        'Menjadi media jurnalisme pelajar yang kredibel, beretika, informatif, dan inspiratif dalam merekam denyut kehidupan serta prestasi warga sekolah.',
      mission: [
        'Menyajikan berita dan laporan kegiatan sekolah secara akurat, berimbang, dan terverifikasi.',
        'Mengembangkan keterampilan menulis, reportase, fotografi, videografi, serta literasi media bagi anggota ekstrakurikuler.',
        'Menghadirkan ruang cerita siswa dan kolom opini yang santun, kritis, dan membangun budaya dialog.',
        'Merawat arsip digital publikasi sekolah agar mudah diakses lintas angkatan.',
      ],
      history: [
        'Berawal dari buletin cetak dan majalah dinding mingguan ekstrakurikuler jurnalistik sekolah, para anggota jurnalistik pelajar berinisiatif memperluas jangkauan informasi ke format portal digital terstruktur.',
        'Nama THE LENSA SMADA (TLS) dipilih sebagai cerminan ketelitian melihat fakta di lapangan (lensa) serta keterbukaan terhadap beragam kisah dan sudut pandang warga sekolah.',
      ],
      principles: [
        {
          title: 'Verifikasi dan Akurasi',
          description:
            'Setiap informasi diperiksa ulang bersama narasumber terkait dan disunting oleh editor sebelum diterbitkan.',
        },
        {
          title: 'Keberimbangan Narasumber',
          description:
            'Liputan kebijakan atau isu lingkungan sekolah memberi ruang setara bagi perspektif siswa, guru, maupun pembina.',
        },
        {
          title: 'Independensi dan Etika Pelajar',
          description:
            'Jurnalistik menolak plagiarisme, menjaga kerahasiaan data pribadi siswa, dan selalu mencantumkan kredit karya visual.',
        },
        {
          title: 'Kejernihan Bahasa Jurnalistik',
          description:
            'Naskah ditulis dengan bahasa Indonesia yang efektif, lugas, dan mudah dipahami seluruh kalangan pembaca.',
        },
      ],
      demoNotice: 'Data resmi jurnalistik THE LENSA SMADA (TLS) yang disajikan melalui Backend REST API.',
    },
  },
  {
    slug: 'pedoman-redaksi',
    title: 'Pedoman Jurnalis',
    contentJson: {
      title: 'Pedoman Jurnalis',
      subtitle: 'Kode Etik Jurnalistik Sekolah & Standar Publikasi',
      intro:
        'Pedoman Jurnalis THE LENSA SMADA menjadi acuan bagi seluruh reporter, editor, fotografer, videografer, desainer, dan kontributor siswa dalam memproduksi karya jurnalistik yang bertanggung jawab.',
      sections: [
        {
          id: 'verifikasi-fakta',
          title: '1. Verifikasi Fakta dan Keakuratan Data',
          points: [
            'Reporter wajib mengonfirmasi tanggal, lokasi, nama narasumber, dan kutipan langsung sebelum naskah dikirim ke meja editor.',
            'Opini atau esai siswa harus membedakan secara tegas antara fakta terverifikasi dan pandangan pribadi penulis.',
          ],
        },
        {
          id: 'keberimbangan-hak-jawab',
          title: '2. Keberimbangan Berita dan Hak Jawab',
          points: [
            'Berita yang menyangkut kebijakan atau kepentingan bersama wajib memuat konfirmasi lebih dari satu pihak.',
            'Warga sekolah yang menemukan kekeliruan faktual berhak mengajukan hak jawab atau permohonan ralat melalui kanal kontak jurnalis.',
          ],
        },
        {
          id: 'etika-visual-kredit',
          title: '3. Etika Dokumentasi Visual dan Kredit Karya',
          points: [
            'Pengambilan foto maupun video di lingkungan sekolah dilakukan dengan izin kegiatan serta menghormati privasi subjek.',
            'Setiap foto, poster video, dan infografis wajib mencantumkan takarir yang informatif serta kredit pembuat karya.',
          ],
        },
        {
          id: 'anti-plagiarisme',
          title: '4. Orisinalitas Naskah dan Anti-Plagiarisme',
          points: [
            'Seluruh artikel, esai, dan karya multimedia merupakan hasil liputan atau olah kreatif asli tim jurnalis dan kontributor siswa.',
            'Pengutipan rujukan data atau pernyataan pihak lain wajib menyebutkan sumber secara jelas.',
          ],
        },
      ],
      demoNotice: 'Pedoman ini berlaku untuk seluruh publikasi portal THE LENSA SMADA (TLS).',
    },
  },
  {
    slug: 'kebijakan-privasi',
    title: 'Kebijakan Privasi',
    contentJson: {
      title: 'Kebijakan Privasi',
      subtitle: 'Bagaimana Kami Menjaga Data & Kenyamananmu',
      updatedAt: '2026-12-26',
      intro:
        'THE LENSA SMADA (TLS) menghargai privasi setiap pembaca—siswa, guru, orang tua, alumni, dan masyarakat umum.',
      sections: [
        {
          id: 'pengelolaan-kontak',
          title: '1. Pesan dari Formulir Kontak',
          body: 'Nama, email, dan isi pesan yang kamu kirim lewat formulir kontak hanya dipakai oleh tim jurnalis untuk membalas masukan, koreksi berita, atau permintaan liputan.',
        },
        {
          id: 'preferensi-lokal',
          title: '2. Menyimpan Pilihan Pribadi di Perangkatmu',
          body: 'Website ini hanya menyimpan pilihan tampilan (terang atau gelap) dan daftar berita yang kamu simpan supaya tetap rapi saat kamu membukanya lagi.',
        },
        {
          id: 'perlindungan-media',
          title: '3. Keamanan Lokasi pada Foto',
          body: 'Sebelum ditayangkan, data lokasi yang menempel pada foto dihapus secara otomatis agar tempat dan privasi siswa tetap aman.',
        },
      ],
      storageKeys: [
        {
          key: 'tls_theme',
          purpose:
            'Mengingat apakah kamu lebih suka tampilan layar terang atau gelap saat membuka website ini lagi.',
        },
        {
          key: 'tls_bookmarks',
          purpose:
            'Menyimpan daftar berita yang kamu tandai agar bisa dibaca kembali kapan saja.',
        },
      ],
      demoNotice: 'Kebijakan privasi resmi website THE LENSA SMADA (TLS).',
    },
  },
  {
    slug: 'kontak-info',
    title: 'Info Kontak',
    contentJson: {
      email: 'redaksi@thelensa-smada.sch.id',
      address:
        'SMA Negeri 2 Baubau — Jl. Betoambari No. 67, Kel. Tanganapada, Kec. Murhum, Kota Baubau, Sulawesi Tenggara 93725',
      operationalHours:
        'Senin – Jumat, pukul 14.30 – 17.00 WITA (Jam Ekstrakurikuler)',
      channels: [
        {
          label: 'Surel Jurnalis',
          value: 'redaksi@thelensa-smada.sch.id',
          note: 'Untuk pengiriman rilis kegiatan, naskah opini siswa, dan hak jawab.',
        },
        {
          label: 'Alamat Sekolah & Sekretariat Jurnalis',
          value:
            'SMA Negeri 2 Baubau — Jl. Betoambari No. 67, Kel. Tanganapada, Kec. Murhum, Kota Baubau, Sulawesi Tenggara 93725',
          note: 'Ruang Ekstrakurikuler Jurnalistik SMA Negeri 2 Baubau.',
        },
        {
          label: 'Instagram & YouTube Resmi',
          value: '@jurnalistik_smadabaubau • YouTube @JurnalisSmada',
          note: 'Kanal publikasi media sosial resmi ekstrakurikuler jurnalistik SMA Negeri 2 Baubau.',
        },
      ],
      inquiryTopics: [
        'Liputan Kegiatan Sekolah',
        'Kirim Naskah Opini / Cerita Siswa',
        'Koreksi & Hak Jawab',
        'Informasi Kemitraan & Alumni',
      ],
      demoNotice: 'Pesan yang dikirim melalui halaman Kontak akan langsung masuk ke kotak masuk jurnalis TLS.',
    },
  },
];
