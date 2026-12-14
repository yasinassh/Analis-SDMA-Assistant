// Penanda versi untuk pemeriksa file di Beranda (Paket 8). Naikkan bila file ini diganti di paket berikutnya.
var VERSI_BERKAS_PORTALDATA = 8;

/**
 * Portal SDMO: Monitoring AK JF 5 Tahun, Peta Jabatan & ABK, Tim Kerja SK, KB TU & Profil Pegawai.
 * Acuan: PermenPANRB 1/2023, PerBKN 3/2023, PerBKN 4/2025, UU 20/2023 Ps. 65-66, UU 27/2022 (PDP).
 */

const SKEMA_PORTAL = {
  Master_Peta_Jabatan: [
    'kode_jabatan', 'unit_eselon_2', 'tim_kerja', 'rumpun_jabatan',
    'nama_jabatan', 'jenjang_atau_kelas', 'formasi_sk_menteri',
    'rekomendasi_abk_konsultan', 'jam_kerja_efektif_abk',
    'ikhtisar_infojab', 'kualifikasi_pendidikan', 'tugas_pokok_ringkas',
    'iki_mandatory_jf', 'regulasi_jf_acuan'
  ],
  Master_Tim_Kerja: [
    'id_tim', 'kode_satker', 'nama_tim_kerja', 'jenis_tim',
    'nomor_sk_tim', 'tanggal_sk_tim', 'masa_berlaku_sk',
    'ruang_lingkup_tim', 'link_pdf_sk_tim', 'aktif'
  ],
  Anggota_Tim_Kerja: [
    'id_penugasan', 'id_tim', 'nip_atau_id', 'peran_dalam_tim',
    'uraian_pekerjaan_sk', 'target_output_sk', 'porsi_beban_persen'
  ],
  KB_Prosedur_SDM: [
    'kode_sop', 'klaster_layanan', 'judul_prosedur', 'subjek_berlaku',
    'dasar_hukum_aktif', 'ringkasan_syarat_wajib', 'alur_tahapan_tu',
    'estimasi_sla', 'ceklis_berkas_pdf', 'link_templat_nota_dinas',
    'pic_sdmo_unit'
  ]
};

const SEED_KB_SOP_2026 = [
  ['SOP-01', 'Siklus Karier & Kepangkatan', 'Kenaikan Pangkat Reguler & Pilihan JF (12 Periode)', 'PNS', 'Peraturan BKN No. 4 Tahun 2025; PermenPANRB No. 1 Tahun 2023', 'Masa kerja pangkat minimal 2 tahun, SKP 2 tahun terakhir minimal Baik, PAK konversi terpenuhi (untuk JF), serta lulus Ukom bila naik jenjang.', '1. TU Satker verifikasi kelengkapan pada H-45 periode (tanggal 1 tiap bulan).\n2. Input usulan & unggah berkas ke SIASN.\n3. Verifikasi Biro SDMO & penetapan Pertek BKN.', '14 hari kerja sebelum TMT tanggal 1 bulan berikutnya', 'SK Pangkat terakhir; SKP 2 tahun terakhir; PAK Konversi; Sertifikat Ukom (bila naik jenjang); SK Jabatan', '', 'Tim Mutasi & Kepangkatan SDMO'],
  ['SOP-02', 'Siklus Karier & Kepangkatan', 'Kenaikan Gaji Berkala (KGB)', 'PNS, PPPK', 'PP No. 5 Tahun 2024; PermenPANRB No. 7 Tahun 2023', 'Memenuhi masa kerja golongan (MKG) 2 tahun sejak KGB/SK terakhir dan predikat kinerja tahunan minimal Baik.', '1. Sistem mendeteksi jatuh tempo H-60.\n2. TU Satker menyiapkan draf Surat Pemberitahuan KGB.\n3. Penandatanganan PPK/Pejabat berwenang & tembusan ke PPABP untuk pemutakhiran Gaji Web.', '5 hari kerja', 'SK Pangkat/Kontrak terakhir; Pemberitahuan KGB sebelumnya; SKP tahun terakhir', '', 'Tim Kesejahteraan & Penggajian SDMO'],
  ['SOP-03', 'Siklus Karier & Kepangkatan', 'Kenaikan Jenjang Jabatan Fungsional', 'PNS', 'PermenPANRB No. 1 Tahun 2023; Peraturan BKN No. 3 Tahun 2023', 'Memenuhi Angka Kredit kumulatif kenaikan jenjang, lulus Uji Kompetensi (Ukom), tersedia lowongan formasi pada Peta Jabatan, dan SKP 2 tahun terakhir minimal Baik.', '1. Cek ketersediaan formasi jenjang pada Peta Jabatan.\n2. Usulkan peserta Ukom ke Instansi Pembina JF.\n3. Terbitkan PAK & usulkan SK pengangkatan jenjang baru.', '20 hari kerja pasca sertifikat Ukom terbit', 'PAK Konversi terakhir; Sertifikat Lulus Ukom; Rekomendasi formasi Peta Jabatan; SKP 2 tahun terakhir', '', 'Tim Pengembangan Karier JF SDMO'],
  ['SOP-04', 'Siklus Karier & Kepangkatan', 'Mutasi Internal & Antar-Unit (Pola 2-5 Tahun)', 'PNS', 'Peraturan BKN No. 5 Tahun 2019', 'Telah bertugas minimal 2 tahun pada unit asal, tersedia formasi pada unit tujuan sesuai ABK, dan mendapat persetujuan pimpinan unit asal serta tujuan.', '1. Pengajuan nota dinas permohonan mutasi disertai analisis ABK.\n2. Rapat pertimbangan Baperjakat / Tim Penilai Kinerja.\n3. Penerbitan SK Mutasi & SPMT.', '15 hari kerja', 'Nota Dinas persetujuan pimpinan unit; Peta Jabatan & ABK unit tujuan; SK Pangkat terakhir; SKP 2 tahun terakhir; Bebas temuan/disiplin', '', 'Tim Mutasi & Kepangkatan SDMO'],
  ['SOP-05', 'Siklus Karier & Kepangkatan', 'Ujian Dinas & Ujian Penyesuaian Kenaikan Pangkat (UPKP/UDPI)', 'PNS', 'SE Kepala BKN No. 10 Tahun 2024', 'PNS pelaksana pada pangkat puncak golongan II/d atau III/d (Ujian Dinas) atau memiliki ijazah lebih tinggi yang diakui (UPKP), SKP minimal Baik.', '1. Inventarisasi peserta oleh TU Satker.\n2. Pendaftaran kolektif ke Biro SDMO.\n3. Pelaksanaan CAT BKN & penerbitan STLUD/STLUPKP.', 'Mengikuti jadwal CAT BKN (2x setahun)', 'SK Pangkat terakhir; SKP 2 tahun terakhir; Ijazah & transkrip legalisir + izin/tugas belajar (khusus UPKP)', '', 'Tim Pengembangan Karier SDMO'],
  ['SOP-06', 'Bangkom & Kinerja', 'Tugas Belajar (Biaya Mandiri & Beasiswa)', 'PNS', 'SE MenPANRB No. 28 Tahun 2021', 'Masa kerja minimal 1 tahun sejak PNS, akreditasi program studi minimal B/Baik Sekali, linier dengan kebutuhan organisasi, dan tidak sedang menjalani hukuman disiplin.', '1. TU Satker meneruskan permohonan + analisis kebutuhan jabatan.\n2. Verifikasi akreditasi & kesesuaian rumpun ilmu.\n3. Penerbitan SK Tugas Belajar (dengan atau tanpa pembebasan tugas).', '10 hari kerja', 'Surat permohonan; LoA / bukti lulus seleksi; Sertifikat akreditasi prodi; SK PNS & Pangkat terakhir; SKP 2 tahun terakhir', '', 'Tim Pengembangan Kompetensi SDMO'],
  ['SOP-07', 'Bangkom & Kinerja', 'Pencantuman Gelar Akademik & Tambahan 25% AK JF', 'PNS', 'SE Kepala BKN No. 3 Tahun 2025; PermenPANRB No. 1 Tahun 2023', 'Ijazah diperoleh melalui mekanisme Tugas Belajar/Izin Belajar sah, terakreditasi, dan relevan dengan tugas jabatan; JF mendapat tambahan 25% AK kebutuhan kenaikan pangkat.', '1. Verifikasi keabsahan PDDikti & SK Tugas Belajar.\n2. Pengajuan usul pencantuman gelar ke BKN via SIASN.\n3. Penetapan PAK tambahan 25% (bagi JF) setelah surat persetujuan BKN terbit.', '14 hari kerja', 'Ijazah & transkrip legalisir; Tangkapan layar PDDikti; SK Tugas Belajar; SK Pangkat terakhir; PAK terakhir (untuk JF)', '', 'Tim Pengembangan Kompetensi SDMO'],
  ['SOP-08', 'Bangkom & Kinerja', 'Pemenuhan Hak Pengembangan Kompetensi (20/24 JP) & SIMPATIK', 'PNS, PPPK', 'UU No. 20 Tahun 2023 Ps. 49; PerLAN No. 10 Tahun 2018', 'PNS wajib memenuhi minimal 20 JP/tahun dan PPPK maksimal 24 JP/tahun melalui jalur klasikal maupun non-klasikal (coaching, mentoring, e-learning).', '1. Pegawai mengunggah sertifikat/laporan non-klasikal ke portal SIMPATIK.\n2. TU Satker memvalidasi kesesuaian bukti JP.\n3. Sinkronisasi rekap JP triwulanan ke SDMO Eselon I.', '3 hari kerja per pengajuan', 'Sertifikat diklat/webinar atau Surat Tugas + Laporan Coaching/Mentoring', '', 'Tim Pengembangan Kompetensi SDMO'],
  ['SOP-09', 'Bangkom & Kinerja', 'Pengelolaan SKP E-Kinerja BKN & Pola Kerja Fleksibel (FWA)', 'PNS, PPPK', 'Peraturan BKN No. 2 Tahun 2026; PermenPANRB No. 4 Tahun 2025', 'Penyusunan SKP mengacu pada matriks peran hasil (MPH) unit; pengajuan FWA wajib memenuhi syarat masa kerja, kinerja minimal Baik, dan tidak mengganggu layanan publik.', '1. Penetapan SKP awal tahun & evaluasi periodik di E-Kinerja BKN.\n2. Pengajuan permohonan FWA (WFA/jam fleksibel) melalui pimpinan unit.\n3. Monitoring capaian output harian/mingguan.', '5 hari kerja (penetapan FWA)', 'Dokumen SKP E-Kinerja; Form usulan FWA disetujui atasan langsung; Jadwal piket layanan', '', 'Tim Kinerja & Tata Laksana SDMO'],
  ['SOP-10', 'Cuti, Disiplin & Perlindungan', 'Layanan Cuti ASN & PPPK (Tahunan, Besar, Sakit, Melahirkan, Alasan Penting)', 'PNS, PPPK, PPPK Paruh Waktu', 'PP No. 11 Tahun 2017 jo. PP No. 17 Tahun 2020; PerBKN No. 7 Tahun 2022', 'Cuti tahunan mensyaratkan masa kerja 1 tahun terus-menerus; cuti sakit > 14 hari wajib melampirkan surat keterangan dokter pemerintah.', '1. Pegawai mengajukan cuti melalui sistem/formulir resmi.\n2. Persetujuan atasan langsung terkait pelimpahan tugas.\n3. Penerbitan Surat Izin Cuti oleh pejabat berwenang & pencatatan presensi.', '2 hari kerja (1 hari untuk cuti darurat)', 'Formulir permohonan cuti; Surat keterangan dokter (cuti sakit/melahirkan); Bukti pendukung alasan penting', '', 'Tim Pembinaan & Kesejahteraan SDMO'],
  ['SOP-11', 'Cuti, Disiplin & Perlindungan', 'Penegakan Disiplin & Laporan Perkawinan / Izin Perceraian', 'PNS, PPPK', 'PP No. 94 Tahun 2021; PP No. 10 Tahun 1983 jo. PP No. 45 Tahun 1990', 'Laporan perkawinan pertama wajib disampaikan paling lambat 1 tahun setelah menikah; permohonan izin perceraian wajib melalui mediasi berjenjang sebelum ke pengadilan.', '1. Laporan perkawinan dicatat untuk penerbitan Kartu Istri/Suami (Karis/Karsu).\n2. Untuk perceraian/pelanggaran disiplin, dibentuk tim pemeriksa sesuai tingkat hukuman.\n3. Penerbitan keputusan pejabat berwenang.', '7 hari kerja (Karis/Karsu); 21 hari kerja (pemeriksaan)', 'Akta nikah & pas foto (Karis/Karsu); BAP pemeriksaan & bukti pelanggaran (disiplin)', '', 'Tim Pembinaan & Hukum Kepegawaian SDMO'],
  ['SOP-12', 'Cuti, Disiplin & Perlindungan', 'Klaim JKK, JKM & Pengurusan Hak Pegawai Meninggal Dunia', 'PNS, PPPK, PPPK Paruh Waktu, PJLP', 'PP No. 70 Tahun 2015 jo. PP No. 66 Tahun 2017; Permenaker terkait', 'Kejadian kecelakaan kerja wajib dilaporkan paling lambat 3x24 jam; santunan kematian diurus melalui PT Taspen (ASN) atau BPJS Ketenagakerjaan (PPPK/PJLP).', '1. TU Satker menerbitkan laporan kronologi kejadian & surat keterangan kematian.\n2. Pendampingan ahli waris melengkapi formulir klaim Taspen/BPJS.\n3. Penerbitan SK Pemberhentian dengan hormat karena meninggal dunia & hak pensiun janda/duda.', '5 hari kerja (pemberkasan internal)', 'Surat keterangan kematian/Visum; Kronologi kejadian; Kartu Taspen/BPJS; Akta nikah & KK ahli waris', '', 'Tim Kesejahteraan & Perlindungan SDMO'],
  ['SOP-13', 'Pemberhentian, SKPP & PJLP', 'Pemberhentian & Pensiun Batas Usia Pensiun (BUP)', 'PNS', 'UU No. 20 Tahun 2023; PP No. 11 Tahun 2017', 'Usia 58 tahun (Pelaksana/JF Ahli Pertama-Muda/Administrator), 60 tahun (JPT/JF Madya), 65 tahun (JF Utama); berkas diajukan paling lambat 12 bulan sebelum TMT BUP.', '1. Peringatan otomatis sistem pada H-12 bulan sebelum BUP.\n2. TU Satker mengumpulkan daftar riwayat keluarga & pas foto.\n3. Pengajuan Pertek BKN & penerbitan SK Pensiun.', '30 hari kerja sebelum TMT BUP', 'SK CPNS & PNS; SK Pangkat terakhir; Daftar susunan keluarga; Akta nikah & akta lahir anak; Pas foto terbaru', '', 'Tim Pemberhentian & Pensiun SDMO'],
  ['SOP-14', 'Pemberhentian, SKPP & PJLP', 'Pemberhentian Atas Permintaan Sendiri (APS) / Mengundurkan Diri', 'PNS, PPPK, PPPK Paruh Waktu', 'Peraturan BKN No. 3 Tahun 2020', 'Tidak sedang dalam proses pemeriksaan disiplin/peradilan dan tidak terikat kewajiban ikatan dinas yang belum selesai.', '1. Surat permohonan bermeterai diketahui pimpinan unit.\n2. Verifikasi bebas tanggungan BMN, keuangan, dan ikatan dinas.\n3. Penerbitan SK Pemberhentian dengan hormat atas permintaan sendiri.', '14 hari kerja', 'Surat permohonan bermeterai; Surat pernyataan bebas tanggungan BMN/keuangan; SK Pangkat/Kontrak terakhir', '', 'Tim Pemberhentian & Pensiun SDMO'],
  ['SOP-15', 'Pemberhentian, SKPP & PJLP', 'Penerbitan Surat Keterangan Penghentian Pembayaran (SKPP) Elektronik', 'PNS, PPPK', 'PMK No. 62 Tahun 2023 jo. PMK No. 41 Tahun 2026', 'Diterbitkan setelah SK Mutasi/Pensiun/Pemberhentian ditetapkan dan SPMT/tanggal berhenti pembayaran gaji terakhir diverifikasi oleh PPABP.', '1. PPABP merekam penghentian gaji/tukin pada Aplikasi Gaji Web.\n2. Penerbitan draf SKPP elektronik & pengesahan KPA.\n3. Pengesahan SKPP oleh KPPN mitra kerja.', '3 hari kerja setelah SK & SPMT diterima', 'SK Mutasi/Pensiun/Pemberhentian; SPMT atau Surat Keterangan Berhenti Bekerja; Kartu Gaji terakhir', '', 'PPABP & Tim Penggajian Satker'],
  ['SOP-16', 'Pemberhentian, SKPP & PJLP', 'Evaluasi & Perpanjangan Kontrak PPPK serta BAST Bulanan PJLP', 'PPPK, PPPK Paruh Waktu, PJLP', 'UU No. 20 Tahun 2023; Perpres No. 46 Tahun 2025', 'Perpanjangan PPPK berdasarkan evaluasi kinerja tahunan & kebutuhan formasi; pembayaran bulanan PJLP wajib dilampiri BAST & rubrik capaian SLA tanpa nomenklatur jabatan ASN.', '1. Evaluasi kinerja H-60 sebelum akhir kontrak PPPK/PJLP.\n2. Penyusunan KAK, HPS (termasuk BPJS pemberi kerja), dan SPK baru bagi PJLP.\n3. Penerbitan BAST bulanan sebagai dasar pembayaran Belanja Barang.', '10 hari kerja (perpanjangan); 2 hari kerja/bulan (BAST)', 'Penilaian kinerja tahunan/bulanan; KAK & HPS (PJLP); SPK; Laporan aktivitas & BAST bulanan', '', 'PPK & Tim Pengadaan/SDM Satker']
];

function migrasiPortalSdma_() {
  const ss = getDb_();
  const logPerubahan = [];

  const shPeg = ss.getSheetByName('Data_Pegawai');
  if (shPeg) {
    const lastCol = Math.max(1, shPeg.getLastColumn());
    const hdr = shPeg.getRange(1, 1, 1, lastCol).getValues()[0].map(function (x) { return String(x).trim(); });
    const kolBaru = [];
    if (hdr.indexOf('tanggal_cut_off_pak') < 0) kolBaru.push('tanggal_cut_off_pak');
    if (hdr.indexOf('status_ukom') < 0) kolBaru.push('status_ukom');
    if (kolBaru.length) {
      const startCol = lastCol + 1;
      if (shPeg.getMaxColumns() < lastCol + kolBaru.length) {
        shPeg.insertColumnsAfter(shPeg.getMaxColumns(), (lastCol + kolBaru.length) - shPeg.getMaxColumns());
      }
      shPeg.getRange(1, startCol, 1, kolBaru.length).setValues([kolBaru]).setFontWeight('bold').setBackground('#e8eef7');
      const idxUkom = hdr.concat(kolBaru).indexOf('status_ukom') + 1;
      const ruleUkom = SpreadsheetApp.newDataValidation()
        .requireValueInList(['Sudah Lulus', 'Belum Lulus', 'Tidak Wajib'], true)
        .setAllowInvalid(true)
        .build();
      shPeg.getRange(2, idxUkom, Math.max(500, shPeg.getMaxRows() - 1), 1).setDataValidation(ruleUkom);
      logPerubahan.push('Data_Pegawai +' + kolBaru.join(', '));
    }
  }

  const shKonf = ss.getSheetByName('Konfigurasi_Umum');
  if (shKonf) {
    const vals = shKonf.getDataRange().getValues();
    const kunciAda = {};
    for (let i = 1; i < vals.length; i++) kunciAda[String(vals[i][0]).trim()] = true;
    const tambahKonf = [];
    if (!kunciAda.url_ekinerja_bkn) tambahKonf.push(['url_ekinerja_bkn', 'https://kinerja.bkn.go.id', 'Tautan portal E-Kinerja BKN']);
    if (!kunciAda.url_penilaian_internal) tambahKonf.push(['url_penilaian_internal', '', 'Tautan form/kertas kerja penilaian internal unit']);
    if (!kunciAda.admin_sdm_emails) tambahKonf.push(['admin_sdm_emails', '', 'Daftar email Admin SDMO/PPABP dipisah koma (selain email_pic_sdm)']);
    if (tambahKonf.length) {
      shKonf.getRange(shKonf.getLastRow() + 1, 1, tambahKonf.length, 3).setValues(tambahKonf);
      logPerubahan.push('Konfigurasi_Umum +' + tambahKonf.length + ' parameter');
    }
  }

  Object.keys(SKEMA_PORTAL).forEach(function (namaTab) {
    let sh = ss.getSheetByName(namaTab);
    if (!sh) {
      sh = ss.insertSheet(namaTab);
      const cols = SKEMA_PORTAL[namaTab];
      sh.getRange(1, 1, 1, cols.length).setValues([cols]).setFontWeight('bold').setBackground('#e8eef7');
      sh.setFrozenRows(1);
      if (namaTab === 'KB_Prosedur_SDM') {
        sh.getRange(2, 1, SEED_KB_SOP_2026.length, cols.length).setValues(SEED_KB_SOP_2026);
        logPerubahan.push('KB_Prosedur_SDM dibuat + 16 SOP baku 2026');
      } else {
        logPerubahan.push(namaTab + ' dibuat');
      }
    }
  });

  if (logPerubahan.length && typeof auditLog_ === 'function') {
    auditLog_('MIGRASI_PORTAL_FASE3', 'Skema', logPerubahan.join(' | '));
  }
  return logPerubahan;
}

// Kontrol akses berbasis peran email (UU No. 27 Tahun 2022 tentang UU PDP)
function cekPeranPengguna_() {
  let email = '';
  try { email = String(Session.getActiveUser().getEmail() || '').trim().toLowerCase(); } catch (e) { email = ''; }
  let ownerEmail = '';
  try {
    const owner = getDb_().getOwner();
    if (owner) ownerEmail = String(owner.getEmail() || '').trim().toLowerCase();
  } catch (e) { ownerEmail = ''; }

  const k = typeof bacaKonfig_ === 'function' ? bacaKonfig_() : {};
  const daftarAdmin = [];
  if (ownerEmail) daftarAdmin.push(ownerEmail);
  if (k.email_pic_sdm) daftarAdmin.push(String(k.email_pic_sdm).trim().toLowerCase());
  if (k.admin_sdm_emails) {
    String(k.admin_sdm_emails).split(',').forEach(function (m) {
      const clean = m.trim().toLowerCase();
      if (clean) daftarAdmin.push(clean);
    });
  }

  const isAdmin = !!email && daftarAdmin.indexOf(email) >= 0;
  return { email: email, is_admin: isAdmin, role: isAdmin ? 'ADMIN_SDMO' : 'TU_SATKER' };
}

function wajibAdminSdmo_() {
  const peran = cekPeranPengguna_();
  if (!peran.is_admin) {
    throw new Error('Akses ditolak (UU PDP): fitur Import dan Edit hanya tersedia untuk Admin SDMO.');
  }
  return peran;
}

function bacaTabelOpsional_(nama) {
  const sh = getDb_().getSheetByName(nama);
  if (!sh || sh.getLastRow() < 2) return [];
  return bacaTabel_(nama).rows;
}

function konteksPortal_() {
  const k = bacaKonfig_();
  const peran = cekPeranPengguna_();
  return {
    role: peran.role,
    is_admin: peran.is_admin,
    email: peran.email,
    url_ekinerja_bkn: String(k.url_ekinerja_bkn || 'https://kinerja.bkn.go.id').trim(),
    url_penilaian_internal: String(k.url_penilaian_internal || '').trim(),
    env: getEnv_(),
    versi: VERSI_APP,
    id_db: infoLingkungan_().id_db
  };
}

// Koefisien AK tahunan SKP Baik 100% (PermenPANRB 1/2023 & PerBKN 3/2023)
const KOEF_AK_TAHUNAN = {
  'terampil': 5,
  'mahir': 12.5,
  'penyelia': 25,
  'ahli pertama': 12.5,
  'ahli muda': 25,
  'ahli madya': 37.5,
  'ahli utama': 50
};

function parseTglAman_(v) {
  if (!v) return null;
  if (v instanceof Date && !isNaN(v.getTime())) return v;
  const s = String(v).trim();
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s);
  if (iso) return new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]));
  const idn = /^(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})/.exec(s);
  if (idn) return new Date(Number(idn[3]), Number(idn[2]) - 1, Number(idn[1]));
  const d = new Date(s);
  return isNaN(d.getTime()) ? null : d;
}

function formatTglIso_(v) {
  const d = parseTglAman_(v);
  return d ? Utilities.formatDate(d, TZ, 'yyyy-MM-dd') : '';
}

function parseDesimalAman_(v) {
  if (v === null || v === undefined || v === '') return 0;
  if (typeof v === 'number') return isNaN(v) ? 0 : Math.round(v * 1000) / 1000;
  let s = String(v).trim().replace(/\s+/g, '');
  if (s.indexOf(',') >= 0 && s.indexOf('.') >= 0) {
    s = s.lastIndexOf(',') > s.lastIndexOf('.') ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  } else if (s.indexOf(',') >= 0) {
    s = s.replace(',', '.');
  }
  const n = parseFloat(s);
  return isNaN(n) ? 0 : Math.round(n * 1000) / 1000;
}

function ekstrakJenjangJf_(teks) {
  const s = String(teks || '').toLowerCase();
  if (s.indexOf('ahli utama') >= 0) return 'Ahli Utama';
  if (s.indexOf('ahli madya') >= 0) return 'Ahli Madya';
  if (s.indexOf('ahli muda') >= 0) return 'Ahli Muda';
  if (s.indexOf('ahli pertama') >= 0) return 'Ahli Pertama';
  if (s.indexOf('penyelia') >= 0) return 'Penyelia';
  if (s.indexOf('mahir') >= 0) return 'Mahir';
  if (s.indexOf('terampil') >= 0) return 'Terampil';
  return '';
}

function hitungSelisihBulan_(tglAwal, tglAcuan) {
  if (!tglAwal) return 0;
  const bln = (tglAcuan.getFullYear() - tglAwal.getFullYear()) * 12 + (tglAcuan.getMonth() - tglAwal.getMonth());
  return Math.max(0, bln);
}

function targetAkJf_(jenjangNorm, pangkatGol) {
  const gol = String(pangkatGol || '').toUpperCase().replace(/\s+/g, '');
  if (jenjangNorm === 'terampil') {
    if (gol.indexOf('II/B') >= 0) return { targetKp: 20, targetJenjang: 60, ketTarget: 'KP ke II/c (20) / Mahir (60)' };
    if (gol.indexOf('II/C') >= 0) return { targetKp: 40, targetJenjang: 60, ketTarget: 'KP ke II/d (40) / Mahir (60)' };
    return { targetKp: 60, targetJenjang: 60, ketTarget: 'Naik Jenjang Mahir (60)' };
  }
  if (jenjangNorm === 'mahir') {
    if (gol.indexOf('III/A') >= 0) return { targetKp: 50, targetJenjang: 100, ketTarget: 'KP ke III/b (50) / Penyelia (100)' };
    return { targetKp: 100, targetJenjang: 100, ketTarget: 'Naik Jenjang Penyelia (100)' };
  }
  if (jenjangNorm === 'penyelia') {
    if (gol.indexOf('III/C') >= 0) return { targetKp: 100, targetJenjang: null, ketTarget: 'KP ke III/d (100)' };
    return { targetKp: null, targetJenjang: null, ketTarget: 'Jenjang Puncak (III/d)' };
  }
  if (jenjangNorm === 'ahli pertama') {
    if (gol.indexOf('III/A') >= 0) return { targetKp: 50, targetJenjang: 100, ketTarget: 'KP ke III/b (50) / Muda (100)' };
    return { targetKp: 100, targetJenjang: 100, ketTarget: 'Naik Jenjang Ahli Muda (100)' };
  }
  if (jenjangNorm === 'ahli muda') {
    if (gol.indexOf('III/C') >= 0) return { targetKp: 100, targetJenjang: 200, ketTarget: 'KP ke III/d (100) / Madya (200)' };
    return { targetKp: 200, targetJenjang: 200, ketTarget: 'Naik Jenjang Ahli Madya (200)' };
  }
  if (jenjangNorm === 'ahli madya') {
    if (gol.indexOf('IV/A') >= 0) return { targetKp: 150, targetJenjang: 450, ketTarget: 'KP ke IV/b (150) / Utama (450)' };
    if (gol.indexOf('IV/B') >= 0) return { targetKp: 300, targetJenjang: 450, ketTarget: 'KP ke IV/c (300) / Utama (450)' };
    return { targetKp: 450, targetJenjang: 450, ketTarget: 'Naik Jenjang Ahli Utama (450)' };
  }
  if (jenjangNorm === 'ahli utama') {
    if (gol.indexOf('IV/D') >= 0) return { targetKp: 200, targetJenjang: null, ketTarget: 'KP ke IV/e (200)' };
    return { targetKp: null, targetJenjang: null, ketTarget: 'Jenjang Puncak (IV/e)' };
  }
  return { targetKp: 100, targetJenjang: 100, ketTarget: 'Target AK 100' };
}

function jenjangBerikutnya_(jenjangNorm) {
  const peta = {
    'terampil': 'Mahir',
    'mahir': 'Penyelia',
    'ahli pertama': 'Ahli Muda',
    'ahli muda': 'Ahli Madya',
    'ahli madya': 'Ahli Utama'
  };
  return peta[jenjangNorm] || '';
}

function hitungPrediksiAkPegawai_(peg, petaJabatanRows, tglSekarang) {
  const rawJenjang = String(peg.jenjang_jf || '').trim();
  const jNorm = rawJenjang.toLowerCase();
  const akTahunan = KOEF_AK_TAHUNAN[jNorm] || 0;
  const koefBulan = Math.round((akTahunan / 12) * 10000) / 10000;

  const tglCutOff = parseTglAman_(peg.tanggal_cut_off_pak) || parseTglAman_(peg.tmt_pangkat_terakhir);
  const selisihBln = hitungSelisihBulan_(tglCutOff, tglSekarang);
  const akTerakhir = parseDesimalAman_(peg.angka_kredit_terakhir);
  const tambahanAk = Math.round(selisihBln * (akTahunan / 12) * 100) / 100;
  const proyeksiAk = Math.round((akTerakhir + tambahanAk) * 100) / 100;

  const infoTarget = targetAkJf_(jNorm, peg.pangkat_gol);
  const targetAktif = infoTarget.targetKp || infoTarget.targetJenjang || 0;
  const kurangAk = targetAktif > 0 ? Math.max(0, Math.round((targetAktif - proyeksiAk) * 100) / 100) : 0;
  const estBlnTerpenuhi = (kurangAk > 0 && koefBulan > 0) ? Math.ceil(kurangAk / (akTahunan / 12)) : 0;

  const statusUkom = String(peg.status_ukom || '').trim() || 'Belum Diisi';
  const nextJenjang = jenjangBerikutnya_(jNorm);
  const adaFormasiNext = !nextJenjang ? false : (petaJabatanRows || []).some(function (f) {
    const namaJab = String(f.nama_jabatan || '').toLowerCase();
    const jnjForm = String(f.jenjang_atau_kelas || '').toLowerCase();
    const formasi = Number(f.formasi_sk_menteri) || 0;
    return formasi > 0 && (jnjForm.indexOf(nextJenjang.toLowerCase()) >= 0 || namaJab.indexOf(nextJenjang.toLowerCase()) >= 0);
  });

  let statusKelayakan = 'DALAM PROGRES';
  let badgeKelas = 'neu';
  let catatan = '';

  if (!akTahunan) {
    statusKelayakan = 'JENJANG BELUM VALID';
    badgeKelas = 'wr';
    catatan = 'Periksa penulisan jenjang_jf (Terampil/Mahir/Penyelia/Ahli Pertama/Muda/Madya/Utama).';
  } else if (infoTarget.targetJenjang && proyeksiAk >= infoTarget.targetJenjang) {
    if (statusUkom === 'Sudah Lulus' && (adaFormasiNext || !(petaJabatanRows || []).length)) {
      statusKelayakan = 'SIAP NAIK JENJANG';
      badgeKelas = 'ok';
      catatan = adaFormasiNext ? ('Formasi ' + nextJenjang + ' tersedia di Peta Jabatan.') : 'Isi Master_Peta_Jabatan untuk cek formasi.';
    } else if (statusUkom !== 'Sudah Lulus') {
      statusKelayakan = 'PERLU UKOM';
      badgeKelas = 'wr';
      catatan = 'AK naik jenjang cukup (' + proyeksiAk + ' >= ' + infoTarget.targetJenjang + '), wajib lulus Ukom.';
    } else {
      statusKelayakan = 'MENUNGGU FORMASI';
      badgeKelas = 'wr';
      catatan = 'AK & Ukom cukup, formasi ' + nextJenjang + ' belum tersedia.';
    }
  } else if (infoTarget.targetKp && proyeksiAk >= infoTarget.targetKp) {
    statusKelayakan = 'SIAP USUL KP JF';
    badgeKelas = 'ok';
    catatan = 'Memenuhi ambang KP setingkat (12 periode PerBKN 4/2025).';
  } else if (targetAktif > 0 && estBlnTerpenuhi <= 3) {
    statusKelayakan = 'MENDEKATI SYARAT (<= 3 BLN)';
    badgeKelas = 'wr';
    catatan = 'Estimasi terpenuhi dalam ' + estBlnTerpenuhi + ' bulan lagi.';
  }

  // Proyeksi akhir tahun untuk tahun berjalan + 5 tahun ke depan (6 tahun)
  const thnMulai = tglSekarang.getFullYear();
  const acuanProyeksi = tglCutOff || new Date(thnMulai - 1, 11, 31);
  const proyeksiTahunan = [];
  let tahunSiapPertama = '';

  for (let i = 0; i <= 5; i++) {
    const y = thnMulai + i;
    const desY = new Date(y, 11, 1);
    const blnY = hitungSelisihBulan_(acuanProyeksi, desY);
    const akY = akTahunan > 0 ? Math.round((akTerakhir + (blnY / 12) * akTahunan) * 100) / 100 : akTerakhir;
    let stY = '';
    let clsY = '';
    if (akTahunan > 0) {
      if (infoTarget.targetJenjang && akY >= infoTarget.targetJenjang) {
        stY = statusUkom === 'Sudah Lulus' ? 'JENJANG' : 'UKOM';
        clsY = statusUkom === 'Sudah Lulus' ? 'ok' : 'wr';
      } else if (infoTarget.targetKp && akY >= infoTarget.targetKp) {
        stY = 'KP';
        clsY = 'ok';
      }
    }
    if (stY && !tahunSiapPertama) tahunSiapPertama = String(y);
    proyeksiTahunan.push({ tahun: y, ak: akY, status: stY, kelas: clsY });
  }

  return {
    jenjang_jf: rawJenjang,
    koef_bulanan: koefBulan,
    koef_tahunan: akTahunan,
    ak_tahunan: akTahunan,
    cut_off_str: tglCutOff ? Utilities.formatDate(tglCutOff, TZ, 'yyyy-MM-dd') : '',
    tmt_pangkat_str: formatTglIso_(peg.tmt_pangkat_terakhir),
    tmt_jenjang_str: formatTglIso_(peg.tmt_jenjang_jf),
    selisih_bulan: selisihBln,
    ak_terakhir: akTerakhir,
    estimasi_tambahan: tambahanAk,
    proyeksi_ak: proyeksiAk,
    target_ak: targetAktif,
    ket_target: infoTarget.ketTarget,
    kurang_ak: kurangAk,
    estimasi_bulan_terpenuhi: estBlnTerpenuhi,
    status_ukom: statusUkom,
    status_kelayakan: statusKelayakan,
    badge_kelas: badgeKelas,
    catatan: catatan,
    proyeksi_tahunan: proyeksiTahunan,
    tahun_siap_pertama: tahunSiapPertama
  };
}

function monitoringAkJf_() {
  const pegRows = bacaTabel_('Data_Pegawai').rows;
  const petaRows = bacaTabelOpsional_('Master_Peta_Jabatan');
  const peran = cekPeranPengguna_();
  const satkerMap = {};
  bacaTabel_('Daftar_Satuan_Kerja').rows.forEach(function (s) {
    satkerMap[String(s.kode_satker)] = s.nama_satker || s.kode_satker;
  });

  const sekarang = new Date();
  const thnMulai = sekarang.getFullYear();
  const tahunList = [thnMulai, thnMulai + 1, thnMulai + 2, thnMulai + 3, thnMulai + 4, thnMulai + 5];
  const daftar = [];
  const ringkas = { total_jf: 0, siap_naik_jenjang: 0, siap_kp: 0, mendekati_atau_ukom: 0, dalam_progres: 0 };

  pegRows.forEach(function (p) {
    if (!boolSheet_(p.aktif)) return;
    if (!String(p.jenjang_jf || '').trim()) return;
    const sim = hitungPrediksiAkPegawai_(p, petaRows, sekarang);
    ringkas.total_jf++;
    if (sim.status_kelayakan === 'SIAP NAIK JENJANG') ringkas.siap_naik_jenjang++;
    else if (sim.status_kelayakan === 'SIAP USUL KP JF') ringkas.siap_kp++;
    else if (sim.badge_kelas === 'wr') ringkas.mendekati_atau_ukom++;
    else ringkas.dalam_progres++;

    daftar.push(Object.assign({
      nip: String(p.nip_atau_id),
      nama: p.nama,
      status_pegawai: p.status_pegawai,
      kode_satker: String(p.kode_satker || ''),
      nama_satker: satkerMap[String(p.kode_satker)] || String(p.kode_satker || '-'),
      jabatan: p.jabatan || '-',
      pangkat_gol: p.pangkat_gol || '-'
    }, sim));
  });

  return {
    is_admin: peran.is_admin,
    ringkas: ringkas,
    rows: daftar,
    tahun_list: tahunList,
    bulan_acuan: Utilities.formatDate(sekarang, TZ, 'MMMM yyyy')
  };
}

// ---------- Import, Migrasi URL & CRUD AK JF ----------
function indeksPegawaiByNip_() {
  const map = {};
  bacaTabel_('Data_Pegawai').rows.forEach(function (p) {
    const clean = String(p.nip_atau_id || '').replace(/\D/g, '');
    if (clean) map[clean] = p;
  });
  return map;
}

function bangunPreviewAkItems_(kandidat, pegMap, sumberLabel, tabDitemukan) {
  const cocok = [];
  const tidakDitemukan = [];
  kandidat.forEach(function (item) {
    const cleanNip = String(item.nip || '').replace(/\D/g, '');
    if (!cleanNip) return;
    const eks = pegMap[cleanNip];
    if (!eks) {
      tidakDitemukan.push({ nip: cleanNip, nama: item.nama || '-', jenjang_jf: item.jenjang_jf || '-', ak_baru: item.angka_kredit_terakhir });
      return;
    }
    cocok.push({
      nip: String(eks.nip_atau_id).trim(),
      nama: eks.nama,
      jenjang_lama: eks.jenjang_jf || '-',
      jenjang_jf: item.jenjang_jf || eks.jenjang_jf || '',
      ak_lama: parseDesimalAman_(eks.angka_kredit_terakhir),
      angka_kredit_terakhir: item.angka_kredit_terakhir,
      tmt_pangkat_terakhir: item.tmt_pangkat_terakhir || formatTglIso_(eks.tmt_pangkat_terakhir),
      tmt_jenjang_jf: item.tmt_jenjang_jf || formatTglIso_(eks.tmt_jenjang_jf),
      tanggal_cut_off_pak: item.tanggal_cut_off_pak || formatTglIso_(eks.tanggal_cut_off_pak),
      status_ukom: item.status_ukom || eks.status_ukom || ''
    });
  });

  return {
    sumber: sumberLabel,
    tab_ditemukan: tabDitemukan || [],
    total_terbaca: kandidat.length,
    cocok: cocok,
    tidak_ditemukan: tidakDitemukan
  };
}

function pratinjauMigrasiAkUrl_(url) {
  wajibAdminSdmo_();
  const cleanUrl = String(url || '').trim();
  if (!cleanUrl) throw new Error('Tempel URL Google Sheets sumber terlebih dahulu.');
  let ss;
  try {
    ss = SpreadsheetApp.openByUrl(cleanUrl);
  } catch (e) {
    throw new Error('Gagal membuka Google Sheets. Pastikan URL valid dan akun deployer memiliki akses lihat (Viewer).');
  }

  const targetTabs = ['setditjen wasdig', 'dit. strajak', 'dit. pste', 'dit. penyidikan', 'dit. pengendalian'];
  const sheets = ss.getSheets().filter(function (sh) {
    return targetTabs.indexOf(sh.getName().trim().toLowerCase()) >= 0;
  });
  if (!sheets.length) {
    throw new Error('Tab unit Eselon II (Setditjen wasdig, Dit. Strajak, Dit. PSTE, Dit. Penyidikan, Dit. Pengendalian) tidak ditemukan.');
  }

  const kandidat = [];
  const tabDitemukan = [];
  sheets.forEach(function (sh) {
    const vals = sh.getDataRange().getValues();
    if (vals.length < 2) return;
    let rHdr = -1;
    for (let r = 0; r < Math.min(10, vals.length); r++) {
      const low = vals[r].map(function (c) { return String(c || '').trim().toLowerCase(); });
      if (low.some(function (x) { return x.indexOf('nip') >= 0; }) && low.some(function (x) { return x.indexOf('jabatan') >= 0 || x.indexOf('nama') >= 0; })) {
        rHdr = r;
        break;
      }
    }
    if (rHdr < 0) return;
    tabDitemukan.push(sh.getName());

    const hdrRow = vals[rHdr].map(function (c) { return String(c || '').trim().toLowerCase(); });
    let idxNip = -1, idxNama = -1, idxJab = -1, idxTmtPkt = -1, idxTmtJnj = -1, idxAk = -1, idxCut = -1, idxUkom = -1;
    hdrRow.forEach(function (h, c) {
      if (idxNip < 0 && h.indexOf('nip') >= 0) idxNip = c;
      else if (idxNama < 0 && h.indexOf('nama') >= 0) idxNama = c;
      else if (idxJab < 0 && h.indexOf('jabatan') >= 0) idxJab = c;
      else if (h === 'tmt' || h.indexOf('tmt pangkat') >= 0 || h.indexOf('tmt jenjang') >= 0) {
        if (idxTmtPkt < 0 && (idxJab < 0 || c < idxJab || h.indexOf('pangkat') >= 0)) idxTmtPkt = c;
        else if (idxTmtJnj < 0) idxTmtJnj = c;
      } else if (idxAk < 0 && h.indexOf('angka kredit terakhir') >= 0 && h.indexOf('konversi') < 0) idxAk = c;
      else if (idxCut < 0 && (h.indexOf('cut off') >= 0 || h.indexOf('cut-off') >= 0)) idxCut = c;
      else if (idxUkom < 0 && h.indexOf('ukom') >= 0) idxUkom = c;
    });

    if (idxNip < 0 || idxJab < 0 || idxAk < 0) return;
    for (let r = rHdr + 1; r < vals.length; r++) {
      const row = vals[r];
      const jenjang = ekstrakJenjangJf_(row[idxJab]);
      const nipRaw = String(row[idxNip] || '').replace(/\D/g, '');
      if (!jenjang || !nipRaw) continue;
      kandidat.push({
        nip: nipRaw,
        nama: idxNama >= 0 ? String(row[idxNama] || '').trim() : '',
        jenjang_jf: jenjang,
        tmt_pangkat_terakhir: idxTmtPkt >= 0 ? formatTglIso_(row[idxTmtPkt]) : '',
        tmt_jenjang_jf: idxTmtJnj >= 0 ? formatTglIso_(row[idxTmtJnj]) : '',
        angka_kredit_terakhir: parseDesimalAman_(row[idxAk]),
        tanggal_cut_off_pak: idxCut >= 0 ? formatTglIso_(row[idxCut]) : '',
        status_ukom: idxUkom >= 0 ? String(row[idxUkom] || '').trim() : ''
      });
    }
  });

  return bangunPreviewAkItems_(kandidat, indeksPegawaiByNip_(), ss.getName(), tabDitemukan);
}

function bacaBarisUpload_(namaFile, b64) {
  const parsed = bacaBerkas_(namaFile, b64);
  const grid = Array.isArray(parsed) ? parsed : (parsed && parsed.rows ? parsed.rows : []);
  if (!grid || grid.length < 2) throw new Error('File tidak berisi header dan baris data.');
  return grid;
}

function pratinjauImportAkFile_(namaFile, b64) {
  wajibAdminSdmo_();
  const grid = bacaBarisUpload_(namaFile, b64);
  const hdr = grid[0].map(function (c) { return String(c || '').trim().toLowerCase(); });
  const col = function (kunciList) {
    for (let i = 0; i < kunciList.length; i++) {
      const idx = hdr.indexOf(kunciList[i]);
      if (idx >= 0) return idx;
    }
    return -1;
  };
  const iNip = col(['nip_atau_id', 'nip']);
  const iJnj = col(['jenjang_jf', 'jenjang']);
  const iAk = col(['angka_kredit_terakhir', 'ak_terakhir', 'angka_kredit']);
  if (iNip < 0 || iAk < 0) throw new Error('Kolom wajib nip_atau_id dan angka_kredit_terakhir tidak ditemukan.');

  const iPkt = col(['tmt_pangkat_terakhir', 'tmt_pangkat']);
  const iTmtJ = col(['tmt_jenjang_jf', 'tmt_jenjang']);
  const iCut = col(['tanggal_cut_off_pak', 'cut_off_pak']);
  const iUkom = col(['status_ukom', 'ukom']);

  const kandidat = [];
  for (let r = 1; r < grid.length; r++) {
    const row = grid[r];
    const nipRaw = String(row[iNip] || '').replace(/\D/g, '');
    if (!nipRaw) continue;
    kandidat.push({
      nip: nipRaw,
      jenjang_jf: iJnj >= 0 ? (ekstrakJenjangJf_(row[iJnj]) || String(row[iJnj] || '').trim()) : '',
      tmt_pangkat_terakhir: iPkt >= 0 ? formatTglIso_(row[iPkt]) : '',
      tmt_jenjang_jf: iTmtJ >= 0 ? formatTglIso_(row[iTmtJ]) : '',
      angka_kredit_terakhir: parseDesimalAman_(row[iAk]),
      tanggal_cut_off_pak: iCut >= 0 ? formatTglIso_(row[iCut]) : '',
      status_ukom: iUkom >= 0 ? String(row[iUkom] || '').trim() : ''
    });
  }
  return bangunPreviewAkItems_(kandidat, indeksPegawaiByNip_(), namaFile, []);
}

function simpanMigrasiAkJf_(items) {
  wajibAdminSdmo_();
  if (!Array.isArray(items) || !items.length) throw new Error('Tidak ada baris valid untuk disimpan.');

  const sh = getDb_().getSheetByName('Data_Pegawai');
  const vals = sh.getDataRange().getValues();
  const hdr = vals[0].map(function (c) { return String(c || '').trim(); });
  const idx = {
    nip: hdr.indexOf('nip_atau_id'),
    jenjang: hdr.indexOf('jenjang_jf'),
    pkt: hdr.indexOf('tmt_pangkat_terakhir'),
    tmtJnj: hdr.indexOf('tmt_jenjang_jf'),
    ak: hdr.indexOf('angka_kredit_terakhir'),
    cutOff: hdr.indexOf('tanggal_cut_off_pak'),
    ukom: hdr.indexOf('status_ukom')
  };
  if (idx.nip < 0 || idx.ak < 0) throw new Error('Struktur header Data_Pegawai belum lengkap. Jalankan Setup awal sistem.');

  const mapInput = {};
  items.forEach(function (it) {
    const clean = String(it.nip || '').replace(/\D/g, '');
    if (clean) mapInput[clean] = it;
  });

  let diperbarui = 0;
  for (let r = 1; r < vals.length; r++) {
    const clean = String(vals[r][idx.nip] || '').replace(/\D/g, '');
    const src = mapInput[clean];
    if (!src) continue;
    if (idx.jenjang >= 0 && src.jenjang_jf) vals[r][idx.jenjang] = src.jenjang_jf;
    if (idx.pkt >= 0 && src.tmt_pangkat_terakhir) vals[r][idx.pkt] = src.tmt_pangkat_terakhir;
    if (idx.tmtJnj >= 0 && src.tmt_jenjang_jf) vals[r][idx.tmtJnj] = src.tmt_jenjang_jf;
    if (idx.ak >= 0 && src.angka_kredit_terakhir !== '' && src.angka_kredit_terakhir !== undefined) {
      vals[r][idx.ak] = parseDesimalAman_(src.angka_kredit_terakhir);
    }
    if (idx.cutOff >= 0 && src.tanggal_cut_off_pak) vals[r][idx.cutOff] = src.tanggal_cut_off_pak;
    if (idx.ukom >= 0 && src.status_ukom) vals[r][idx.ukom] = src.status_ukom;
    diperbarui++;
  }

  sh.getRange(1, 1, vals.length, vals[0].length).setValues(vals);
  if (typeof auditLog_ === 'function') {
    auditLog_('IMPORT_AK_JF', 'Data_Pegawai', 'diperbarui=' + diperbarui + ' pegawai JF');
  }
  return { pesan: 'Berhasil memperbarui data AK & karier untuk ' + diperbarui + ' pegawai JF.' };
}

function simpanSatuanAkJf_(payload) {
  wajibAdminSdmo_();
  if (!payload || !payload.nip) throw new Error('NIP pegawai wajib diisi.');
  return simpanMigrasiAkJf_([payload]);
}

// ---------- Modal Detail Profil Pegawai ----------
function detailProfilPegawai_(nip) {
  const targetId = String(nip || '').trim();
  if (!targetId) throw new Error('NIP/ID pegawai tidak valid.');

  const peran = cekPeranPengguna_();
  const peg = bacaTabel_('Data_Pegawai').rows.filter(function (r) {
    return String(r.nip_atau_id).trim() === targetId;
  })[0];
  if (!peg) throw new Error('Data pegawai tidak ditemukan.');

  const k = bacaKonfig_();
  const satkerMap = {};
  bacaTabel_('Daftar_Satuan_Kerja').rows.forEach(function (s) {
    satkerMap[String(s.kode_satker)] = s.nama_satker || s.kode_satker;
  });

  const sekarang = new Date();
  const statusPeg = peg.status_pegawai === 'NON_ASN' ? 'PJLP' : String(peg.status_pegawai || '');

  const tmtUnit = parseTglAman_(peg.tmt_masuk_unit);
  const blnUnit = hitungSelisihBulan_(tmtUnit, sekarang);
  const lamaUnit = tmtUnit ? (Math.floor(blnUnit / 12) + ' thn ' + (blnUnit % 12) + ' bln') : '-';

  const identitas = {
    nip: targetId,
    nama: peg.nama,
    status_pegawai: statusPeg,
    aktif: boolSheet_(peg.aktif),
    satker: satkerMap[String(peg.kode_satker)] || String(peg.kode_satker || '-'),
    unit_kerja: peg.unit_kerja || '-',
    jabatan: peg.jabatan || '-',
    jenjang_jf: peg.jenjang_jf || 'Non-JF',
    pangkat_gol: peg.pangkat_gol || '-',
    kelas_jabatan: peg.kelas_jabatan || '-',
    lama_bertugas_unit: lamaUnit
  };

  const tmtPangkat = parseTglAman_(peg.tmt_pangkat_terakhir);
  const blnPangkat = hitungSelisihBulan_(tmtPangkat, sekarang);
  const tmtKgb = parseTglAman_(peg.tmt_kgb_terakhir);
  let proyeksiKgb = '-';
  let statusKgb = 'BELUM DIISI';
  if (tmtKgb) {
    const nextKgb = new Date(tmtKgb.getFullYear() + 2, tmtKgb.getMonth(), tmtKgb.getDate());
    proyeksiKgb = Utilities.formatDate(nextKgb, TZ, 'yyyy-MM-dd');
    const sisaHariKgb = Math.round((nextKgb.getTime() - sekarang.getTime()) / 86400000);
    statusKgb = sisaHariKgb <= 0 ? 'JATUH TEMPO / TERLAMBAT' : (sisaHariKgb <= 60 ? 'MENDEKATI (H-' + sisaHariKgb + ')' : 'AMAN');
  }

  let sisaMasaKerja = '-';
  if (statusPeg === 'PNS') {
    const tglLahir = parseTglAman_(peg.tanggal_lahir);
    const bup = Number(peg.bup_usia) || Number(k.bup_usia_default) || 58;
    if (tglLahir) {
      const tglBup = new Date(tglLahir.getFullYear() + bup, tglLahir.getMonth() + 1, 1);
      const blnBup = hitungSelisihBulan_(sekarang, tglBup);
      sisaMasaKerja = 'BUP ' + bup + ' thn (' + Utilities.formatDate(tglBup, TZ, 'yyyy-MM-dd') + ', sisa ' + Math.floor(blnBup / 12) + ' thn ' + (blnBup % 12) + ' bln)';
    }
  } else {
    const tglAkhir = parseTglAman_(peg.akhir_kontrak_pppk_pjlp);
    if (tglAkhir) {
      const sisaHr = Math.round((tglAkhir.getTime() - sekarang.getTime()) / 86400000);
      sisaMasaKerja = 'Akhir Kontrak: ' + Utilities.formatDate(tglAkhir, TZ, 'yyyy-MM-dd') + (sisaHr >= 0 ? ' (sisa ' + sisaHr + ' hari)' : ' (lewat)');
    }
  }

  const petaRows = bacaTabelOpsional_('Master_Peta_Jabatan');
  const prediksiAk = String(peg.jenjang_jf || '').trim() ? hitungPrediksiAkPegawai_(peg, petaRows, sekarang) : null;

  const karier = {
    tmt_pangkat: tmtPangkat ? Utilities.formatDate(tmtPangkat, TZ, 'yyyy-MM-dd') : '-',
    masa_pangkat_bulan: blnPangkat,
    tmt_kgb: tmtKgb ? Utilities.formatDate(tmtKgb, TZ, 'yyyy-MM-dd') : '-',
    proyeksi_kgb: proyeksiKgb,
    status_kgb: statusKgb,
    sisa_masa_kerja: sisaMasaKerja,
    prediksi_ak: prediksiAk
  };

  const thnBerjalan = sekarang.getFullYear();
  const targetJp = statusPeg === 'PPPK' ? (Number(k.target_jp_pppk) || 24) : (statusPeg === 'PNS' ? (Number(k.target_jp_pns) || 20) : 0);
  const rekapJpRows = bacaTabelOpsional_('Rekap_JP_Tahunan').filter(function (r) {
    return String(r.nip_atau_id || r.id_pegawai || '').trim() === targetId && Number(r.tahun) === thnBerjalan;
  });
  const diklatRows = bacaTabelOpsional_('Riwayat_Bangkom_JP').filter(function (r) {
    return String(r.nip_atau_id || r.id_pegawai || '').trim() === targetId;
  });

  let realisasiJp = 0;
  if (rekapJpRows.length) {
    realisasiJp = Number(rekapJpRows[0].total_jp || rekapJpRows[0].jp_terverifikasi || 0);
  } else {
    diklatRows.forEach(function (d) {
      if (Number(d.tahun) === thnBerjalan) realisasiJp += Number(d.jumlah_jp || d.jp || 0);
    });
  }

  const bangkom = {
    tahun: thnBerjalan,
    target_jp: targetJp,
    realisasi_jp: realisasiJp,
    status_jp: targetJp === 0 ? 'NON-ASN' : (realisasiJp >= targetJp ? 'TERPENUHI' : (realisasiJp === 0 ? '0 JP' : 'PERLU AKSELERASI')),
    riwayat_terakhir: diklatRows.slice(-3).reverse().map(function (d) {
      return {
        judul: d.nama_kegiatan || d.judul_diklat || d.judul || '-',
        jp: Number(d.jumlah_jp || d.jp || 0),
        tanggal: d.tanggal_selesai || d.tanggal || d.tahun || '-'
      };
    })
  };

  const timMap = {};
  bacaTabelOpsional_('Master_Tim_Kerja').forEach(function (t) {
    if (boolSheet_(t.aktif)) timMap[String(t.id_tim)] = t;
  });
  const penugasanTim = bacaTabelOpsional_('Anggota_Tim_Kerja').filter(function (a) {
    return String(a.nip_atau_id).trim() === targetId && !!timMap[String(a.id_tim)];
  }).map(function (a) {
    const tm = timMap[String(a.id_tim)];
    return {
      id_tim: tm.id_tim,
      nama_tim: tm.nama_tim_kerja,
      nomor_sk: tm.nomor_sk_tim || '-',
      peran: a.peran_dalam_tim || '-',
      uraian: a.uraian_pekerjaan_sk || '-',
      target_output: a.target_output_sk || '-',
      porsi_beban: Number(a.porsi_beban_persen) || 0
    };
  });

  // Ringkasan penghasilan hanya dikirim bagi Admin SDMO (UU No. 27 Tahun 2022)
  let penghasilan = null;
  if (peran.is_admin) {
    if (statusPeg === 'PJLP') {
      const pjlpLast = bacaTabel_('NonASN_Bulanan').rows.filter(function (r) {
        return r.status_data === 'AKTIF' && String(r.id_pegawai).trim() === targetId;
      }).pop();
      if (pjlpLast) {
        penghasilan = {
          periode: pjlpLast.bulan + '/' + pjlpLast.tahun,
          gaji_pokok: Number(pjlpLast.gaji_pokok) || 0,
          tukin_kotor: 0,
          netto_terakhir: Number(pjlpLast.bersih) || 0
        };
      }
    } else {
      const gajiLast = bacaTabel_('Gaji_Normalized').rows.filter(function (r) {
        return r.status_data === 'AKTIF' && String(r.id_pegawai).trim() === targetId;
      }).pop();
      const tukinLast = bacaTabel_('Tukin_Normalized').rows.filter(function (r) {
        return r.status_data === 'AKTIF' && String(r.id_pegawai).trim() === targetId;
      }).pop();
      if (gajiLast || tukinLast) {
        penghasilan = {
          periode: (gajiLast ? gajiLast.bulan + '/' + gajiLast.tahun : (tukinLast.bulan + '/' + tukinLast.tahun)),
          gaji_pokok: gajiLast ? (Number(gajiLast.gjpokok) || 0) : 0,
          tukin_kotor: tukinLast ? (Number(tukinLast.kotor) || 0) : 0,
          netto_terakhir: (gajiLast ? (Number(gajiLast.bersih) || 0) : 0) + (tukinLast ? (Number(tukinLast.bersih) || 0) : 0)
        };
      }
    }
  }

  return {
    is_admin: peran.is_admin,
    identitas: identitas,
    karier: karier,
    bangkom: bangkom,
    penugasan_tim: penugasanTim,
    penghasilan: penghasilan
  };
}

// ---------- Peta Jabatan, Komparasi ABK & Bezetting + Import & CRUD ----------
// Paket 7: pencocokan pemangku sama dengan Matriks JF (normTeksJabatan_ + kode satker unit), bezetting per jenjang,
// kolom Matriks (peran unit, SOTK, panduan TU) ikut dikirim. Nama pemangku hanya untuk admin atau TU satker unit itu sendiri.
const JENJANG_RESMI_PJ_ = ['pemula', 'terampil', 'mahir', 'penyelia', 'ahli pertama', 'ahli muda', 'ahli madya', 'ahli utama'];
function jenjangDariTeks_(s) {
  const t = String(s || '').toLowerCase();
  for (let i = JENJANG_RESMI_PJ_.length - 1; i >= 0; i--) {
    if (t.indexOf(JENJANG_RESMI_PJ_[i]) >= 0) return JENJANG_RESMI_PJ_[i];
  }
  return '';
}
function jenjangTunggal_(s) {
  const t = String(s || '').toLowerCase().replace(/\(.*\)/g, '');
  const ada = JENJANG_RESMI_PJ_.filter(function (j) { return t.indexOf(j) >= 0; });
  return ada.length === 1 ? ada[0] : '';
}
function judulJenjang_(j) { return String(j || '').replace(/\b\w/g, function (c) { return c.toUpperCase(); }); }

function kodeSatkerUnitPeta_(teksUnit, satkerRows) {
  const kode = {};
  const u = String(teksUnit || '').toLowerCase().trim();
  if (!u) return [];
  if (typeof PETA_UNIT_ESELON2 !== 'undefined') {
    Object.keys(PETA_UNIT_ESELON2).forEach(function (k) { if (cocokUnitEselon2_(teksUnit, k)) kode[k] = true; });
  }
  satkerRows.forEach(function (s) {
    const nm = String(s.nama_satker || '').toLowerCase().trim(), kd = String(s.kode_satker || '').trim();
    if (!kd) return;
    if (u === kd.toLowerCase() || (nm && (nm === u || nm.indexOf(u) >= 0 || u.indexOf(nm) >= 0))) { kode[kd] = true; return; }
    if (typeof PETA_UNIT_ESELON2 !== 'undefined') {
      Object.keys(PETA_UNIT_ESELON2).forEach(function (k) {
        const al = PETA_UNIT_ESELON2[k].alias;
        if (cocokUnitEselon2_(teksUnit, k) && al.some(function (a) { return nm.indexOf(a) >= 0; })) kode[kd] = true;
      });
    }
  });
  return Object.keys(kode);
}

function petaJabatanDirektorat_() {
  const petaRows = bacaTabelOpsional_('Master_Peta_Jabatan');
  const pegRows = bacaTabel_('Data_Pegawai').rows.filter(function (p) { return boolSheet_(p.aktif); });
  const akses = typeof resolusiAksesJf_ === 'function' ? resolusiAksesJf_() : { is_admin: cekPeranPengguna_().is_admin, kode_satker: '' };
  const satkerRows = bacaTabel_('Daftar_Satuan_Kerja').rows;
  const satkerMap = {};
  satkerRows.forEach(function (s) { satkerMap[String(s.kode_satker)] = s.nama_satker || s.kode_satker; });
  const bolehLihat = function (kodeList) { return akses.is_admin || (!!akses.kode_satker && kodeList.indexOf(String(akses.kode_satker)) >= 0); };

  const asnAktif = [];
  const pjlpAktif = [];
  pegRows.forEach(function (p) {
    const st = String(p.status_pegawai || '').toUpperCase();
    const o = {
      nip: String(p.nip_atau_id), nama: p.nama, status: st === 'NON_ASN' ? 'PJLP' : String(p.status_pegawai || ''),
      kode_satker: String(p.kode_satker || '').trim(), unit: String(p.unit_kerja || satkerMap[String(p.kode_satker)] || '').trim(),
      jabatan: String(p.jabatan || '').trim(), jenjang: jenjangDariTeks_(p.jenjang_jf) || jenjangDariTeks_(p.jabatan), pangkat: String(p.pangkat_gol || '')
    };
    if (st === 'PJLP' || st === 'NON_ASN' || st === 'TENAGA KONTRAK') pjlpAktif.push(o); else asnAktif.push(o);
  });

  const unitInfo = {};
  const terpasang = {};
  // Lintasan 1: unit + nomenklatur + jenjang (bila baris peta hanya satu jenjang). Lintasan 2: sisa pegawai tanpa syarat jenjang.
  const siap = petaRows.map(function (r) {
    const unit = String(r.unit_eselon_2 || '').trim();
    const kodeUnit = kodeSatkerUnitPeta_(unit, satkerRows);
    if (unit && !unitInfo[unit]) unitInfo[unit] = { unit: unit, kode_satker: kodeUnit, nama: kodeUnit.length === 1 && satkerMap[kodeUnit[0]] ? String(satkerMap[kodeUnit[0]]) : unit };
    return { r: r, unit: unit, kodeUnit: kodeUnit, kunci: normTeksJabatan_(r.nama_jabatan), jnj: jenjangTunggal_(r.jenjang_atau_kelas), pemangku: [] };
  });
  [true, false].forEach(function (ketat) {
    siap.forEach(function (x) {
      if (!x.kunci) return;
      asnAktif.forEach(function (p, idx) {
        if (terpasang[idx]) return;
        if (x.kodeUnit.length && x.kodeUnit.indexOf(p.kode_satker) < 0) return;
        if (normTeksJabatan_(p.jabatan) !== x.kunci) return;
        if (ketat && x.jnj && p.jenjang !== x.jnj) return;
        terpasang[idx] = true;
        x.pemangku.push(p);
      });
    });
  });
  const jabatanList = siap.map(function (x) {
    const r = x.r, unit = x.unit, kodeUnit = x.kodeUnit, pemangku = x.pemangku;
    const namaJab = String(r.nama_jabatan || '').trim();
    const jnj = String(r.jenjang_atau_kelas || '').trim();
    const formasi = Number(r.formasi_sk_menteri) || 0;
    const abk = Number(r.rekomendasi_abk !== undefined && r.rekomendasi_abk !== '' ? r.rekomendasi_abk : r.rekomendasi_abk_konsultan) || 0;
    const perJenjang = {};
    pemangku.forEach(function (p) { const k = p.jenjang ? judulJenjang_(p.jenjang) : 'Tanpa jenjang'; perJenjang[k] = (perJenjang[k] || 0) + 1; });

    const bezetting = pemangku.length;
    let status = 'SESUAI', badge = 'ok';
    if (formasi > 0 && bezetting > formasi) { status = 'LEBIH'; badge = 'er'; }
    else if (bezetting < formasi) { status = 'KURANG'; badge = 'wr'; }
    const lihat = bolehLihat(kodeUnit);

    return {
      kode_jabatan: r.kode_jabatan || '',
      unit_eselon_2: unit || '-',
      kode_satker_unit: kodeUnit,
      tim_kerja: r.tim_kerja || '',
      rumpun_jabatan: r.rumpun_jabatan || 'Jabatan Pelaksana',
      nama_jabatan: namaJab,
      jenjang_atau_kelas: jnj,
      formasi_sk_menteri: formasi,
      rekomendasi_abk_konsultan: abk,
      jam_kerja_efektif_abk: Number(r.jam_kerja_efektif_abk || r.jam_kerja_efektif) || 1250,
      bezetting: bezetting,
      selisih: formasi - bezetting,
      status_bezetting: status,
      badge_kelas: badge,
      per_jenjang: perJenjang,
      ikhtisar_infojab: r.ikhtisar_infojab || '',
      kualifikasi_pendidikan: r.kualifikasi_pendidikan || '',
      tugas_pokok_ringkas: r.tugas_pokok_ringkas || r.tugas_pokok_rincian || '',
      iki_mandatory_jf: r.iki_mandatory_jf || '',
      regulasi_jf_acuan: r.regulasi_jf_acuan || '',
      kelompok_peran_unit: r.kelompok_peran_unit || '',
      tingkat_keterhubungan_sotk: r.tingkat_keterhubungan_sotk || '',
      catatan_kesesuaian_tu: r.catatan_kesesuaian_tu || '',
      pemangku_tersembunyi: !lihat,
      pemangku: lihat ? pemangku.map(function (m) { return { nip: m.nip, nama: m.nama, status: m.status, jenjang: m.jenjang ? judulJenjang_(m.jenjang) : '', pangkat: m.pangkat }; }) : []
    };
  });

  // PJLP bukan ASN: tidak masuk bezetting. Nama hanya untuk admin / satker sendiri; selain itu jumlah per jabatan.
  const pjlpList = [], pjlpRingkas = {};
  pjlpAktif.forEach(function (p) {
    const units = Object.keys(unitInfo).filter(function (u) { return unitInfo[u].kode_satker.indexOf(p.kode_satker) >= 0; });
    const unit = units[0] || p.unit || '-';
    const kunci = unit + '|' + (p.jabatan || 'Jasa penunjang');
    if (!pjlpRingkas[kunci]) pjlpRingkas[kunci] = { unit: unit, jabatan: p.jabatan || 'Jasa penunjang', jumlah: 0 };
    pjlpRingkas[kunci].jumlah++;
    if (bolehLihat([p.kode_satker])) pjlpList.push({ nip: p.nip, nama: p.nama, unit: unit, jabatan: p.jabatan || 'Jasa penunjang' });
  });

  return {
    is_admin: akses.is_admin,
    kode_satker_pengguna: akses.kode_satker || '',
    unit_list: Object.keys(unitInfo).sort(function (a, b) {
      const ka = unitInfo[a].kode_satker[0] || '~', kb = unitInfo[b].kode_satker[0] || '~';
      return ka === kb ? (a < b ? -1 : 1) : (ka.localeCompare(kb, undefined, { numeric: true }));
    }),
    unit_info: Object.keys(unitInfo).map(function (u) { return unitInfo[u]; }),
    jabatan_list: jabatanList,
    pemangku_tanpa_peta: asnAktif.filter(function (p, i) { return !terpasang[i]; }).length,
    pjlp_list: pjlpList,
    pjlp_ringkas: Object.keys(pjlpRingkas).map(function (k) { return pjlpRingkas[k]; })
  };
}

function tulisBatchPetaJabatan_(items, mode) {
  const ss = getDb_();
  let sh = ss.getSheetByName('Master_Peta_Jabatan');
  if (!sh) { migrasiPortalSdma_(); sh = ss.getSheetByName('Master_Peta_Jabatan'); }

  const cols = SKEMA_PORTAL.Master_Peta_Jabatan;
  const oldVals = sh.getDataRange().getValues();
  const hdr = oldVals[0].map(function (c) { return String(c || '').trim(); });
  const iKode = hdr.indexOf('kode_jabatan');

  const hasilRows = [hdr];
  const mapRow = {};
  if (mode !== 'replace') {
    for (let r = 1; r < oldVals.length; r++) {
      const k = String(oldVals[r][iKode] || '').trim().toUpperCase();
      if (k) {
        mapRow[k] = hasilRows.length;
        hasilRows.push(oldVals[r]);
      }
    }
  }

  let baru = 0, perbarui = 0;
  items.forEach(function (it) {
    const k = String(it.kode_jabatan || '').trim().toUpperCase();
    if (!k) return;
    const baris = hdr.map(function (colName) {
      if (colName === 'formasi_sk_menteri' || colName === 'rekomendasi_abk_konsultan' || colName === 'jam_kerja_efektif_abk') {
        return Number(it[colName]) || (colName === 'jam_kerja_efektif_abk' ? 1250 : 0);
      }
      return it[colName] !== undefined && it[colName] !== null ? String(it[colName]).trim() : '';
    });
    if (mapRow[k] !== undefined) {
      hasilRows[mapRow[k]] = baris;
      perbarui++;
    } else {
      mapRow[k] = hasilRows.length;
      hasilRows.push(baris);
      baru++;
    }
  });

  sh.clearContents();
  sh.getRange(1, 1, hasilRows.length, cols.length).setValues(hasilRows);
  sh.getRange(1, 1, 1, cols.length).setFontWeight('bold').setBackground('#e8eef7');
  return { baru: baru, perbarui: perbarui };
}

function simpanPetaJabatanSatuan_(payload) {
  wajibAdminSdmo_();
  if (!payload || !String(payload.kode_jabatan || '').trim() || !String(payload.nama_jabatan || '').trim()) {
    throw new Error('Kode jabatan dan nama jabatan wajib diisi.');
  }
  const r = tulisBatchPetaJabatan_([payload], 'upsert');
  if (typeof auditLog_ === 'function') auditLog_('SIMPAN_PETA_JABATAN', payload.kode_jabatan, 'mode=upsert');
  return { pesan: 'Data jabatan ' + payload.kode_jabatan + ' tersimpan (' + (r.perbarui ? 'diperbarui' : 'ditambah') + ').' };
}

function parseRowsPetaJabatan_(namaFile, b64) {
  const grid = bacaBarisUpload_(namaFile, b64);
  const hdr = grid[0].map(function (c) { return String(c || '').trim().toLowerCase(); });
  const cols = SKEMA_PORTAL.Master_Peta_Jabatan;
  const idxMap = {};
  cols.forEach(function (c) { idxMap[c] = hdr.indexOf(c); });
  if (idxMap.kode_jabatan < 0 || idxMap.nama_jabatan < 0 || idxMap.unit_eselon_2 < 0) {
    throw new Error('Kolom wajib kode_jabatan, unit_eselon_2, dan nama_jabatan tidak ditemukan.');
  }

  const valid = [], error = [];
  for (let r = 1; r < grid.length; r++) {
    const row = grid[r];
    if (!row.some(function (x) { return String(x || '').trim() !== ''; })) continue;
    const obj = {};
    cols.forEach(function (c) { obj[c] = idxMap[c] >= 0 ? row[idxMap[c]] : ''; });
    if (!String(obj.kode_jabatan || '').trim() || !String(obj.nama_jabatan || '').trim()) {
      error.push({ baris: r + 1, pesan: 'kode_jabatan atau nama_jabatan kosong' });
      continue;
    }
    valid.push(obj);
  }
  return { valid: valid, error: error };
}

function pratinjauImportPetaJabatan_(namaFile, b64) {
  wajibAdminSdmo_();
  const res = parseRowsPetaJabatan_(namaFile, b64);
  const eksMap = {};
  bacaTabelOpsional_('Master_Peta_Jabatan').forEach(function (r) {
    eksMap[String(r.kode_jabatan || '').trim().toUpperCase()] = true;
  });
  let baru = 0, perbarui = 0;
  res.valid.forEach(function (v) {
    if (eksMap[String(v.kode_jabatan).trim().toUpperCase()]) perbarui++; else baru++;
  });
  return {
    total: res.valid.length + res.error.length,
    valid: res.valid.length,
    baru: baru,
    perbarui: perbarui,
    error: res.error,
    preview: res.valid.slice(0, 10)
  };
}

function simpanImportPetaJabatan_(namaFile, b64, mode) {
  wajibAdminSdmo_();
  const res = parseRowsPetaJabatan_(namaFile, b64);
  if (!res.valid.length) throw new Error('Tidak ada baris valid untuk diimpor.');
  const m = String(mode || 'upsert').toLowerCase() === 'replace' ? 'replace' : 'upsert';
  const stat = tulisBatchPetaJabatan_(res.valid, m);
  if (typeof auditLog_ === 'function') auditLog_('IMPORT_PETA_JABATAN', namaFile, 'mode=' + m + ', baru=' + stat.baru + ', perbarui=' + stat.perbarui);
  return { pesan: 'Import Peta Jabatan selesai: ' + stat.baru + ' ditambah, ' + stat.perbarui + ' diperbarui.' };
}

// ---------- Tim Kerja SK & Anggota + Import 1 Tabel Datar & CRUD ----------
function timKerjaSatker_() {
  const peran = cekPeranPengguna_();
  const satkerList = bacaTabel_('Daftar_Satuan_Kerja').rows.filter(function (s) { return boolSheet_(s.aktif); })
    .map(function (s) { return { kode: String(s.kode_satker), nama: s.nama_satker || s.kode_satker }; });
  const satkerMap = {};
  satkerList.forEach(function (s) { satkerMap[s.kode] = s.nama; });

  const pegList = [];
  const pegMap = {};
  bacaTabel_('Data_Pegawai').rows.forEach(function (p) {
    const nip = String(p.nip_atau_id || '').trim();
    const st = p.status_pegawai === 'NON_ASN' ? 'PJLP' : p.status_pegawai;
    pegMap[nip] = {
      nama: p.nama,
      jabatan: p.jabatan || '-',
      pangkat_gol: p.pangkat_gol || '-',
      status: st
    };
    if (boolSheet_(p.aktif)) {
      pegList.push({ nip: nip, nama: p.nama, jabatan: p.jabatan || '-', status: st });
    }
  });

  const anggotaByTim = {};
  bacaTabelOpsional_('Anggota_Tim_Kerja').forEach(function (a) {
    const idT = String(a.id_tim || '').trim();
    const nip = String(a.nip_atau_id || '').trim();
    const pg = pegMap[nip] || { nama: nip, jabatan: '-', pangkat_gol: '-', status: '-' };
    (anggotaByTim[idT] = anggotaByTim[idT] || []).push({
      id_penugasan: a.id_penugasan || '',
      nip: nip,
      nama: pg.nama,
      jabatan: pg.jabatan,
      pangkat_gol: pg.pangkat_gol,
      status_pegawai: pg.status,
      peran: a.peran_dalam_tim || 'Anggota Pelaksana',
      uraian: a.uraian_pekerjaan_sk || '-',
      target_output: a.target_output_sk || '-',
      porsi_beban: Number(a.porsi_beban_persen) || 0
    });
  });

  const timList = bacaTabelOpsional_('Master_Tim_Kerja').filter(function (t) {
    return t.aktif === '' || boolSheet_(t.aktif);
  }).map(function (t) {
    const idT = String(t.id_tim || '').trim();
    return {
      id_tim: idT,
      kode_satker: String(t.kode_satker || '').trim(),
      nama_satker: satkerMap[String(t.kode_satker || '').trim()] || String(t.kode_satker || '-'),
      nama_tim_kerja: t.nama_tim_kerja || '-',
      jenis_tim: t.jenis_tim || 'Tim Kerja Satker',
      nomor_sk_tim: t.nomor_sk_tim || '',
      tanggal_sk_tim: formatTglIso_(t.tanggal_sk_tim) || String(t.tanggal_sk_tim || ''),
      masa_berlaku_sk: t.masa_berlaku_sk || '',
      ruang_lingkup_tim: t.ruang_lingkup_tim || '',
      link_pdf_sk_tim: String(t.link_pdf_sk_tim || '').trim(),
      aktif: true,
      anggota: anggotaByTim[idT] || []
    };
  });

  return {
    is_admin: peran.is_admin,
    satker: satkerList,
    pegawai_aktif: peran.is_admin ? pegList : [],
    tim_list: timList
  };
}

function tulisBatchTimKerja_(timItems, mode) {
  const ss = getDb_();
  let sh = ss.getSheetByName('Master_Tim_Kerja');
  if (!sh) { migrasiPortalSdma_(); sh = ss.getSheetByName('Master_Tim_Kerja'); }

  const cols = SKEMA_PORTAL.Master_Tim_Kerja;
  const oldVals = sh.getDataRange().getValues();
  const hdr = oldVals[0].map(function (c) { return String(c || '').trim(); });
  const iId = hdr.indexOf('id_tim');

  const hasilRows = [hdr];
  const mapRow = {};
  if (mode !== 'replace') {
    for (let r = 1; r < oldVals.length; r++) {
      const k = String(oldVals[r][iId] || '').trim();
      if (k) { mapRow[k] = hasilRows.length; hasilRows.push(oldVals[r]); }
    }
  }

  timItems.forEach(function (it) {
    const k = String(it.id_tim || '').trim();
    if (!k) return;
    const baris = hdr.map(function (colName) {
      if (colName === 'aktif') return it.aktif === false || String(it.aktif).toUpperCase() === 'FALSE' ? false : true;
      return it[colName] !== undefined && it[colName] !== null ? String(it[colName]).trim() : '';
    });
    if (mapRow[k] !== undefined) hasilRows[mapRow[k]] = baris;
    else { mapRow[k] = hasilRows.length; hasilRows.push(baris); }
  });

  sh.clearContents();
  sh.getRange(1, 1, hasilRows.length, cols.length).setValues(hasilRows);
  sh.getRange(1, 1, 1, cols.length).setFontWeight('bold').setBackground('#e8eef7');
}

function simpanTimKerjaSatuan_(payload) {
  wajibAdminSdmo_();
  if (!payload || !String(payload.nama_tim_kerja || '').trim()) {
    throw new Error('Nama tim kerja wajib diisi.');
  }
  const idTim = String(payload.id_tim || '').trim() || ('TIM-' + Date.now());
  tulisBatchTimKerja_([Object.assign({}, payload, { id_tim: idTim })], 'upsert');
  if (typeof auditLog_ === 'function') auditLog_('SIMPAN_TIM_KERJA', idTim, payload.nama_tim_kerja);
  return { pesan: 'SK Tim Kerja "' + payload.nama_tim_kerja + '" tersimpan.' };
}

function simpanAnggotaTim_(payload) {
  wajibAdminSdmo_();
  const idTim = String(payload && payload.id_tim || '').trim();
  const nip = String(payload && payload.nip_atau_id || '').trim();
  if (!idTim || !nip) throw new Error('Tim kerja dan pegawai wajib dipilih.');

  const pegMap = indeksPegawaiByNip_();
  if (!pegMap[nip.replace(/\D/g, '')]) throw new Error('NIP/ID pegawai tidak ditemukan di Data_Pegawai.');

  const ss = getDb_();
  let sh = ss.getSheetByName('Anggota_Tim_Kerja');
  if (!sh) { migrasiPortalSdma_(); sh = ss.getSheetByName('Anggota_Tim_Kerja'); }

  const cols = SKEMA_PORTAL.Anggota_Tim_Kerja;
  const vals = sh.getDataRange().getValues();
  const hdr = vals[0].map(function (c) { return String(c || '').trim(); });
  const idPng = String(payload.id_penugasan || '').trim() || ('PNG-' + Date.now());
  const barisBaru = hdr.map(function (c) {
    if (c === 'id_penugasan') return idPng;
    if (c === 'porsi_beban_persen') return Number(payload.porsi_beban_persen) || 0;
    return payload[c] !== undefined && payload[c] !== null ? String(payload[c]).trim() : '';
  });
  vals.push(barisBaru);
  sh.getRange(1, 1, vals.length, cols.length).setValues(vals);
  if (typeof auditLog_ === 'function') auditLog_('TAMBAH_ANGGOTA_TIM', idTim, 'nip=' + nip);
  return { pesan: 'Anggota berhasil ditambahkan ke SK Tim.' };
}

function hapusAnggotaTim_(idPenugasan) {
  wajibAdminSdmo_();
  const target = String(idPenugasan || '').trim();
  if (!target) throw new Error('ID penugasan tidak valid.');

  const sh = getDb_().getSheetByName('Anggota_Tim_Kerja');
  if (!sh || sh.getLastRow() < 2) return { pesan: 'Data kosong.' };
  const vals = sh.getDataRange().getValues();
  const hdr = vals[0].map(function (c) { return String(c || '').trim(); });
  const iId = hdr.indexOf('id_penugasan');
  const sisa = [vals[0]];
  for (let r = 1; r < vals.length; r++) {
    if (String(vals[r][iId] || '').trim() !== target) sisa.push(vals[r]);
  }
  sh.clearContents();
  sh.getRange(1, 1, sisa.length, hdr.length).setValues(sisa);
  sh.getRange(1, 1, 1, hdr.length).setFontWeight('bold').setBackground('#e8eef7');
  if (typeof auditLog_ === 'function') auditLog_('HAPUS_ANGGOTA_TIM', target, '');
  return { pesan: 'Anggota dihapus dari SK Tim.' };
}

function parseRowsTimKerjaDatar_(namaFile, b64) {
  const grid = bacaBarisUpload_(namaFile, b64);
  const hdr = grid[0].map(function (c) { return String(c || '').trim().toLowerCase(); });
  const semuaKol = [
    'id_tim', 'kode_satker', 'nama_tim_kerja', 'jenis_tim', 'nomor_sk_tim',
    'tanggal_sk_tim', 'masa_berlaku_sk', 'ruang_lingkup_tim', 'link_pdf_sk_tim',
    'nip_atau_id', 'peran_dalam_tim', 'uraian_pekerjaan_sk', 'target_output_sk', 'porsi_beban_persen'
  ];
  const idxMap = {};
  semuaKol.forEach(function (c) { idxMap[c] = hdr.indexOf(c); });
  if (idxMap.id_tim < 0 || idxMap.nama_tim_kerja < 0 || idxMap.nip_atau_id < 0) {
    throw new Error('Kolom wajib id_tim, nama_tim_kerja, dan nip_atau_id tidak ditemukan.');
  }

  const pegMap = indeksPegawaiByNip_();
  const timUnik = {};
  const anggotaValid = [];
  const error = [];

  for (let r = 1; r < grid.length; r++) {
    const row = grid[r];
    if (!row.some(function (x) { return String(x || '').trim() !== ''; })) continue;
    const obj = {};
    semuaKol.forEach(function (c) { obj[c] = idxMap[c] >= 0 ? row[idxMap[c]] : ''; });
    const idT = String(obj.id_tim || '').trim();
    const namaT = String(obj.nama_tim_kerja || '').trim();
    const nipRaw = String(obj.nip_atau_id || '').replace(/\D/g, '');
    if (!idT || !namaT || !nipRaw) {
      error.push({ baris: r + 1, pesan: 'id_tim, nama_tim_kerja, atau nip_atau_id kosong' });
      continue;
    }
    const peg = pegMap[nipRaw];
    if (!peg) {
      error.push({ baris: r + 1, pesan: 'NIP ' + nipRaw + ' tidak ditemukan di Data_Pegawai' });
      continue;
    }
    if (!timUnik[idT]) {
      timUnik[idT] = {
        id_tim: idT,
        kode_satker: String(obj.kode_satker || '').trim(),
        nama_tim_kerja: namaT,
        jenis_tim: String(obj.jenis_tim || 'Tim Kerja Satker').trim(),
        nomor_sk_tim: String(obj.nomor_sk_tim || '').trim(),
        tanggal_sk_tim: formatTglIso_(obj.tanggal_sk_tim) || String(obj.tanggal_sk_tim || '').trim(),
        masa_berlaku_sk: String(obj.masa_berlaku_sk || '').trim(),
        ruang_lingkup_tim: String(obj.ruang_lingkup_tim || '').trim(),
        link_pdf_sk_tim: String(obj.link_pdf_sk_tim || '').trim(),
        aktif: true
      };
    }
    anggotaValid.push({
      id_tim: idT,
      nip_atau_id: String(peg.nip_atau_id).trim(),
      nama_pegawai: peg.nama,
      peran_dalam_tim: String(obj.peran_dalam_tim || 'Anggota Pelaksana').trim(),
      uraian_pekerjaan_sk: String(obj.uraian_pekerjaan_sk || '').trim(),
      target_output_sk: String(obj.target_output_sk || '').trim(),
      porsi_beban_persen: Number(obj.porsi_beban_persen) || 0
    });
  }

  return {
    timList: Object.keys(timUnik).map(function (k) { return timUnik[k]; }),
    anggotaValid: anggotaValid,
    error: error
  };
}

function pratinjauImportTimKerja_(namaFile, b64) {
  wajibAdminSdmo_();
  const res = parseRowsTimKerjaDatar_(namaFile, b64);
  return {
    total_baris: res.anggotaValid.length + res.error.length,
    jumlah_tim: res.timList.length,
    jumlah_anggota_valid: res.anggotaValid.length,
    error: res.error,
    preview_tim: res.timList
  };
}

function simpanImportTimKerja_(namaFile, b64, mode) {
  wajibAdminSdmo_();
  const res = parseRowsTimKerjaDatar_(namaFile, b64);
  if (!res.anggotaValid.length) throw new Error('Tidak ada baris anggota valid untuk diimpor.');
  const m = String(mode || 'upsert').toLowerCase() === 'replace' ? 'replace' : 'upsert';

  tulisBatchTimKerja_(res.timList, m);

  const ss = getDb_();
  let shA = ss.getSheetByName('Anggota_Tim_Kerja');
  if (!shA) { migrasiPortalSdma_(); shA = ss.getSheetByName('Anggota_Tim_Kerja'); }
  const colsA = SKEMA_PORTAL.Anggota_Tim_Kerja;
  const oldA = shA.getDataRange().getValues();
  const hdrA = oldA[0].map(function (c) { return String(c || '').trim(); });
  const iTimA = hdrA.indexOf('id_tim');

  const timDiimpor = {};
  res.timList.forEach(function (t) { timDiimpor[t.id_tim] = true; });

  const hasilA = [hdrA];
  if (m !== 'replace') {
    for (let r = 1; r < oldA.length; r++) {
      const idT = String(oldA[r][iTimA] || '').trim();
      if (idT && !timDiimpor[idT]) hasilA.push(oldA[r]);
    }
  }

  const baseTs = Date.now();
  res.anggotaValid.forEach(function (a, idx) {
    hasilA.push(hdrA.map(function (colName) {
      if (colName === 'id_penugasan') return 'PNG-' + (baseTs + idx);
      if (colName === 'porsi_beban_persen') return Number(a.porsi_beban_persen) || 0;
      return a[colName] !== undefined ? String(a[colName]) : '';
    }));
  });

  shA.clearContents();
  shA.getRange(1, 1, hasilA.length, colsA.length).setValues(hasilA);
  shA.getRange(1, 1, 1, colsA.length).setFontWeight('bold').setBackground('#e8eef7');

  if (typeof auditLog_ === 'function') {
    auditLog_('IMPORT_TIM_KERJA', namaFile, 'mode=' + m + ', tim=' + res.timList.length + ', anggota=' + res.anggotaValid.length);
  }
  return { pesan: 'Import SK Tim selesai: ' + res.timList.length + ' tim dan ' + res.anggotaValid.length + ' penugasan anggota tersimpan.' };
}

// ---------- Knowledge Base Prosedur SDM ----------
function kbProsedurSdm_() {
  const rows = bacaTabelOpsional_('KB_Prosedur_SDM');
  return rows.map(function (r) {
    return {
      kode_sop: r.kode_sop || '',
      klaster_layanan: r.klaster_layanan || '',
      judul_prosedur: r.judul_prosedur || '',
      subjek_berlaku: r.subjek_berlaku || '',
      dasar_hukum_aktif: r.dasar_hukum_aktif || '',
      ringkasan_syarat_wajib: r.ringkasan_syarat_wajib || r.ringkasan_syarat || '',
      alur_tahapan_tu: r.alur_tahapan_tu || '',
      estimasi_sla: r.estimasi_sla || '',
      ceklis_berkas_pdf: r.ceklis_berkas_pdf || '',
      link_templat_nota_dinas: String(r.link_templat_nota_dinas || r.link_templat_nota || '').trim(),
      pic_sdmo_unit: r.pic_sdmo_unit || ''
    };
  });
}