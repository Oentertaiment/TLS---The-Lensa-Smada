import type { Article } from '../types/editorial';
import { ARTICLE_IMAGES, INLINE_ARTICLE_IMAGES } from './assets';

export const ARTICLES: Article[] = [
  {
    id: 'art-01',
    slug: 'pembaruan-ruang-belajar-digital-smada-2026',
    title:
      'Sekolah Resmikan Pembaruan Ruang Belajar Digital dan Studio Literasi Terpadu (Sampel)',
    subheadline:
      'Fasilitas pembelajaran berbasis perangkat kolaboratif disiapkan untuk mendukung kelas proyek lintas mata pelajaran.',
    excerpt:
      'Laporan sampel mengenai pengaktifan ruang belajar digital baru yang memadukan sudut diskusi kelompok, perangkat presentasi, dan akses katalog pustaka sekolah.',
    category: 'Berita',
    categorySlug: 'berita',
    authorName: 'Rafi Santoso (Profil Demo)',
    authorRole: 'Reporter',
    publishedAt: '2026-11-26T09:00:00+07:00',
    readingTimeMinutes: 4,
    featuredImage: {
      url: ARTICLE_IMAGES['berita-01'],
      alt: 'Ilustrasi editorial pembaruan ruang belajar digital dan studio literasi terpadu',
      caption:
        'Ilustrasi tata ruang belajar digital dan panel data literasi sekolah. (Materi sampel/demo)',
      credit: 'Ilustrasi Redaksi TLS / Kirana Putri (Sampel)',
    },
    blocks: [
      {
        type: 'paragraph',
        text: 'Dalam laporan demonstrasi edisi akhir November ini, pengelola sarana akademik memperkenalkan pembaruan dua ruang belajar digital yang dirancang untuk mendukung pembelajaran berbasis proyek dan diskusi kelompok kecil di lingkungan SMA Negeri 2.',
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
        text: '“Ruang belajar yang fleksibel membantu siswa berlatih menyusun argumen, mengolah data, dan mempresentasikan temuan secara kolaboratif.” — Kutipan Narasumber Sampel, Tim Kurikulum',
      },
      {
        type: 'subheading',
        text: 'Jadwal Pemanfaatan oleh Ekstrakurikuler',
      },
      {
        type: 'paragraph',
        text: 'Selepas jam pelajaran reguler, ruang studio literasi di sisi timur turut dibuka bagi klub riset ilmiah dan ekstrakurikuler jurnalistik untuk sesi penyuntingan naskah maupun pelatihan tata letak buletin pelajar.',
      },
      {
        type: 'image',
        imageUrl: INLINE_ARTICLE_IMAGES['infografis-literasi'],
        imageAlt:
          'Infografis sampel perkembangan partisipasi klub literasi dan kunjungan baca',
        caption:
          'Ilustrasi data sampel peningkatan sesi diskusi buku sepanjang empat triwulan.',
        credit: 'Grafis Redaksi TLS (Materi Sampel)',
      },
      {
        type: 'paragraph',
        text: 'Catatan Redaksi: Seluruh rincian kegiatan, nama tokoh, dan angka pada artikel ini merupakan konten sampel untuk demonstrasi portal berita THE LENSA SMADA.',
      },
    ],
    tags: ['berita sekolah', 'ruang belajar', 'literasi digital', 'kurikulum'],
    views: 2680,
    isBreaking: true,
    isFeatured: true,
    isDemo: true,
  },
  {
    id: 'art-02',
    slug: 'pekan-literasi-dan-seni-pelajar-2026',
    title:
      'Pekan Literasi dan Seni Hadirkan Pameran Karya Tulis serta Panggung Ekspresi Siswa (Sampel)',
    subheadline:
      'Kegiatan tahunan sekolah mempertemukan kelompok baca, teater, musik akustik, dan redaksi majalah dinding.',
    excerpt:
      'Liputan sampel pembukaan Pekan Literasi dan Seni yang menampilkan empat zona kegiatan di lapangan utama dan koridor aula sekolah.',
    category: 'Kegiatan Sekolah',
    categorySlug: 'kegiatan-sekolah',
    authorName: 'Tari Lestari (Profil Demo)',
    authorRole: 'Reporter',
    publishedAt: '2026-11-25T11:30:00+07:00',
    readingTimeMinutes: 4,
    featuredImage: {
      url: ARTICLE_IMAGES['kegiatan-01'],
      alt: 'Ilustrasi panggung Pekan Literasi dan Seni pelajar SMADA',
      caption:
        'Ilustrasi panggung utama dan pembagian zona pameran Pekan Literasi & Seni. (Materi sampel/demo)',
      credit: 'Ilustrasi Redaksi TLS / Kirana Putri (Sampel)',
    },
    blocks: [
      {
        type: 'paragraph',
        text: 'Suasana halaman tengah tampak semarak sejak pagi ketika panitia OSIS bersama perwakilan ekstrakurikuler membuka rangkaian Pekan Literasi dan Seni tahunan dalam skenario liputan sampel THE LENSA SMADA.',
      },
      {
        type: 'heading',
        text: 'Empat Zona Eksplorasi untuk Seluruh Angkatan',
      },
      {
        type: 'paragraph',
        text: 'Panitia membagi area kegiatan ke dalam empat zona tematik agar pengunjung dapat berpindah dari panggung pembacaan puisi menuju galeri foto jurnalistik, lokakarya menulis singkat, dan pojok demonstrasi riset pelajar.',
      },
      {
        type: 'image',
        imageUrl: INLINE_ARTICLE_IMAGES['denah-festival'],
        imageAlt:
          'Denah sampel zona kegiatan festival literasi dan pameran karya siswa',
        caption:
          'Denah ilustrasi pembagian Zona A hingga D serta pos dokumentasi redaksi TLS.',
        credit: 'Grafis Redaksi TLS (Materi Sampel)',
      },
      {
        type: 'subheading',
        text: 'Antusiasme Pengunjung di Meja Majalah Dinding',
      },
      {
        type: 'paragraph',
        text: 'Di koridor galeri, sejumlah kelas memamerkan antologi cerpen dan kliping berita sekolah yang disusun selama satu semester terakhir. Pengunjung juga dapat meninggalkan catatan apresiasi pada papan umpan balik.',
      },
      {
        type: 'blockquote',
        text: '“Festival ini dirancang agar karya tulis siswa tidak berhenti di buku catatan, melainkan dibaca dan didiskusikan bersama.” — Panitia Pelajar (Karakter Sampel)',
      },
    ],
    tags: ['pekan literasi', 'festival seni', 'kegiatan osis', 'pameran karya'],
    views: 1940,
    isBreaking: true,
    isFeatured: true,
    isDemo: true,
  },
  {
    id: 'art-03',
    slug: 'tim-olimpiade-sains-raih-medali-nasional-2026',
    title:
      'Tim Olimpiade Sains Pelajar Bawa Pulang Tiga Medali dari Kompetisi Nasional (Sampel)',
    subheadline:
      'Pembinaan intensif lintas jenjang membuahkan capaian di bidang fisika, biologi, dan informatika.',
    excerpt:
      'Profil capaian sampel kontingen olimpiade sains sekolah yang berhasil menembus babak final kompetisi akademik tingkat nasional.',
    category: 'Prestasi',
    categorySlug: 'prestasi',
    authorName: 'Tari Lestari (Profil Demo)',
    authorRole: 'Reporter',
    publishedAt: '2026-11-24T13:15:00+07:00',
    readingTimeMinutes: 4,
    featuredImage: {
      url: ARTICLE_IMAGES['prestasi-01'],
      alt: 'Ilustrasi medali emas olimpiade sains tingkat nasional',
      caption:
        'Ilustrasi penghargaan Olimpiade Sains Tingkat Nasional. (Materi sampel/demo)',
      credit: 'Ilustrasi Redaksi TLS / Kirana Putri (Sampel)',
    },
    blocks: [
      {
        type: 'paragraph',
        text: 'Tiga perwakilan klub sains sekolah mencatatkan hasil membanggakan dalam ajang kompetisi akademik pelajar tingkat nasional dengan meraih satu medali emas dan dua medali perak pada kategori teori serta eksperimen.',
      },
      {
        type: 'heading',
        text: 'Kunci Persiapan: Latihan Soal Terjadwal dan Diskusi Sebaya',
      },
      {
        type: 'paragraph',
        text: 'Selama empat bulan sebelum lomba, peserta mengikuti klinik pemecahan masalah bersama guru pembina sekaligus berbagi catatan rangkuman dengan adik kelas agar kesinambungan tim tetap terjaga.',
      },
      {
        type: 'blockquote',
        text: '“Konsistensi berlatih dua jam setiap pekan jauh lebih membantu ketenangan saat ujian praktik dibanding belajar tergesa menjelang hari lomba.” — Anggota Tim Sains (Profil Sampel)',
      },
      {
        type: 'subheading',
        text: 'Rencana Klinik Sains Terbuka untuk Kelas X',
      },
      {
        type: 'paragraph',
        text: 'Usai kompetisi, para finalis berencana membuka sesi berbagi pengalaman belajar bagi siswa kelas X yang berminat bergabung dalam pembinaan olimpiade semester berikutnya.',
      },
    ],
    tags: ['olimpiade sains', 'prestasi nasional', 'medali', 'pembinaan'],
    views: 2410,
    isBreaking: true,
    isFeatured: true,
    isEditorsPick: true,
    isDemo: true,
  },
  {
    id: 'art-04',
    slug: 'catatan-pagi-gerbang-sekolah-dan-persahabatan',
    title:
      'Catatan Pagi di Gerbang Sekolah: Ritme Kecil yang Mengawali Hari Pelajar (Sampel)',
    subheadline:
      'Mengamati dinamika lima belas menit sebelum bel masuk berbunyi dari sudut pandang siswa.',
    excerpt:
      'Kisah reflektif sampel tentang sapaan pagi, persiapan piket kelas, dan obrolan singkat di selasar sekolah sebelum pelajaran dimulai.',
    category: 'Cerita Siswa',
    categorySlug: 'cerita-siswa',
    authorName: 'Alya Permata (Profil Demo)',
    authorRole: 'Editor',
    publishedAt: '2026-11-22T10:00:00+07:00',
    readingTimeMinutes: 3,
    featuredImage: {
      url: ARTICLE_IMAGES['cerita-01'],
      alt: 'Ilustrasi gerbang pagi sekolah dan dua pelajar berjalan menuju kelas',
      caption:
        'Ilustrasi suasana pagi di gerbang utama SMA Negeri 2. (Materi sampel/demo)',
      credit: 'Ilustrasi Redaksi TLS / Kirana Putri (Sampel)',
    },
    blocks: [
      {
        type: 'paragraph',
        text: 'Pukul 06.40 selalu menghadirkan suasana paling khas di halaman depan sekolah. Sebagian siswa bergegas menaruh tas sebelum membantu petugas piket, sementara yang lain sempat bertukar ringkasan catatan di bangku selasar.',
      },
      {
        type: 'heading',
        text: 'Momen Singkat Sebelum Bel Pertama',
      },
      {
        type: 'paragraph',
        text: 'Bagi tim piket kebersihan maupun petugas jurnalistik yang bertugas memotret kegiatan apel pagi, lima belas menit menjelang bel pertama menjadi waktu penting untuk menyelaraskan jadwal harian.',
      },
      {
        type: 'blockquote',
        text: '“Sapaan sederhana di gerbang pagi sering kali cukup untuk mencairkan ketegangan sebelum menghadapi ulangan harian.” — Pelajar Kelas XI (Karakter Sampel)',
      },
      {
        type: 'subheading',
        text: 'Kebiasaan Kecil yang Membentuk Kenangan',
      },
      {
        type: 'paragraph',
        text: 'Melalui rubrik Cerita Siswa, redaksi merekam potret keseharian yang kerap luput dari berita formal, namun justru membentuk ikatan kebersamaan antarsiswa.',
      },
    ],
    tags: ['cerita siswa', 'keseharian sekolah', 'refleksi', 'pelajar'],
    views: 1120,
    isFeatured: true,
    isEditorsPick: true,
    isDemo: true,
  },
  {
    id: 'art-05',
    slug: 'opini-literasi-kritis-di-arus-informasi-cepat',
    title:
      'Opini: Mengasah Literasi Kritis Pelajar di Tengah Arus Informasi Serba Cepat (Sampel)',
    subheadline:
      'Kebiasaan memeriksa sumber primer dan menahan diri sebelum membagikan kabar berantai perlu dilatih sejak bangku sekolah.',
    excerpt:
      'Esai sampel mengenai pentingnya keterampilan verifikasi sederhana dan budaya membaca utuh bagi generasi pelajar.',
    category: 'Opini',
    categorySlug: 'opini',
    authorName: 'Bagas Wijaya (Profil Demo)',
    authorRole: 'Redaktur',
    publishedAt: '2026-11-21T14:20:00+07:00',
    readingTimeMinutes: 4,
    featuredImage: {
      url: ARTICLE_IMAGES['opini-01'],
      alt: 'Ilustrasi pena jurnalistik dan kolom tajuk rencana rubrik Opini',
      caption:
        'Ilustrasi tajuk opini mengenai literasi kritis pelajar. (Materi sampel/demo)',
      credit: 'Ilustrasi Redaksi TLS / Kirana Putri (Sampel)',
    },
    blocks: [
      {
        type: 'paragraph',
        text: 'Setiap hari siswa berhadapan dengan ratusan potongan informasi singkat di layar ponsel. Kecepatan penyebaran kabar sering kali membuat pembaca hanya sempat melirik judul tanpa menelusuri konteks maupun sumber rujukannya.',
      },
      {
        type: 'heading',
        text: 'Tiga Langkah Verifikasi Sederhana bagi Pembaca Muda',
      },
      {
        type: 'paragraph',
        text: 'Pertama, biasakan membaca naskah hingga paragraf penutup sebelum menarik kesimpulan. Kedua, periksa tanggal terbit dan identitas penulis atau lembaga penerbitnya. Ketiga, bandingkan informasi yang meragukan dengan pengumuman resmi sekolah atau media terverifikasi.',
      },
      {
        type: 'blockquote',
        text: '“Jurnalisme pelajar tidak hanya melatih keterampilan menulis berita, tetapi juga membangun kepekaan membedakan fakta dari asumsi.” — Redaksi Opini TLS (Sampel)',
      },
      {
        type: 'image',
        imageUrl: INLINE_ARTICLE_IMAGES['alur-redaksi'],
        imageAlt:
          'Diagram alur kerja redaksi THE LENSA SMADA dari peliputan hingga terbit',
        caption:
          'Alur verifikasi empat tahap yang diterapkan redaksi pelajar TLS sebelum publikasi. (Materi sampel)',
        credit: 'Grafis Redaksi TLS (Materi Sampel)',
      },
      {
        type: 'subheading',
        text: 'Menghidupkan Ruang Diskusi yang Sehat',
      },
      {
        type: 'paragraph',
        text: 'Dengan membiasakan argumen berbasis data di mading maupun portal sekolah, pelajar belajar berpendapat secara bertanggung jawab dan saling menghormati.',
      },
    ],
    tags: ['opini', 'literasi media', 'verifikasi fakta', 'esai pelajar'],
    views: 1580,
    isFeatured: true,
    isEditorsPick: true,
    isDemo: true,
  },
  {
    id: 'art-06',
    slug: 'renovasi-perpustakaan-dan-zona-baca-tenang',
    title:
      'Wajah Baru Perpustakaan Sekolah Hadirkan Zona Baca Tenang dan Katalog Digital (Sampel)',
    subheadline:
      'Penataan ulang rak buku dan meja diskusi meningkatkan kenyamanan kunjungan siswa saat jam istirahat.',
    excerpt:
      'Laporan sampel pembaruan tata ruang perpustakaan yang memisahkan area baca individu dari meja kerja kelompok.',
    category: 'Berita',
    categorySlug: 'berita',
    authorName: 'Rafi Santoso (Profil Demo)',
    authorRole: 'Reporter',
    publishedAt: '2026-11-15T10:00:00+07:00',
    readingTimeMinutes: 4,
    featuredImage: {
      url: ARTICLE_IMAGES['berita-02'],
      alt: 'Ilustrasi rak buku dan jendela lengkung zona baca perpustakaan sekolah',
      caption:
        'Ilustrasi penataan zona baca tenang di perpustakaan SMA Negeri 2. (Materi sampel/demo)',
      credit: 'Ilustrasi Redaksi TLS / Dimas Aditya (Sampel)',
    },
    blocks: [
      {
        type: 'paragraph',
        text: 'Perpustakaan sekolah kini tampil lebih terang dengan pemisahan zona baca hening di dekat jendela timur serta meja diskusi di bagian tengah untuk keperluan pengerjaan tugas kelompok.',
      },
      {
        type: 'heading',
        text: 'Pencarian Koleksi Lebih Cepat Melalui Katalog Lokal',
      },
      {
        type: 'paragraph',
        text: 'Selain penataan fisik, pengelola pustaka menyusun indeks digital sederhana di meja layanan agar siswa dapat mengetahui ketersediaan buku referensi berdasarkan subjek mata pelajaran.',
      },
      {
        type: 'blockquote',
        text: '“Pemisahan area tenang dan area diskusi membuat siswa yang ingin fokus membaca tidak lagi terganggu percakapan kelompok.” — Pengelola Pustaka (Profil Sampel)',
      },
      {
        type: 'subheading',
        text: 'Jam Layanan Tambahan Selepas Pulang Sekolah',
      },
      {
        type: 'paragraph',
        text: 'Pada hari Senin hingga Kamis, layanan baca tetap dibuka hingga pukul 16.00 WIB guna memberi kesempatan siswa menyelesaikan bacaan sebelum mengikuti kegiatan ekstrakurikuler.',
      },
    ],
    tags: ['perpustakaan', 'literasi', 'fasilitas sekolah', 'berita'],
    views: 2750,
    isBreaking: true,
    isDemo: true,
  },
  {
    id: 'art-07',
    slug: 'lokakarya-jurnalistik-dan-fotografi-pelajar',
    title:
      'Lokakarya Jurnalistik Pelajar Latih Teknik Wawancara 5W+1H dan Foto Berita (Sampel)',
    subheadline:
      'Anggota baru ekstrakurikuler mengikuti simulasi peliputan lapangan dan penulisan takarir foto.',
    excerpt:
      'Dokumentasi sampel pelatihan dasar jurnalistik bagi calon reporter dan fotografer muda di ruang redaksi.',
    category: 'Kegiatan Sekolah',
    categorySlug: 'kegiatan-sekolah',
    authorName: 'Dimas Aditya (Profil Demo)',
    authorRole: 'Fotografer',
    publishedAt: '2026-11-12T12:00:00+07:00',
    readingTimeMinutes: 4,
    featuredImage: {
      url: ARTICLE_IMAGES['kegiatan-03'],
      alt: 'Ilustrasi lensa kamera jurnalistik dan buku catatan lapangan reporter',
      caption:
        'Ilustrasi materi lokakarya reportase dan fotografi berita siswa. (Materi sampel/demo)',
      credit: 'Ilustrasi Redaksi TLS / Dimas Aditya (Sampel)',
    },
    blocks: [
      {
        type: 'paragraph',
        text: 'Sebanyak dua puluh lima siswa peserta ekstrakurikuler mengikuti lokakarya akhir pekan bertema dasar reportase berita dan komposisi foto jurnalistik yang dipandu oleh pengurus senior redaksi.',
      },
      {
        type: 'heading',
        text: 'Praktik Langsung Menyusun Pertanyaan Wawancara',
      },
      {
        type: 'paragraph',
        text: 'Peserta berlatih merumuskan pertanyaan terbuka, mencatat kutipan secara tepat tanpa mengubah makna, serta menyusun teras berita (lead) yang ringkas dan informatif.',
      },
      {
        type: 'image',
        imageUrl: INLINE_ARTICLE_IMAGES['alur-redaksi'],
        imageAlt:
          'Diagram tahapan kerja redaksi TLS mulai liputan hingga publikasi',
        caption:
          'Skema alur kerja redaksi yang diperkenalkan kepada anggota baru. (Materi sampel)',
        credit: 'Grafis Redaksi TLS (Materi Sampel)',
      },
      {
        type: 'subheading',
        text: 'Etika Foto dan Pencantuman Kredit',
      },
      {
        type: 'paragraph',
        text: 'Pada sesi fotografi, pemateri menekankan pentingnya izin pengambilan gambar di area kelas dan penulisan keterangan foto yang menyebut konteks waktu, lokasi, dan subjek secara akurat.',
      },
      {
        type: 'blockquote',
        text: '“Foto berita yang baik bercerita dengan jujur tanpa perlu rekayasa berlebihan.” — Mentor Fotografi (Profil Sampel)',
      },
    ],
    tags: ['lokakarya', 'jurnalistik', 'fotografi', 'ekstrakurikuler'],
    views: 890,
    isDemo: true,
  },
  {
    id: 'art-08',
    slug: 'tim-robotika-kenalkan-purwarupa-pemantau-air',
    title:
      'Tim Robotika Sekolah Raih Penghargaan Inovasi Lewat Purwarupa Pemantau Air (Sampel)',
    subheadline:
      'Perangkat sensor sederhana rancangan siswa mampu membaca tingkat kejernihan kolam edukasi secara berkala.',
    excerpt:
      'Liputan sampel prestasi ekstrakurikuler teknologi yang mengembangkan alat pemantau kualitas air ramah biaya.',
    category: 'Prestasi',
    categorySlug: 'prestasi',
    authorName: 'Rafi Santoso (Profil Demo)',
    authorRole: 'Reporter',
    publishedAt: '2026-11-08T09:30:00+07:00',
    readingTimeMinutes: 4,
    featuredImage: {
      url: ARTICLE_IMAGES['prestasi-02'],
      alt: 'Ilustrasi papan sirkuit dan sensor otomasi tim robotika pelajar',
      caption:
        'Ilustrasi rancangan sirkuit purwarupa sensor pemantau air. (Materi sampel/demo)',
      credit: 'Ilustrasi Redaksi TLS / Kirana Putri (Sampel)',
    },
    blocks: [
      {
        type: 'paragraph',
        text: 'Kreativitas tim ekstrakurikuler robotika sekolah berhasil memikat dewan juri pada ekspo inovasi teknologi pelajar melalui purwarupa perangkat pemantau kejernihan air kolam taman sekolah.',
      },
      {
        type: 'heading',
        text: 'Berawal dari Kebutuhan Perawatan Kolam Edukasi',
      },
      {
        type: 'paragraph',
        text: 'Ide alat tersebut muncul ketika anggota tim mengamati perlunya pengecekan rutin air kolam biologi agar tanaman dan ikan tetap sehat. Mereka merakit mikrokontroler hemat daya yang menampilkan status kondisi air pada layar panel mini.',
      },
      {
        type: 'blockquote',
        text: '“Kami ingin teknologi yang kami pelajari di laboratorium memberi manfaat langsung bagi lingkungan sekolah sendiri.” — Ketua Tim Robotika (Profil Sampel)',
      },
      {
        type: 'subheading',
        text: 'Pengembangan Tahap Lanjut',
      },
      {
        type: 'paragraph',
        text: 'Ke depan, tim berencana menyempurnakan pelindung kedap air pada rangka sensor serta mendokumentasikan panduan perakitan untuk adik kelas.',
      },
    ],
    tags: ['robotika', 'inovasi', 'prestasi teknologi', 'sensor'],
    views: 1760,
    isEditorsPick: true,
    isDemo: true,
  },
  {
    id: 'art-09',
    slug: 'ruang-hening-di-sudut-baca-sore',
    title:
      'Ruang Hening di Sudut Baca Sore: Cara Klub Buku Merawat Kebiasaan Membaca (Sampel)',
    subheadline:
      'Setiap Kamis sore, belasan pelajar berkumpul membahas buku pilihan tanpa gawai di meja diskusi.',
    excerpt:
      'Kisah inspiratif sampel tentang pertemuan rutin klub baca siswa yang menghidupkan dialog lintas kelas selepas jam pelajaran.',
    category: 'Cerita Siswa',
    categorySlug: 'cerita-siswa',
    authorName: 'Nadia Kusuma (Profil Demo)',
    authorRole: 'Pemimpin Ekskul Jurnalistik',
    publishedAt: '2026-11-03T13:45:00+07:00',
    readingTimeMinutes: 3,
    featuredImage: {
      url: ARTICLE_IMAGES['cerita-02'],
      alt: 'Ilustrasi buku terbuka dan pita pembatas halaman di sudut baca',
      caption:
        'Ilustrasi pertemuan Klub Baca Senja di sudut perpustakaan. (Materi sampel/demo)',
      credit: 'Ilustrasi Redaksi TLS / Kirana Putri (Sampel)',
    },
    blocks: [
      {
        type: 'paragraph',
        text: 'Ketika lorong kelas mulai lengang pada Kamis sore, sudut baca di lantai dua justru terisi lingkaran kecil siswa dari kelas X hingga XII yang membawa buku catatan dan judul bacaan masing-masing.',
      },
      {
        type: 'heading',
        text: 'Membaca Tiga Puluh Menit Tanpa Notifikasi',
      },
      {
        type: 'paragraph',
        text: 'Aturan utama klub baca cukup sederhana: selama setengah jam pertama, seluruh anggota membaca dalam senyap, lalu bergantian membagikan satu gagasan menarik dari bab yang baru saja mereka tuntaskan.',
      },
      {
        type: 'image',
        imageUrl: INLINE_ARTICLE_IMAGES['infografis-literasi'],
        imageAlt:
          'Infografis sampel peningkatan kunjungan sudut baca sepanjang tahun',
        caption:
          'Grafis ilustrasi keterlibatan peserta sudut baca pada edisi sampel.',
        credit: 'Grafis Redaksi TLS (Materi Sampel)',
      },
      {
        type: 'blockquote',
        text: '“Mendengar sudut pandang teman dari jurusan berbeda terhadap buku yang sama selalu memberi perspektif baru.” — Anggota Klub Buku (Profil Sampel)',
      },
      {
        type: 'paragraph',
        text: 'Tradisi sederhana ini menunjukkan bahwa ruang literasi yang hangat dapat tumbuh dari inisiatif kecil siswa sendiri.',
      },
    ],
    tags: ['klub buku', 'cerita siswa', 'sudut baca', 'literasi'],
    views: 1290,
    isDemo: true,
  },
  {
    id: 'art-10',
    slug: 'forum-koordinasi-komite-dan-orang-tua-siswa',
    title:
      'Forum Sekolah dan Komite Bahas Kalender Akademik serta Program Kesiswaan (Sampel)',
    subheadline:
      'Pertemuan berkala menampung masukan orang tua mengenai jadwal kegiatan dan keamanan lingkungan sekolah.',
    excerpt:
      'Laporan sampel dialog terbuka antara pihak sekolah dan perwakilan orang tua siswa di aula utama.',
    category: 'Berita',
    categorySlug: 'berita',
    authorName: 'Rafi Santoso (Profil Demo)',
    authorRole: 'Reporter',
    publishedAt: '2026-09-14T10:00:00+07:00',
    readingTimeMinutes: 3,
    featuredImage: {
      url: ARTICLE_IMAGES['berita-03'],
      alt: 'Ilustrasi podium dan meja diskusi forum koordinasi sekolah dan komite',
      caption:
        'Ilustrasi forum koordinasi akademik dan kesiswaan. (Materi sampel/demo)',
      credit: 'Ilustrasi Redaksi TLS / Kirana Putri (Sampel)',
    },
    blocks: [
      {
        type: 'paragraph',
        text: 'Perwakilan orang tua siswa, pengurus komite, dan pimpinan sekolah menggelar forum koordinasi semester untuk menyelaraskan agenda akademik, pembinaan karakter, serta pengelolaan lalu lintas penjemputan di depan gerbang.',
      },
      {
        type: 'heading',
        text: 'Transparansi Informasi Melalui Buletin Sekolah',
      },
      {
        type: 'paragraph',
        text: 'Salah satu poin yang mendapat perhatian ialah pemanfaatan kanal buletin digital resmi agar orang tua dan alumni dapat memantau kalender kegiatan sekolah secara tepat waktu.',
      },
      {
        type: 'blockquote',
        text: '“Komunikasi yang terbuka antara sekolah dan keluarga menjadi fondasi penting dalam mendampingi proses belajar siswa.” — Perwakilan Komite (Profil Sampel)',
      },
      {
        type: 'subheading',
        text: 'Rangkuman Agenda Semester',
      },
      {
        type: 'paragraph',
        text: 'Hasil pertemuan selanjutnya dirangkum dalam lembar informasi akademik yang dibagikan kepada wali kelas dan dipublikasikan melalui papan pengumuman.',
      },
    ],
    tags: ['komite sekolah', 'orang tua', 'kalender akademik', 'berita'],
    views: 1420,
    isDemo: true,
  },
  {
    id: 'art-11',
    slug: 'musyawarah-kerja-osis-mpk-rencana-tahunan',
    title:
      'Musyawarah Kerja OSIS dan MPK Tetapkan Program Unggulan Kepengurusan Baru (Sampel)',
    subheadline:
      'Empat komisi merumuskan agenda bakti sosial, pembinaan minat bakat, dan festival lingkungan hijau.',
    excerpt:
      'Liputan sampel sidang program kerja organisasi siswa untuk satu periode kepengurusan.',
    category: 'Kegiatan Sekolah',
    categorySlug: 'kegiatan-sekolah',
    authorName: 'Tari Lestari (Profil Demo)',
    authorRole: 'Reporter',
    publishedAt: '2026-08-19T11:00:00+07:00',
    readingTimeMinutes: 4,
    featuredImage: {
      url: ARTICLE_IMAGES['kegiatan-02'],
      alt: 'Ilustrasi meja bundar musyawarah kerja OSIS dan MPK',
      caption:
        'Ilustrasi sidang komisi rencana kerja OSIS dan MPK. (Materi sampel/demo)',
      credit: 'Ilustrasi Redaksi TLS / Kirana Putri (Sampel)',
    },
    blocks: [
      {
        type: 'paragraph',
        text: 'Pengurus OSIS dan MPK periode baru menuntaskan musyawarah kerja dua hari yang memetakan kalender kegiatan siswa sepanjang tahun ajaran berjalan.',
      },
      {
        type: 'heading',
        text: 'Penyelarasan Jadwal Agar Tidak Berbenturan dengan Ujian',
      },
      {
        type: 'paragraph',
        text: 'Setiap komisi memaparkan linimasa kegiatan mulai dari masa orientasi siswa, lomba antarkelas, hingga aksi peduli lingkungan agar selaras dengan jadwal asesmen akademik.',
      },
      {
        type: 'blockquote',
        text: '“Program kerja tahun ini diarahkan pada kegiatan yang kolaboratif dan melibatkan seluruh ekstrakurikuler.” — Ketua Panitia Musyawarah (Profil Sampel)',
      },
      {
        type: 'subheading',
        text: 'Peran Dokumentasi Jurnalistik',
      },
      {
        type: 'paragraph',
        text: 'Redaksi THE LENSA SMADA turut mencatat poin-poin agenda publik sebagai acuan jadwal peliputan berita sekolah sepanjang semester.',
      },
    ],
    tags: ['osis', 'mpk', 'musyawarah kerja', 'kegiatan siswa'],
    views: 2050,
    isEditorsPick: true,
    isDemo: true,
  },
  {
    id: 'art-12',
    slug: 'tim-debat-bahasa-indonesia-melaju-ke-final',
    title:
      'Tim Debat Bahasa Indonesia Sekolah Tembus Babak Final Tingkat Provinsi (Sampel)',
    subheadline:
      'Argumentasi terstruktur mengenai tata kelola literasi digital mengantarkan delegasi meraih predikat pembicara terbaik.',
    excerpt:
      'Catatan prestasi sampel tim debat pelajar yang memadukan riset data aktual dan ketajaman retorika.',
    category: 'Prestasi',
    categorySlug: 'prestasi',
    authorName: 'Alya Permata (Profil Demo)',
    authorRole: 'Editor',
    publishedAt: '2026-05-04T09:00:00+07:00',
    readingTimeMinutes: 3,
    featuredImage: {
      url: ARTICLE_IMAGES['prestasi-03'],
      alt: 'Ilustrasi dua podium debat dan neraca argumentasi',
      caption:
        'Ilustrasi kompetisi debat bahasa Indonesia tingkat provinsi. (Materi sampel/demo)',
      credit: 'Ilustrasi Redaksi TLS / Kirana Putri (Sampel)',
    },
    blocks: [
      {
        type: 'paragraph',
        text: 'Tiga anggota komunitas debat sekolah tampil meyakinkan dalam turnamen debat bahasa Indonesia tingkat provinsi dan berhasil menembus babak final setelah melewati empat putaran penyisihan.',
      },
      {
        type: 'heading',
        text: 'Latihan Penyusunan Mosi Berbasis Data',
      },
      {
        type: 'paragraph',
        text: 'Persiapan tim berfokus pada pemetaan isu pendidikan, kebijakan lingkungan, dan literasi digital dengan dukungan bank data artikel dari arsip klub jurnalistik.',
      },
      {
        type: 'blockquote',
        text: '“Menang debat bukan soal berbicara paling keras, melainkan menjawab inti persoalan secara runtut dan sopan.” — Pembicara Tim Debat (Profil Sampel)',
      },
      {
        type: 'subheading',
        text: 'Inspirasi bagi Ekstrakurikuler Bahasa',
      },
      {
        type: 'paragraph',
        text: 'Capaian ini memacu minat siswa kelas X untuk bergabung dalam latihan rutin retorika setiap hari Rabu.',
      },
    ],
    tags: ['debat', 'bahasa indonesia', 'prestasi', 'retorika'],
    views: 1310,
    isDemo: true,
  },
  {
    id: 'art-13',
    slug: 'opini-mengatur-ritme-gawai-di-ruang-belajar',
    title:
      'Opini: Mengatur Ritme Gawai dan Jam Fokus Belajar di Era Serba Terhubung (Sampel)',
    subheadline:
      'Teknologi membantu pencarian referensi, namun jeda layar tetap dibutuhkan agar daya konsentrasi terjaga.',
    excerpt:
      'Tulisan opini sampel tentang strategi manajemen waktu pelajar dalam menyeimbangkan penggunaan perangkat digital dan buku cetak.',
    category: 'Opini',
    categorySlug: 'opini',
    authorName: 'Bagas Wijaya (Profil Demo)',
    authorRole: 'Redaktur',
    publishedAt: '2026-02-11T14:00:00+07:00',
    readingTimeMinutes: 3,
    featuredImage: {
      url: ARTICLE_IMAGES['opini-02'],
      alt: 'Ilustrasi layar digital dan jam pasir keseimbangan belajar',
      caption:
        'Ilustrasi keseimbangan waktu layar dan fokus belajar mandiri. (Materi sampel/demo)',
      credit: 'Ilustrasi Redaksi TLS / Kirana Putri (Sampel)',
    },
    blocks: [
      {
        type: 'paragraph',
        text: 'Kehadiran gawai memang memudahkan pelajar mengakses materi belajar kapan saja. Namun, notifikasi yang datang silih berganti sering kali memecah konsentrasi saat mengerjakan tugas yang menuntut pemikiran mendalam.',
      },
      {
        type: 'heading',
        text: 'Menerapkan Blok Waktu Bebas Gangguan',
      },
      {
        type: 'paragraph',
        text: 'Salah satu kebiasaan praktis yang dapat dicoba siswa ialah membagi sesi belajar ke dalam blok 40 menit dengan mode senyap pada ponsel, lalu memberi jeda istirahat singkat tanpa menatap layar.',
      },
      {
        type: 'blockquote',
        text: '“Mengendalikan perangkat berarti memberi ruang bagi pikiran untuk mencerna materi secara utuh.” — Penulis Kolom Opini (Profil Sampel)',
      },
      {
        type: 'subheading',
        text: 'Peran Lingkungan Kelas yang Kondusif',
      },
      {
        type: 'paragraph',
        text: 'Kesepakatan kelas mengenai etika penggunaan gawai saat diskusi kelompok turut membantu menjaga fokus bersama.',
      },
    ],
    tags: ['opini', 'manajemen waktu', 'gawai', 'belajar mandiri'],
    views: 1710,
    isDemo: true,
  },
  {
    id: 'art-14',
    slug: 'peluncuran-buletin-informasi-terpadu-sekolah',
    title:
      'Redaksi Luncurkan Buletin Informasi Satu Pintu untuk Agenda Akademik Mingguan (Sampel)',
    subheadline:
      'Ringkasan pengumuman kegiatan siswa dan jadwal lomba disusun terstruktur setiap awal pekan.',
    excerpt:
      'Arsip berita sampel edisi 2025 mengenai penyederhanaan penyampaian pengumuman kegiatan sekolah melalui buletin redaksi.',
    category: 'Berita',
    categorySlug: 'berita',
    authorName: 'Rafi Santoso (Profil Demo)',
    authorRole: 'Reporter',
    publishedAt: '2025-11-10T10:00:00+07:00',
    readingTimeMinutes: 3,
    featuredImage: {
      url: ARTICLE_IMAGES['berita-04'],
      alt: 'Ilustrasi buletin informasi sekolah dan kartu agenda mingguan',
      caption:
        'Ilustrasi tata letak buletin informasi mingguan sekolah. (Materi sampel/demo)',
      credit: 'Ilustrasi Redaksi TLS / Kirana Putri (Sampel)',
    },
    blocks: [
      {
        type: 'paragraph',
        text: 'Pada edisi arsip akhir 2025, tim redaksi bersama bagian kesiswaan menguji coba format buletin mingguan satu pintu untuk merangkum jadwal lomba, rapat ekstrakurikuler, dan pengumuman perpustakaan.',
      },
      {
        type: 'heading',
        text: 'Mengurangi Pengumuman yang Tercecer',
      },
      {
        type: 'paragraph',
        text: 'Sebelum adanya buletin terpadu, informasi kegiatan kerap tersebar di berbagai papan pengumuman terpisah sehingga tidak seluruh siswa sempat membacanya tepat waktu.',
      },
      {
        type: 'blockquote',
        text: '“Format ringkas dengan kategorisasi jelas memudahkan siswa mencari informasi yang relevan bagi kelasnya.” — Koordinator Buletin (Profil Sampel)',
      },
      {
        type: 'subheading',
        text: 'Cikal Bakal Katalog Arsip Digital',
      },
      {
        type: 'paragraph',
        text: 'Kumpulan buletin mingguan tersebut kini menjadi bagian penting dalam indeks Arsip Digital THE LENSA SMADA.',
      },
    ],
    tags: ['buletin', 'pengumuman', 'arsip berita', 'komunikasi'],
    views: 1520,
    isDemo: true,
  },
  {
    id: 'art-15',
    slug: 'gerakan-sekolah-bersih-dan-kebun-edukasi',
    title:
      'Gerakan Sekolah Bersih Hadirkan Kebun Edukasi Tanaman Obat Karya Dua Belas Kelas (Sampel)',
    subheadline:
      'Siswa bergotong royong menata sudut hijau dan memasang papan informasi botani di halaman belakang.',
    excerpt:
      'Dokumentasi arsip 2025 mengenai aksi lingkungan bersih serta pemanfaatan lahan taman sekolah sebagai media belajar biologi.',
    category: 'Kegiatan Sekolah',
    categorySlug: 'kegiatan-sekolah',
    authorName: 'Tari Lestari (Profil Demo)',
    authorRole: 'Reporter',
    publishedAt: '2025-08-22T11:30:00+07:00',
    readingTimeMinutes: 3,
    featuredImage: {
      url: ARTICLE_IMAGES['kegiatan-04'],
      alt: 'Ilustrasi rumah kaca geometris dan tanaman kebun edukasi sekolah',
      caption:
        'Ilustrasi kebun edukasi dan gerakan pilah-tanam-rawat siswa. (Materi sampel/demo)',
      credit: 'Ilustrasi Redaksi TLS / Kirana Putri (Sampel)',
    },
    blocks: [
      {
        type: 'paragraph',
        text: 'Dua belas kelas berkolaborasi dalam program Jumat Bersih yang dirangkai dengan penanaman kebun edukasi berisi tanaman obat keluarga dan label keterangan ilmiah.',
      },
      {
        type: 'heading',
        text: 'Tiga Pilar Aksi Lingkungan Pelajar',
      },
      {
        type: 'paragraph',
        text: 'Kegiatan mengedepankan tiga langkah sederhana: memilah sampah terpadu di koridor, menanam bibit produktif, dan menjadwalkan perawatan bergilir antarangkatan.',
      },
      {
        type: 'blockquote',
        text: '“Merawat taman bersama membuat siswa lebih peduli menjaga kebersihan kelas sehari-hari.” — Pembina Lingkungan (Profil Sampel)',
      },
      {
        type: 'subheading',
        text: 'Media Praktik Pelajaran Biologi',
      },
      {
        type: 'paragraph',
        text: 'Label nama botani yang dibuat bersama tim desain redaksi memudahkan siswa mengenali jenis tanaman saat jam praktikum luar kelas.',
      },
    ],
    tags: ['kebun edukasi', 'lingkungan bersih', 'gotong royong', 'biologi'],
    views: 1640,
    isDemo: true,
  },
  {
    id: 'art-16',
    slug: 'penghargaan-karya-tulis-ilmiah-biofilter-air',
    title:
      'Karya Tulis Ilmiah Siswa dan Guru Pembina Raih Apresiasi Riset Lingkungan (Sampel)',
    subheadline:
      'Penelitian pemanfaatan media filter alami mendapat penghargaan kategori riset terapan pelajar.',
    excerpt:
      'Arsip prestasi 2025 tentang kolaborasi peneliti muda sekolah dalam menguji bahan penyaring air sederhana.',
    category: 'Prestasi',
    categorySlug: 'prestasi',
    authorName: 'Siti Rahmawati (Profil Demo)',
    authorRole: 'Anggota tim',
    publishedAt: '2025-04-15T09:15:00+07:00',
    readingTimeMinutes: 4,
    featuredImage: {
      url: ARTICLE_IMAGES['prestasi-04'],
      alt: 'Ilustrasi piagam penghargaan karya tulis ilmiah dan perangkat riset',
      caption:
        'Ilustrasi penghargaan karya tulis ilmiah riset terapan pelajar. (Materi sampel/demo)',
      credit: 'Ilustrasi Redaksi TLS / Kirana Putri (Sampel)',
    },
    blocks: [
      {
        type: 'paragraph',
        text: 'Kelompok ilmiah remaja bersama guru pembina kimia meraih penghargaan tingkat regional berkat laporan penelitian tentang kombinasi arang aktif dan pasir silika sebagai biofilter air sederhana.',
      },
      {
        type: 'heading',
        text: 'Proses Pengujian Selama Dua Bulan',
      },
      {
        type: 'paragraph',
        text: 'Tim mencatat perubahan tingkat kekeruhan dari beberapa komposisi lapisan penyaring secara teliti di laboratorium sekolah sebelum menyusun laporan akhir.',
      },
      {
        type: 'blockquote',
        text: '“Kejujuran mencatat data, termasuk saat percobaan awal belum berhasil, merupakan pelajaran terpenting dalam meneliti.” — Peneliti Muda (Profil Sampel)',
      },
      {
        type: 'subheading',
        text: 'Publikasi Ringkasan Riset di Pojok Pustaka',
      },
      {
        type: 'paragraph',
        text: 'Salinan ringkasan penelitian kini tersimpan di sudut riset perpustakaan sebagai referensi bagi siswa yang menyiapkan karya ilmiah berikutnya.',
      },
    ],
    tags: ['karya ilmiah', 'riset siswa', 'prestasi', 'biofilter'],
    views: 1850,
    isDemo: true,
  },
  {
    id: 'art-17',
    slug: 'di-balik-latihan-senja-ekstrakurikuler-sekolah',
    title:
      'Di Balik Latihan Senja: Disiplin dan Kebersamaan Pelajar Selepas Jam Sekolah (Sampel)',
    subheadline:
      'Dari ruang musik hingga lapangan olahraga, sore hari menjadi ruang tumbuh minat dan bakat siswa.',
    excerpt:
      'Arsip Cerita Siswa edisi 2024 yang memotret semangat latihan ekstrakurikuler menjelang senja.',
    category: 'Cerita Siswa',
    categorySlug: 'cerita-siswa',
    authorName: 'Hendra Pratama (Profil Demo)',
    authorRole: 'Anggota tim',
    publishedAt: '2024-10-28T13:00:00+07:00',
    readingTimeMinutes: 3,
    featuredImage: {
      url: ARTICLE_IMAGES['cerita-03'],
      alt: 'Ilustrasi gelombang ritme latihan senja ekstrakurikuler seni dan musik',
      caption:
        'Ilustrasi suasana latihan sore ekstrakurikuler sekolah. (Materi sampel/demo)',
      credit: 'Ilustrasi Redaksi TLS / Kirana Putri (Sampel)',
    },
    blocks: [
      {
        type: 'paragraph',
        text: 'Selepas bel pulang berbunyi pada pukul 15.00, aktivitas sekolah belum benar-benar berhenti. Di aula seni, ruang redaksi, dan lapangan basket, kelompok ekstrakurikuler mulai menata perlengkapan latihan rutin mereka.',
      },
      {
        type: 'heading',
        text: 'Belajar Membagi Waktu Antara Tugas dan Minat',
      },
      {
        type: 'paragraph',
        text: 'Para pengurus klub bersepakat menjaga batas waktu latihan agar siswa tetap memiliki waktu istirahat dan belajar cukup di rumah.',
      },
      {
        type: 'blockquote',
        text: '“Latihan sore mengajarkan kami arti komitmen pada tim tanpa melupakan tanggung jawab utama di kelas.” — Koordinator Seni (Profil Sampel)',
      },
      {
        type: 'subheading',
        text: 'Jejak Arsip Angkatan 2024',
      },
      {
        type: 'paragraph',
        text: 'Kisah ini menjadi bagian dari arsip awal dokumentasi digital ekstrakurikuler THE LENSA SMADA pada tahun 2024.',
      },
    ],
    tags: ['cerita siswa', 'ekstrakurikuler', 'arsip 2024', 'latihan sore'],
    views: 530,
    isDemo: true,
  },
  {
    id: 'art-18',
    slug: 'opini-menjaga-ruang-pendapat-siswa-yang-santun',
    title:
      'Opini: Menjaga Ruang Pendapat Siswa yang Santun, Terbuka, dan Berbasis Fakta (Sampel)',
    subheadline:
      'Keberanian menyampaikan gagasan perlu berjalan beriringan dengan empati dan kesiapan menerima sanggahan.',
    excerpt:
      'Arsip esai perdana tahun 2024 mengenai etika berpendapat dalam forum diskusi maupun media pelajar.',
    category: 'Opini',
    categorySlug: 'opini',
    authorName: 'Nadia Kusuma (Profil Demo)',
    authorRole: 'Pemimpin Ekskul Jurnalistik',
    publishedAt: '2024-07-18T12:00:00+07:00',
    readingTimeMinutes: 3,
    featuredImage: {
      url: ARTICLE_IMAGES['opini-03'],
      alt: 'Ilustrasi neraca keseimbangan argumen dan etika diskusi siswa',
      caption:
        'Ilustrasi prinsip keberimbangan dalam kolom Opini TLS. (Materi sampel/demo)',
      credit: 'Ilustrasi Redaksi TLS / Kirana Putri (Sampel)',
    },
    blocks: [
      {
        type: 'paragraph',
        text: 'Sekolah merupakan tempat berlatih berdemokrasi dalam skala kecil. Melalui forum kelas, majalah dinding, hingga kolom opini portal siswa, pelajar belajar menyampaikan kritik dan usulan konstruktif.',
      },
      {
        type: 'heading',
        text: 'Mengkritik Gagasan, Bukan Pribadi',
      },
      {
        type: 'paragraph',
        text: 'Diskusi yang sehat menempatkan bukti dan solusi sebagai pusat pembicaraan, sehingga perbedaan pendapat justru memperkaya keputusan bersama.',
      },
      {
        type: 'blockquote',
        text: '“Media sekolah hadir untuk menjembatani suara siswa dan pemangku kebijakan secara bermartabat.” — Catatan Redaksi TLS 2024 (Sampel)',
      },
      {
        type: 'image',
        imageUrl: INLINE_ARTICLE_IMAGES['denah-festival'],
        imageAlt:
          'Ilustrasi zona diskusi terbuka dan pos redaksi pelajar',
        caption:
          'Contoh pemetaan ruang ekspresi terbuka dalam arsip perencanaan kegiatan 2024. (Materi sampel)',
        credit: 'Grafis Redaksi TLS (Materi Sampel)',
      },
      {
        type: 'paragraph',
        text: 'Prinsip tersebut terus menjadi pijakan penyuntingan rubrik Opini THE LENSA SMADA dari tahun ke tahun.',
      },
    ],
    tags: ['opini', 'etika diskusi', 'suara siswa', 'arsip 2024'],
    views: 240,
    isDemo: true,
  },
];
