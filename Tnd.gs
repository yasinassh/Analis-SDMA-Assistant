/**
 * SDMA Assistant - Fase 2: Logika Tata Naskah Dinas (fungsi murni tanpa akses Sheets/Drive/Docs)
 * Acuan: Pedoman Menteri Kominfo Nomor 03 Tahun 2019 tentang Tata Naskah Dinas.
 * Butuh: Surat.gs (tanggalIndo, namaBulan, susunNomorSurat, nomorUrutBerikut).
 */

const SPEC_TND = {
  SURAT_DINAS: {
    kode: 'SURAT_DINAS',
    doc_type: 'TND_SURAT_DINAS',
    nama: 'Surat Dinas',
    acuan: 'Contoh 15–18 (Permenkominfo 03/2019)',
    kertas: 'A4',
    font: 'Arial',
    ukuran_font: 12,
    judul_tengah: false,
    cap_dinas: true,
    kop_default: 'KOP_UNIT',
    ket_cap: 'Dibubuhi cap dinas untuk surat ekstern.'
  },
  NOTA_DINAS: {
    kode: 'NOTA_DINAS',
    doc_type: 'TND_NOTA_DINAS',
    nama: 'Nota Dinas',
    acuan: 'Contoh 10 (Permenkominfo 03/2019)',
    kertas: 'A4',
    font: 'Arial',
    ukuran_font: 12,
    judul_tengah: true,
    judul_teks: 'NOTA DINAS',
    cap_dinas: false,
    kop_default: 'KOP_UNIT',
    ket_cap: 'Nota Dinas TIDAK dibubuhi cap dinas (Pasal/Lampiran TND 03/2019).'
  },
  SURAT_TUGAS: {
    kode: 'SURAT_TUGAS',
    doc_type: 'TND_SURAT_TUGAS',
    nama: 'Surat Tugas',
    acuan: 'Contoh 8–9 (Permenkominfo 03/2019)',
    kertas: 'A4',
    font: 'Arial',
    ukuran_font: 12,
    judul_tengah: true,
    judul_teks: 'SURAT TUGAS',
    cap_dinas: true,
    kop_default: 'KOP_UNIT',
    ket_cap: 'Dibubuhi cap dinas pada tanda tangan pejabat berwenang.'
  },
  LAPORAN: {
    kode: 'LAPORAN',
    doc_type: 'TND_LAPORAN',
    nama: 'Laporan',
    acuan: 'Contoh 37 (Permenkominfo 03/2019)',
    kertas: 'A4',
    font: 'Arial',
    ukuran_font: 12,
    judul_tengah: true,
    judul_teks: 'LAPORAN',
    cap_dinas: false,
    kop_default: 'KOP_UNIT',
    ket_cap: 'Laporan internal tidak memerlukan cap dinas.'
  },
  SURAT_PERINTAH_PLT: {
    kode: 'SURAT_PERINTAH_PLT',
    doc_type: 'TND_SURAT_PERINTAH_PLT',
    nama: 'Surat Perintah Plt.',
    acuan: 'Contoh 49–50 (Permenkominfo 03/2019)',
    kertas: 'A4',
    font: 'Arial',
    ukuran_font: 12,
    judul_tengah: true,
    judul_teks: 'SURAT PERINTAH PELAKSANA TUGAS',
    cap_dinas: true,
    kop_default: 'KOP_UNIT',
    ket_cap: 'Dibubuhi cap dinas.'
  },
  SURAT_PERINTAH_PLH: {
    kode: 'SURAT_PERINTAH_PLH',
    doc_type: 'TND_SURAT_PERINTAH_PLH',
    nama: 'Surat Perintah Plh.',
    acuan: 'Contoh 51 (Permenkominfo 03/2019)',
    kertas: 'A4',
    font: 'Arial',
    ukuran_font: 12,
    judul_tengah: true,
    judul_teks: 'SURAT PERINTAH PELAKSANA HARIAN',
    cap_dinas: true,
    kop_default: 'KOP_UNIT',
    ket_cap: 'Dibubuhi cap dinas.'
  },
  BERITA_ACARA: {
    kode: 'BERITA_ACARA',
    doc_type: 'TND_BERITA_ACARA',
    nama: 'Berita Acara',
    acuan: 'Pedoman TND Kominfo 03/2019',
    kertas: 'A4',
    font: 'Arial',
    ukuran_font: 12,
    judul_tengah: true,
    judul_teks: 'BERITA ACARA',
    cap_dinas: true,
    kop_default: 'KOP_UNIT',
    ket_cap: 'Dibubuhi cap dinas sesuai pihak penandatangan.'
  },
  SURAT_PENGANTAR: {
    kode: 'SURAT_PENGANTAR',
    doc_type: 'TND_SURAT_PENGANTAR',
    nama: 'Surat Pengantar',
    acuan: 'Pedoman TND Kominfo 03/2019',
    kertas: 'A4',
    font: 'Arial',
    ukuran_font: 12,
    judul_tengah: false,
    cap_dinas: true,
    kop_default: 'KOP_UNIT',
    ket_cap: 'Dibubuhi cap dinas pada sisi pengirim.'
  },
  SURAT_KETERANGAN: {
    kode: 'SURAT_KETERANGAN',
    doc_type: 'TND_SURAT_KETERANGAN',
    nama: 'Surat Keterangan Umum',
    acuan: 'Contoh 33 (Permenkominfo 03/2019)',
    kertas: 'A4',
    font: 'Arial',
    ukuran_font: 12,
    judul_tengah: true,
    judul_teks: 'SURAT KETERANGAN',
    cap_dinas: true,
    kop_default: 'KOP_UNIT',
    ket_cap: 'Dibubuhi cap dinas.'
  }
};

const URUTAN_JENIS_TND = [
  'SURAT_DINAS', 'NOTA_DINAS', 'SURAT_TUGAS', 'LAPORAN',
  'SURAT_PERINTAH_PLT', 'SURAT_PERINTAH_PLH', 'BERITA_ACARA',
  'SURAT_PENGANTAR', 'SURAT_KETERANGAN'
];

// Margin & ukuran kertas dalam point (1 cm = 28.35 pt) sesuai Pedoman Menkominfo 03/2019
function dimensiHalamanTnd(kertas, jenisKop) {
  const isF4 = String(kertas || 'A4').toUpperCase() === 'F4';
  const pakaiKop = jenisKop && jenisKop !== 'TANPA_KOP';
  return {
    width: isF4 ? 612 : 595,
    height: isF4 ? 936 : 842,
    // Margin atas 5 cm (142 pt) bila memakai kop di header, atau 36 pt bila kop diletakkan di bagian atas body;
    // Margin atas 3,5 cm (99 pt) bila tanpa kop.
    marginTopBodyKop: 34,
    marginTopTanpaKop: 99,
    marginBottom: 71, // 2,5 cm
    marginLeft: 85,   // 3,0 cm
    marginRight: 71,  // 2,5 cm
    pakaiKop: pakaiKop
  };
}

// Susun blok daftar pegawai untuk Surat Tugas (bisa 1 atau banyak pegawai)
function formatDaftarPegawaiTnd(daftar) {
  if (!Array.isArray(daftar) || !daftar.length) return '-';
  if (daftar.length === 1) {
    const p = daftar[0];
    return [
      'Nama                 : ' + (p.nama || '-'),
      'NIP                  : ' + (p.nip || '-'),
      'Pangkat/Gol./Ruang   : ' + (p.pangkat_gol || '-'),
      'Jabatan              : ' + (p.jabatan || '-')
    ].join('\n');
  }
  return daftar.map(function (p, idx) {
    return (idx + 1) + '. ' + (p.nama || '-') +
      '\n    NIP / Pangkat/Gol. : ' + (p.nip || '-') + ' / ' + (p.pangkat_gol || '-') +
      '\n    Jabatan            : ' + (p.jabatan || '-');
  }).join('\n');
}

// Validasi input sebelum generate
function validasiInputTnd(jenis, d) {
  const sp = SPEC_TND[jenis];
  if (!sp) throw new Error('Jenis dokumen TND tidak dikenal: ' + jenis);
  if (!d.kode_satker) throw new Error('Satuan kerja wajib dipilih.');
  const tgl = tanggalIndo(d.tanggal_surat);
  if (!tgl) throw new Error('Tanggal naskah dinas tidak valid.');
  if (!d.pejabat || !String(d.pejabat.nama || '').trim()) {
    throw new Error('Pejabat penandatangan wajib dipilih.');
  }

  if (jenis === 'SURAT_DINAS') {
    if (!String(d.hal || '').trim()) throw new Error('Hal surat wajib diisi.');
    if (!String(d.tujuan || '').trim()) throw new Error('Tujuan surat (Yth.) wajib diisi.');
    if (!String(d.isi_surat || '').trim()) throw new Error('Isi surat wajib diisi.');
  } else if (jenis === 'NOTA_DINAS') {
    if (!String(d.tujuan || '').trim()) throw new Error('Tujuan Nota Dinas (Yth.) wajib diisi.');
    if (!String(d.dari || '').trim()) throw new Error('Pengirim Nota Dinas (Dari) wajib diisi.');
    if (!String(d.hal || '').trim()) throw new Error('Hal Nota Dinas wajib diisi.');
    if (!String(d.isi_surat || '').trim()) throw new Error('Isi Nota Dinas wajib diisi.');
  } else if (jenis === 'SURAT_TUGAS') {
    if (!Array.isArray(d.pegawai_list) || !d.pegawai_list.length) throw new Error('Pilih minimal 1 pegawai yang ditugaskan.');
    if (!String(d.untuk || '').trim()) throw new Error('Uraian tugas (Untuk) wajib diisi.');
  } else if (jenis === 'LAPORAN') {
    if (!String(d.tentang || '').trim()) throw new Error('Judul/Tentang Laporan wajib diisi.');
    if (!String(d.isi_kegiatan || '').trim()) throw new Error('Bagian Kegiatan yang Dilaksanakan wajib diisi.');
  } else if (jenis === 'SURAT_PERINTAH_PLT' || jenis === 'SURAT_PERINTAH_PLH') {
    if (!d.pegawai_target || !String(d.pegawai_target.nama || '').trim()) throw new Error('Pegawai yang diperintahkan wajib dipilih.');
    if (!String(d.jabatan_plt || '').trim()) throw new Error('Jabatan Plt./Plh. yang diemban wajib diisi.');
  } else if (jenis === 'BERITA_ACARA') {
    if (!String(d.tentang || '').trim()) throw new Error('Judul/Tentang Berita Acara wajib diisi.');
    if (!String(d.pihak_kedua_nama || '').trim()) throw new Error('Nama Pihak Kedua wajib diisi.');
    if (!String(d.isi_surat || '').trim()) throw new Error('Uraian Berita Acara wajib diisi.');
  } else if (jenis === 'SURAT_PENGANTAR') {
    if (!String(d.tujuan || '').trim()) throw new Error('Tujuan Surat Pengantar (Yth.) wajib diisi.');
    if (!String(d.daftar_barang || '').trim()) throw new Error('Daftar naskah/barang yang dikirim wajib diisi.');
  } else if (jenis === 'SURAT_KETERANGAN') {
    if (!String(d.subjek_nama || '').trim()) throw new Error('Nama pihak yang diterangkan wajib diisi.');
    if (!String(d.isi_surat || '').trim()) throw new Error('Isi keterangan wajib diisi.');
  }
  return true;
}

// Bangun peta placeholder untuk semua jenis dokumen TND
function susunPlaceholderTnd(jenis, d) {
  const sp = SPEC_TND[jenis];
  const kf = d.konfig || {};
  const st = d.satker || {};
  const pj = d.pejabat || {};
  const pt = d.pegawai_target || {};
  const tgl = tanggalIndo(d.tanggal_surat);
  const unitSurat = st.nama_unit_surat || st.nama_satker || '';
  const tembusanTeks = String(d.tembusan || '').trim();

  const m = {
    NOMOR_SURAT: String(d.nomor_surat || ''),
    JUDUL_DOKUMEN: sp.judul_teks || '',
    NAMA_KEMENTERIAN: String(kf.nama_kementerian || '').toUpperCase(),
    NAMA_DITJEN: String(kf.nama_ditjen || '').toUpperCase(),
    NAMA_SATKER: String(st.nama_satker || ''),
    NAMA_UNIT_SURAT: String(unitSurat).toUpperCase(),
    ALAMAT_KOP: String(kf.alamat_kop || ''),
    KOTA: String(kf.kota_surat || ''),
    TANGGAL_SURAT: tgl,

    // Pejabat penandatangan
    NAMA_PEJABAT: String(pj.nama || ''),
    NIP_PEJABAT: String(pj.nip || ''),
    JABATAN_PEJABAT: String(pj.jabatan || ''),

    // Atribut surat umum & nota dinas
    SIFAT: String(d.sifat || 'Biasa'),
    LAMPIRAN: String(d.lampiran || '-'),
    HAL: String(d.hal || ''),
    TUJUAN: String(d.tujuan || ''),
    ALAMAT_TUJUAN: String(d.alamat_tujuan || 'di Tempat'),
    DARI: String(d.dari || pj.jabatan || ''),
    ISI_SURAT: String(d.isi_surat || ''),
    TEMBUSAN: tembusanTeks ? ('Tembusan:\n' + tembusanTeks) : '',

    // Surat Tugas / Plt / Plh / Keterangan
    MENIMBANG: String(d.menimbang || 'bahwa untuk kelancaran pelaksanaan tugas kedinasan, perlu menerbitkan surat ini.'),
    DASAR: String(d.dasar || '-'),
    DAFTAR_PEGAWAI: formatDaftarPegawaiTnd(d.pegawai_list || []),
    UNTUK: String(d.untuk || ''),
    WAKTU_PELAKSANAAN: String(d.waktu_pelaksanaan || '-'),
    TEMPAT_PELAKSANAAN: String(d.tempat_pelaksanaan || '-'),

    // Target Plt / Plh / Keterangan
    NAMA_TARGET: String(d.subjek_nama || pt.nama || ''),
    NIP_TARGET: String(d.subjek_nip || pt.nip || '-'),
    PANGKAT_TARGET: String(d.subjek_pangkat || pt.pangkat_gol || '-'),
    JABATAN_TARGET: String(d.subjek_jabatan || pt.jabatan || '-'),
    JABATAN_PLT: String(d.jabatan_plt || ''),
    TANGGAL_MULAI: d.tanggal_mulai ? (tanggalIndo(d.tanggal_mulai) || d.tanggal_mulai) : '-',
    TANGGAL_SELESAI: d.tanggal_selesai ? (tanggalIndo(d.tanggal_selesai) || d.tanggal_selesai) : 'ditetapkannya pejabat definitif',

    // Laporan (Contoh 37)
    TENTANG: String(d.tentang || '').toUpperCase(),
    LAP_UMUM: String(d.lap_umum || '-'),
    LAP_MAKSUD: String(d.lap_maksud || '-'),
    LAP_RUANG_LINGKUP: String(d.lap_ruang_lingkup || '-'),
    LAP_DASAR: String(d.dasar || '-'),
    LAP_KEGIATAN: String(d.isi_kegiatan || '-'),
    LAP_HASIL: String(d.lap_hasil || '-'),
    LAP_SIMPULAN: String(d.lap_simpulan || '-'),
    LAP_PENUTUP: String(d.lap_penutup || 'Demikian laporan ini disampaikan sebagai bahan pertanggungjawaban dan tindak lanjut.'),

    // Berita Acara & Surat Pengantar
    HARI_TANGGAL_BA: String(d.hari_tanggal_ba || tgl),
    PIHAK_KEDUA_NAMA: String(d.pihak_kedua_nama || '-'),
    PIHAK_KEDUA_NIP: String(d.pihak_kedua_nip || '-'),
    PIHAK_KEDUA_JABATAN: String(d.pihak_kedua_jabatan || '-'),
    PEJABAT_MENGETAHUI_JABATAN: String(d.mengetahui_jabatan || ''),
    PEJABAT_MENGETAHUI_NAMA: String(d.mengetahui_nama || ''),
    PEJABAT_MENGETAHUI_NIP: String(d.mengetahui_nip || ''),
    DAFTAR_BARANG: String(d.daftar_barang || ''),
    BANYAKNYA: String(d.banyaknya || '1 (satu) berkas'),
    KETERANGAN_PENGANTAR: String(d.keterangan_pengantar || 'Disampaikan dengan hormat untuk dapat dipergunakan sebagaimana mestinya.')
  };
  return m;
}