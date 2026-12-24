export interface JournalisticPrinciple {
  title: string;
  description: string;
}

export interface AboutContent {
  title: string;
  subtitle: string;
  tagline: string;
  descriptionLabel: string;
  summary: string;
  vision: string;
  mission: string[];
  history: string[];
  principles: JournalisticPrinciple[];
  demoNotice: string;
}

export interface EditorialGuidelineSection {
  id: string;
  title: string;
  points: string[];
}

export interface EditorialGuidelinesContent {
  title: string;
  subtitle: string;
  intro: string;
  sections: EditorialGuidelineSection[];
  demoNotice: string;
}

export interface PrivacyPolicySection {
  id: string;
  title: string;
  body: string;
}

export interface PrivacyStorageKeyInfo {
  key: string;
  purpose: string;
}

export interface PrivacyPolicyContent {
  title: string;
  subtitle: string;
  updatedAt: string;
  intro: string;
  sections: PrivacyPolicySection[];
  storageKeys: PrivacyStorageKeyInfo[];
  demoNotice: string;
}

export interface ContactChannel {
  label: string;
  value: string;
  note: string;
}

export interface ContactInfo {
  email: string;
  address: string;
  operationalHours: string;
  channels: ContactChannel[];
  inquiryTopics: string[];
  demoNotice: string;
}

export const ABOUT_CONTENT: AboutContent = {
  title: 'Tentang Kami',
  subtitle: 'Profil Redaksi Ekstrakurikuler Jurnalistik',
  tagline: 'Stories • Facts • Perspectives',
  descriptionLabel: 'Official Student Journalism Media.',
  summary:
    'Youth Broadcasting Corporation (YBC) adalah portal jurnalisme dan berita sekolah yang dikelola oleh ekstrakurikuler jurnalistik SMA Negeri 2 Baubau sebagai ruang informasi faktual, dokumentasi kegiatan, dan wadah gagasan pelajar bagi siswa, guru, orang tua, alumni, serta masyarakat umum.',
  vision:
    'Menjadi media jurnalisme pelajar yang kredibel, beretika, informatif, dan inspiratif dalam merekam denyut kehidupan serta prestasi warga sekolah.',
  mission: [
    'Menyajikan berita dan laporan kegiatan sekolah secara akurat, berimbang, dan terverifikasi.',
    'Mengembangkan keterampilan menulis, reportase, fotografi, videografi, serta literasi media bagi anggota ekstrakurikuler.',
    'Menghadirkan ruang cerita siswa dan kolom opini yang santun, kritis, dan membangun budaya dialog.',
    'Merawat arsip digital publikasi sekolah agar mudah diakses lintas angkatan.',
  ],
  history: [
    'Berawal dari buletin cetak dan majalah dinding mingguan ekstrakurikuler jurnalistik sekolah, para anggota redaksi pelajar berinisiatif memperluas jangkauan informasi ke format portal digital terstruktur.',
    'Nama Youth Broadcasting Corporation (YBC) dipilih sebagai identitas media penyiaran dan jurnalisme pelajar yang terbuka terhadap beragam kisah serta sudut pandang warga sekolah.',
    'Pada versi demonstrasi frontend ini, arsitektur data dan layanan disusun siap terhubung ke API redaksi di masa mendatang tanpa mengubah antarmuka pembaca.',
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
        'Redaksi menolak plagiarisme, menjaga kerahasiaan data pribadi siswa, dan selalu mencantumkan kredit karya visual.',
    },
    {
      title: 'Kejernihan Bahasa Jurnalistik',
      description:
        'Naskah ditulis dengan bahasa Indonesia yang efektif, lugas, dan mudah dipahami seluruh kalangan pembaca.',
    },
  ],
  demoNotice:
    'Catatan Demo: Profil institusional ini merupakan materi contoh frontend untuk portal Youth Broadcasting Corporation (YBC) tanpa koneksi basis data langsung.',
};

export const EDITORIAL_GUIDELINES: EditorialGuidelinesContent = {
  title: 'Pedoman Redaksi',
  subtitle: 'Kode Etik Jurnalistik Sekolah & Standar Publikasi',
  intro:
    'Pedoman Redaksi Youth Broadcasting Corporation menjadi acuan bagi seluruh reporter, editor, fotografer, videografer, desainer, dan kontributor siswa dalam memproduksi karya jurnalistik yang bertanggung jawab.',
  sections: [
    {
      id: 'verifikasi-fakta',
      title: '1. Verifikasi Fakta dan Keakuratan Data',
      points: [
        'Reporter wajib mengonfirmasi tanggal, lokasi, nama narasumber, dan kutipan langsung sebelum naskah dikirim ke meja editor.',
        'Opini atau esai siswa harus membedakan secara tegas antara fakta terverifikasi dan pandangan pribadi penulis.',
        'Setiap materi demonstrasi atau ilustrasi sampel wajib diberi label keterangan yang transparan.',
      ],
    },
    {
      id: 'keberimbangan-hak-jawab',
      title: '2. Keberimbangan Berita dan Hak Jawab',
      points: [
        'Berita yang menyangkut kebijakan atau kepentingan bersama wajib memuat konfirmasi lebih dari satu pihak.',
        'Warga sekolah yang merasa dirugikan atau menemukan kekeliruan faktual berhak mengajukan hak jawab maupun permohonan ralat melalui kanal kontak redaksi.',
        'Koreksi terhadap kekeliruan informasi dicantumkan secara terbuka pada bagian akhir artikel terkait.',
      ],
    },
    {
      id: 'etika-visual-kredit',
      title: '3. Etika Dokumentasi Visual dan Kredit Karya',
      points: [
        'Pengambilan foto maupun video di lingkungan sekolah dilakukan dengan izin kegiatan serta menghormati privasi subjek.',
        'Setiap foto, poster video, dan infografis wajib mencantumkan takarir yang informatif serta kredit pembuat karya.',
        'Redaksi dilarang memanipulasi gambar berita yang dapat menyesatkan konteks peristiwa.',
      ],
    },
    {
      id: 'anti-plagiarisme',
      title: '4. Orisinalitas Naskah dan Anti-Plagiarisme',
      points: [
        'Seluruh artikel, esai, dan karya multimedia merupakan hasil liputan atau olah kreatif asli tim redaksi dan kontributor siswa.',
        'Pengutipan rujukan data atau pernyataan pihak lain wajib menyebutkan sumber secara jelas.',
      ],
    },
  ],
  demoNotice:
    'Edisi Demonstrasi: Pedoman ini disusun sebagai standar editorial contoh pada platform frontend Youth Broadcasting Corporation.',
};

export const PRIVACY_POLICY: PrivacyPolicyContent = {
  title: 'Kebijakan Privasi',
  subtitle: 'Tata Kelola Data & Penyimpanan Preferensi Lokal',
  updatedAt: '2026-11-26',
  intro:
    'Youth Broadcasting Corporation (YBC) menghargai privasi setiap pembaca—siswa, guru, orang tua, alumni, dan publik. Pada tahap demonstrasi frontend ini, portal beroperasi sepenuhnya di peramban tanpa pelacakan pihak ketiga dan tanpa pengiriman data ke server eksternal.',
  sections: [
    {
      id: 'tanpa-pelacakan',
      title: '1. Tanpa Server Backend dan Tanpa Pelacakan Pihak Ketiga',
      body: 'Situs ini tidak menggunakan basis data jarak jauh, tidak menanamkan skrip analitik iklan, dan tidak mengirimkan aktivitas membaca Anda ke layanan eksternal mana pun.',
    },
    {
      id: 'preferensi-lokal',
      title: '2. Penggunaan localStorage Terbatas',
      body: 'Penyimpanan peramban lokal (localStorage) hanya dipakai untuk menyimpan preferensi tampilan tema (terang/gelap) dan daftar artikel yang Anda tandai (bookmark) agar tetap tersedia saat halaman dimuat ulang.',
    },
    {
      id: 'simulasi-formulir',
      title: '3. Simulasi Formulir Kontak dan Login Redaksi',
      body: 'Formulir kontak serta halaman Login anggota redaksi berfungsi sebagai simulasi antarmuka (mode demo) untuk kesiapan integrasi API di masa mendatang. Masukan pada formulir tersebut tidak disimpan ke server ataupun ke localStorage.',
    },
    {
      id: 'perlindungan-narasumber',
      title: '4. Perlindungan Identitas dalam Materi Sampel',
      body: 'Seluruh artikel, profil tim redaksi, dan dokumentasi multimedia pada edisi ini menggunakan nama serta peristiwa fiktif sebagai materi sampel agar tidak mengungkap data pribadi siswa atau pihak nyata.',
    },
  ],
  storageKeys: [
    {
      key: 'tls_theme',
      purpose: 'Menyimpan pilihan mode tampilan antarmuka (light atau dark).',
    },
    {
      key: 'tls_bookmarks',
      purpose:
        'Menyimpan daftar ID artikel yang ditandai pembaca pada perangkat ini.',
    },
  ],
  demoNotice:
    'Kebijakan ini berlaku untuk versi demonstrasi frontend Youth Broadcasting Corporation dengan penyimpanan lokal terbatas pada tls_theme dan tls_bookmarks.',
};

export const CONTACT_INFO: ContactInfo = {
  email: 'redaksi@thelensa-smada.sch.id',
  address:
    'SMA Negeri 2 Baubau — Jl. Betoambari No. 67, Kel. Tanganapada, Kec. Murhum, Kota Baubau, Sulawesi Tenggara 93725',
  operationalHours: 'Senin – Jumat, pukul 14.30 – 17.00 WITA (Jam Ekstrakurikuler)',
  channels: [
    {
      label: 'Surel Redaksi',
      value: 'redaksi@thelensa-smada.sch.id',
      note: 'Untuk pengiriman rilis kegiatan, naskah opini siswa, dan hak jawab.',
    },
    {
      label: 'Sekretariat Redaksi',
      value:
        'SMA Negeri 2 Baubau — Jl. Betoambari No. 67, Kel. Tanganapada, Kec. Murhum, Kota Baubau, Sulawesi Tenggara 93725',
      note: 'Koordinasi tatap muka dan penyerahan kliping cetak.',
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
  demoNotice:
    'Formulir dan alamat kontak pada halaman ini berstatus simulasi frontend (Mode Demo) — tidak mengirim email sungguhan ke server.',
};
