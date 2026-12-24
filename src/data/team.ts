import type { EditorialMember, EditorialRole } from '../types/editorial';
import { TEAM_IMAGES } from './assets';

export const EDITORIAL_ROLE_ORDER: EditorialRole[] = [
  'Pemimpin Ekskul Jurnalistik',
  'Redaktur',
  'Editor',
  'Reporter',
  'Fotografer',
  'Videografer',
  'Desainer',
  'Anggota tim',
];

export const EDITORIAL_TEAM: EditorialMember[] = [
  {
    id: 'team-01',
    name: 'Nadia Kusuma (Profil Demo)',
    role: 'Pemimpin Ekskul Jurnalistik',
    roleDescription:
      'Memimpin koordinasi program ekstrakurikuler jurnalistik, rapat proyeksi mingguan, serta menjaga standar etika dan independensi redaksi sekolah.',
    division: 'Pimpinan Umum & Redaksi',
    bio: 'Siswa kelas XII (karakter sampel) yang memimpin rapat koordinasi lintas divisi Youth Broadcasting Corporation dan membimbing kaderisasi anggota baru.',
    photoUrl: TEAM_IMAGES['team-01'],
    photoAlt: 'Ilustrasi potret profil demo Nadia Kusuma, Pemimpin Ekskul Jurnalistik',
    isDemo: true,
  },
  {
    id: 'team-02',
    name: 'Bagas Wijaya (Profil Demo)',
    role: 'Redaktur',
    roleDescription:
      'Menyusun kalender liputan tiap rubrik, membagi penugasan reporter, serta memastikan keseimbangan sudut pandang berita utama.',
    division: 'Meja Redaktur Berita & Opini',
    bio: 'Bertanggung jawab atas penjadwalan penerbitan artikel Berita, Kegiatan Sekolah, dan Opini pada edisi demonstrasi YBC.',
    photoUrl: TEAM_IMAGES['team-02'],
    photoAlt: 'Ilustrasi potret profil demo Bagas Wijaya, Redaktur Youth Broadcasting Corporation',
    isDemo: true,
  },
  {
    id: 'team-03',
    name: 'Alya Permata (Profil Demo)',
    role: 'Editor',
    roleDescription:
      'Melakukan penyuntingan bahasa Indonesia baku, verifikasi fakta, pengecekan kutipan narasumber, dan kesesuaian pedoman redaksi.',
    division: 'Penyuntingan & Verifikasi Fakta',
    bio: 'Memeriksa kelengkapan unsur 5W+1H, akurasi ejaan, serta kelayakan judul sebelum naskah ditayangkan ke portal.',
    photoUrl: TEAM_IMAGES['team-03'],
    photoAlt: 'Ilustrasi potret profil demo Alya Permata, Editor Youth Broadcasting Corporation',
    isDemo: true,
  },
  {
    id: 'team-04',
    name: 'Rafi Santoso (Profil Demo)',
    role: 'Reporter',
    roleDescription:
      'Melakukan peliputan lapangan, wawancara narasumber guru dan siswa, serta menyusun laporan berita faktual dari lokasi kegiatan.',
    division: 'Peliputan Berita & Akademik',
    bio: 'Aktif meliput agenda akademik, pembaruan fasilitas belajar, dan forum komunikasi warga sekolah.',
    photoUrl: TEAM_IMAGES['team-04'],
    photoAlt: 'Ilustrasi potret profil demo Rafi Santoso, Reporter Youth Broadcasting Corporation',
    isDemo: true,
  },
  {
    id: 'team-05',
    name: 'Tari Lestari (Profil Demo)',
    role: 'Reporter',
    roleDescription:
      'Menulis feature human-interest, profil prestasi pelajar, dan kisah keseharian kegiatan ekstrakurikuler di lingkungan sekolah.',
    division: 'Peliputan Cerita Siswa & Prestasi',
    bio: 'Menggarap rubrik Cerita Siswa dan Prestasi dengan pendekatan naratif yang hangat serta berimbang.',
    photoUrl: TEAM_IMAGES['team-05'],
    photoAlt: 'Ilustrasi potret profil demo Tari Lestari, Reporter Youth Broadcasting Corporation',
    isDemo: true,
  },
  {
    id: 'team-06',
    name: 'Dimas Aditya (Profil Demo)',
    role: 'Fotografer',
    roleDescription:
      'Mengabadikan momen penting kegiatan sekolah, menyusun takarir foto jurnalistik, dan mengelola arsip dokumentasi visual.',
    division: 'Divisi Fotografi Jurnalistik',
    bio: 'Memastikan setiap berita utama dan galeri multimedia memiliki dokumentasi visual yang informatif dengan kredit jelas.',
    photoUrl: TEAM_IMAGES['team-06'],
    photoAlt: 'Ilustrasi potret profil demo Dimas Aditya, Fotografer Youth Broadcasting Corporation',
    isDemo: true,
  },
  {
    id: 'team-07',
    name: 'Fajar Nugroho (Profil Demo)',
    role: 'Videografer',
    roleDescription:
      'Memproduksi video liputan pendek, dokumenter mini sekolah, serta mengatur kualitas audio dan visual dokumentasi multimedia.',
    division: 'Divisi Video & Dokumenter',
    bio: 'Menyusun naskah visual dan rekaman dokumenter kegiatan tahunan serta profil inspiratif pelajar SMADA.',
    photoUrl: TEAM_IMAGES['team-07'],
    photoAlt: 'Ilustrasi potret profil demo Fajar Nugroho, Videografer Youth Broadcasting Corporation',
    isDemo: true,
  },
  {
    id: 'team-08',
    name: 'Kirana Putri (Profil Demo)',
    role: 'Desainer',
    roleDescription:
      'Merancang tata letak infografis editorial, ilustrasi tajuk, denah liputan, serta menjaga konsistensi identitas visual YBC.',
    division: 'Tata Letak & Grafis Editorial',
    bio: 'Mengembangkan ilustrasi visual dan infografis pendukung artikel agar data sekolah mudah dipahami pembaca.',
    photoUrl: TEAM_IMAGES['team-08'],
    photoAlt: 'Ilustrasi potret profil demo Kirana Putri, Desainer Youth Broadcasting Corporation',
    isDemo: true,
  },
  {
    id: 'team-09',
    name: 'Siti Rahmawati (Profil Demo)',
    role: 'Anggota tim',
    roleDescription:
      'Membantu riset data latar berita, transkripsi hasil wawancara, serta pengelolaan indeks Arsip Digital lintas semester.',
    division: 'Riset & Arsip Digital',
    bio: 'Mendukung tim redaksi dalam pencatatan kliping, klasifikasi rubrik, dan penelusuran arsip edisi terdahulu.',
    photoUrl: TEAM_IMAGES['team-09'],
    photoAlt: 'Ilustrasi potret profil demo Siti Rahmawati, Anggota tim Youth Broadcasting Corporation',
    isDemo: true,
  },
  {
    id: 'team-10',
    name: 'Hendra Pratama (Profil Demo)',
    role: 'Anggota tim',
    roleDescription:
      'Mendukung logistik peliputan acara sekolah, koordinasi jadwal narasumber, dan distribusi buletin informasi siswa.',
    division: 'Operasional & Publikasi Redaksi',
    bio: 'Berperan aktif membantu kelancaran liputan festival sekolah serta pencatatan umpan balik pembaca.',
    photoUrl: TEAM_IMAGES['team-10'],
    photoAlt: 'Ilustrasi potret profil demo Hendra Pratama, Anggota tim Youth Broadcasting Corporation',
    isDemo: true,
  },
];
