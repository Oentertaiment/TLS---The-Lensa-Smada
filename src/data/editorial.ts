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
  subtitle: 'Profil Ekstrakurikuler Jurnalistik',
  tagline: 'Stories • Facts • Perspectives',
  descriptionLabel: 'Official Student Journalism Media.',
  summary:
    'THE LENSA SMADA (TLS) adalah portal jurnalisme dan berita sekolah yang dikelola oleh ekstrakurikuler jurnalistik SMA Negeri 2 Baubau sebagai ruang informasi faktual, dokumentasi kegiatan, dan wadah gagasan pelajar bagi siswa, guru, orang tua, alumni, serta masyarakat umum.',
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
    'Pada versi demonstrasi frontend ini, arsitektur data dan layanan disusun siap terhubung ke API jurnalistik di masa mendatang tanpa mengubah antarmuka pembaca.',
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
  demoNotice:
    'Catatan Demo: Profil institusional ini merupakan materi contoh frontend untuk portal THE LENSA SMADA (TLS) tanpa koneksi basis data langsung.',
};

export const EDITORIAL_GUIDELINES: EditorialGuidelinesContent = {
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
        'Setiap materi demonstrasi atau ilustrasi sampel wajib diberi label keterangan yang transparan.',
      ],
    },
    {
      id: 'keberimbangan-hak-jawab',
      title: '2. Keberimbangan Berita dan Hak Jawab',
      points: [
        'Berita yang menyangkut kebijakan atau kepentingan bersama wajib memuat konfirmasi lebih dari satu pihak.',
        'Warga sekolah yang merasa dirugikan atau menemukan kekeliruan faktual berhak mengajukan hak jawab maupun permohonan ralat melalui kanal kontak jurnalis.',
        'Koreksi terhadap kekeliruan informasi dicantumkan secara terbuka pada bagian akhir artikel terkait.',
      ],
    },
    {
      id: 'etika-visual-kredit',
      title: '3. Etika Dokumentasi Visual dan Kredit Karya',
      points: [
        'Pengambilan foto maupun video di lingkungan sekolah dilakukan dengan izin kegiatan serta menghormati privasi subjek.',
        'Setiap foto, poster video, dan infografis wajib mencantumkan takarir yang informatif serta kredit pembuat karya.',
        'Jurnalis dilarang memanipulasi gambar berita yang dapat menyesatkan konteks peristiwa.',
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
  demoNotice:
    'Edisi Demonstrasi: Pedoman ini disusun sebagai standar editorial contoh pada platform frontend THE LENSA SMADA.',
};

export const PRIVACY_POLICY: PrivacyPolicyContent = {
  title: 'Kebijakan Privasi',
  subtitle: 'Bagaimana Kami Menjaga Data & Kenyamananmu',
  updatedAt: '2026-11-26',
  intro:
    'THE LENSA SMADA (TLS) menghargai privasi setiap pembaca—siswa, guru, orang tua, alumni, dan masyarakat umum. Berikut penjelasan sederhana tentang data yang kami gunakan di website ini.',
  sections: [
    {
      id: 'tanpa-pelacakan',
      title: '1. Tidak Melacak Aktivitas Membaca',
      body: 'Website ini tidak menampilkan iklan pelacak dan tidak membagikan kebiasaan membaca kamu kepada pihak lain.',
    },
    {
      id: 'preferensi-lokal',
      title: '2. Menyimpan Pilihan Pribadi di Perangkatmu',
      body: 'Kami hanya menyimpan pilihan tampilan (terang atau gelap) dan daftar berita yang kamu simpan supaya tidak hilang saat halaman dibuka ulang.',
    },
    {
      id: 'simulasi-formulir',
      title: '3. Formulir Kontak & Login Jurnalis',
      body: 'Pada mode demo, formulir kontak dan halaman login jurnalis hanya digunakan sebagai contoh tampilan dan tidak mengirim data ke mana pun.',
    },
    {
      id: 'perlindungan-narasumber',
      title: '4. Perlindungan Identitas Siswa',
      body: 'Untuk contoh berita, profil tim, dan galeri foto pada edisi demo, kami menggunakan nama dan cerita contoh agar privasi siswa tetap terjaga.',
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
  demoNotice:
    'Kebijakan ini berlaku untuk tampilan contoh website THE LENSA SMADA.',
};

export const CONTACT_INFO: ContactInfo = {
  email: 'redaksi@thelensa-smada.sch.id',
  address:
    'SMA Negeri 2 Baubau — Jl. Betoambari No. 67, Kel. Tanganapada, Kec. Murhum, Kota Baubau, Sulawesi Tenggara 93725',
  operationalHours: 'Senin – Jumat, pukul 14.30 – 17.00 WITA (Jam Ekstrakurikuler)',
  channels: [
    {
      label: 'Surel Jurnalis',
      value: 'redaksi@thelensa-smada.sch.id',
      note: 'Untuk pengiriman rilis kegiatan, naskah opini siswa, dan hak jawab.',
    },
    {
      label: 'Sekretariat Jurnalis',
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
