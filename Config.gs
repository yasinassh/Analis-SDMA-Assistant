// Penanda versi untuk pemeriksa file di Beranda (Paket 8). Naikkan bila file ini diganti di paket berikutnya.
var VERSI_BERKAS_CONFIG = 8;

/**
 * SDMA Assistant - Fase 1A (Konfigurasi & Struktur Sheet)
 * Prinsip: tidak ada data instansi/pejabat/aset yang di-hardcode. Semua diisi lewat sheet/UI.
 */

const VERSI_SISTEM = '2.0-TND';

// ===== Header asli file upload (JANGAN diubah, harus sama dengan file dari sistem keuangan) =====
const HEADER_GAJI = 'kdsatker,kdanak,kdsubanak,bulan,tahun,nogaji,kdjns,nip,nmpeg,kdduduk,kdgol,npwp,nmrek,nm_bank,rekening,kdbankspan,nmbankspan,kdpos,kdnegara,kdkppn,tipesup,gjpokok,tjistri,tjanak,tjupns,tjstruk,tjfungs,tjdaerah,tjpencil,tjlain,tjkompen,pembul,tjberas,tjpph,potpfkbul,potpfk2,potpfk10,potpph,potswrum,potkelbtj,potlain,pottabrum,bersih,sandi,kdkawin,kdjab,thngj,kdgapok,bpjs,bpjs2'.split(',');
const HEADER_TUKIN = 'id_tukin,id_proses,nomor_tukin,kdsatker,nip,nama_pegawai,jenis_pegawai,jenis_sk,nomor_sk,grade,jenis_tukin,kotor,potongan,bersih,pajak,tunj_pajak,bersih_2,kdbankspan,rekening,nama_rekening,nama_bank,bulan_awal,tahun_awal,bulan_akhir,tahun_akhir,kali_pembayaran,nomor_tukin_lama,nomor_tukin_baru'.split(',');
const HEADER_MAKAN_PNS = 'kdsatker,bln,thn,tgl,nogaji,nip,nmpeg,kdgol,npwp,kdbankspan,nmbankspan,norek,nmrek,nmcabbank,jmlhari,tarif,pph,kotor,potongan,bersih'.split(',');
const HEADER_MAKAN_PPPK = 'nomakan,tgl,bln,thn,kdsatker,kdanak,kdsubanak,nip,kdgol,gol,nmpeg,jmlhari,tarif,kotor,pph,bersih,rekening,lembar'.split(',');
const HEADER_NONASN = 'id_pegawai,nama,bulan,tahun,jabatan,gaji_pokok,bpjs_kesehatan,bpjs_ketenagakerjaan,pph,potongan_lain,bersih,nama_bank,rekening'.split(',');

// Kolom angka per sumber (dipakai mesin mapping & validasi UI mapping)
const KOLOM_ANGKA = {
  gaji: 'gjpokok,tjistri,tjanak,tjupns,tjstruk,tjfungs,tjdaerah,tjpencil,tjlain,tjkompen,pembul,tjberas,tjpph,potpfkbul,potpfk2,potpfk10,potpph,potswrum,potkelbtj,potlain,pottabrum,bersih,bpjs,bpjs2'.split(','),
  tukin: 'kotor,potongan,bersih,pajak,tunj_pajak,bersih_2'.split(','),
  makan: 'jmlhari,tarif,kotor,potongan,pph,bersih'.split(','),
  nonasn: 'gaji_pokok,bpjs_kesehatan,bpjs_ketenagakerjaan,pph,potongan_lain,bersih'.split(',')
};

// Kolom yang HARUS berformat teks (agar NIP/rekening/kode tidak berubah jadi notasi ilmiah)
const KOLOM_TEKS = [
  'nip', 'nip_atau_id', 'id_pegawai', 'npwp', 'rekening', 'norek', 'nogaji', 'nomor_tukin', 'nomor_sk',
  'nomakan', 'kdsatker', 'kode_satker', 'nomor_surat', 'tanggal_lahir', 'no_bpjs_kes', 'no_bpjs_tk',
  'no_taspen', 'nip_pejabat', 'id_pejabat', 'kode_klasifikasi', 'kode_unit_surat', 'nilai', 'nomor_uang_makan',
  'tmt_cpns_atau_awal', 'tmt_pangkat_terakhir', 'tmt_kgb_terakhir', 'tmt_jenjang_jf', 'tmt_masuk_unit',
  'akhir_kontrak_pppk_pjlp', 'kode_mak', 'id_lapor', 'tanggal_mulai', 'tanggal_selesai',
  'proyeksi_kgb_berikutnya', 'proyeksi_kp_berikutnya', 'periode_kp_terdekat', 'proyeksi_bup', 'akhir_kontrak',
  'nomor_peraturan', 'tanggal_target'
];

const DEFINISI_SHEET = {
  Konfigurasi_Umum: ['kunci', 'nilai', 'keterangan'],
  Daftar_Satuan_Kerja: ['kode_satker', 'kode_unit_surat', 'nama_satker', 'nama_unit_surat', 'eselon', 'nama_pejabat', 'nip_pejabat', 'jabatan_pejabat', 'kode_klasifikasi', 'aktif'],
  Daftar_Pejabat: ['id_pejabat', 'jenis_penandatangan', 'nama', 'nip', 'jabatan', 'kode_satker', 'aktif'],
  Data_Pegawai: [
    'nip_atau_id', 'nama', 'status_pegawai', 'kode_satker', 'unit_kerja', 'jabatan', 'pangkat_gol',
    'kelas_jabatan', 'tanggal_lahir', 'npwp', 'status_ptkp', 'no_bpjs_kes', 'no_bpjs_tk', 'no_taspen',
    'rekening', 'nama_bank', 'aktif',
    'jenjang_jf', 'tmt_cpns_atau_awal', 'tmt_pangkat_terakhir', 'tmt_kgb_terakhir', 'tmt_jenjang_jf',
    'angka_kredit_terakhir', 'tmt_masuk_unit', 'akhir_kontrak_pppk_pjlp', 'bup_usia', 'email_dinas'
  ],
  Raw_Gaji: ['upload_id', 'baris_ke'].concat(HEADER_GAJI),
  Raw_Tukin: ['upload_id', 'baris_ke'].concat(HEADER_TUKIN),
  Raw_UangMakan_PNS: ['upload_id', 'baris_ke'].concat(HEADER_MAKAN_PNS),
  Raw_UangMakan_PPPK: ['upload_id', 'baris_ke'].concat(HEADER_MAKAN_PPPK),
  Gaji_Normalized: ['upload_id', 'status_data', 'id_pegawai', 'nama', 'status_pegawai', 'bulan', 'tahun', 'kdsatker', 'nogaji', 'label_batch'].concat(KOLOM_ANGKA.gaji),
  Tukin_Normalized: ['upload_id', 'status_data', 'id_pegawai', 'nama', 'status_pegawai', 'bulan', 'tahun', 'kdsatker', 'nomor_tukin', 'bulan_awal', 'tahun_awal', 'bulan_akhir', 'tahun_akhir', 'kali_pembayaran', 'label_batch'].concat(KOLOM_ANGKA.tukin),
  UangMakan_Normalized: ['upload_id', 'status_data', 'id_pegawai', 'nama', 'bulan', 'tahun', 'kdsatker', 'jenis_pegawai', 'nomor_uang_makan', 'label_batch'].concat(KOLOM_ANGKA.makan),
  NonASN_Bulanan: ['upload_id', 'status_data'].concat(HEADER_NONASN),
  Mapping_Komponen: ['jenis', 'bagian', 'urutan', 'komponen', 'sumber', 'aktif', 'catatan'],
  Riwayat_Upload: ['upload_id', 'waktu', 'user', 'jenis_data', 'label_batch', 'nama_file', 'bulan', 'tahun', 'baris_total', 'baris_valid', 'baris_error', 'aksi_duplikat', 'status'],
  Riwayat_Nomor_Surat: ['nomor_surat', 'jenis_surat', 'kode_satker', 'tahun', 'nomor_urut', 'waktu', 'user', 'status', 'keterangan'],
  Riwayat_Generate: ['waktu', 'user', 'jenis_dokumen', 'id_pegawai', 'nama', 'bulan', 'tahun', 'nomor_surat', 'file_pdf_id', 'status', 'versi_template'],
  Template_Dokumen: ['jenis_dokumen', 'nama_template', 'file_id', 'versi', 'aktif'],
  Aset_Visual: ['jenis_aset', 'nama', 'file_id', 'waktu_upload', 'aktif'],
  Audit_Log: ['waktu', 'user', 'aksi', 'objek', 'detail', 'peran', 'tingkat', 'kode', 'layar', 'versi', 'env', 'jejak'],
  // Struktur Fase 3 (Base Prompt Bagian 7)
  Database_Peraturan: ['id_peraturan', 'instansi', 'jenis_peraturan', 'nomor_peraturan', 'tahun', 'tentang', 'kategori', 'status_berlaku', 'link_dokumen', 'catatan'],
  // Kolom ke-9 dst. (Paket 5) ditambah di ujung oleh Setup: dipakai sebagai catatan layanan selesai/belum selesai.
  Timeline_Tracker: ['id_timeline', 'nip_atau_id', 'nama', 'jenis_layanan', 'tanggal_target', 'status', 'pic', 'catatan', 'kode_satker', 'tanggal_masuk', 'tanggal_selesai', 'nomor_dokumen', 'diubah_oleh', 'diubah_pada'],
  // Modul Monitoring Karier & JP (tetap dipertahankan)
  Early_Warning_Karier: ['nip_atau_id', 'nama', 'status_pegawai', 'unit_kerja', 'jabatan', 'pangkat_gol', 'proyeksi_kgb_berikutnya', 'sisa_hari_kgb', 'status_kgb', 'proyeksi_kp_berikutnya', 'periode_kp_terdekat', 'sisa_hari_kp', 'status_kp', 'proyeksi_bup', 'sisa_hari_bup', 'status_bup', 'akhir_kontrak', 'sisa_hari_kontrak', 'status_kontrak', 'lama_di_unit_tahun', 'status_mutasi_rotasi'],
  Riwayat_Bangkom_JP: ['id_lapor', 'timestamp', 'nip_atau_id', 'nama', 'unit_kerja', 'status_pegawai', 'tahun_anggaran', 'jalur_bangkom', 'nama_kegiatan', 'penyelenggara', 'tanggal_mulai', 'tanggal_selesai', 'jumlah_jp', 'link_sertifikat_gdrive', 'sudah_upload_simpatik', 'status_verifikasi', 'verifikator', 'catatan_verifikasi'],
  // Dashboard kepegawaian (Paket 3)
  Pagu_MAK: ['tahun', 'kode_mak', 'uraian', 'kelompok', 'pagu', 'aktif', 'catatan'],
  Pemetaan_MAK: ['status_pegawai', 'sumber', 'kode_mak', 'aktif', 'catatan'],
  Rekap_JP_Tahunan: ['nip_atau_id', 'nama', 'status_pegawai', 'unit_kerja', 'tahun', 'target_jp', 'jp_terverifikasi', 'jp_menunggu_verifikasi', 'kekurangan_jp', 'persentase_capaian', 'status_pemenuhan_jp']
};

// Kolom Data_Pegawai untuk dashboard; ditambah menurut nama oleh migrasiDashboard_ (Dashboard.gs).
const KOLOM_PEGAWAI_DASHBOARD = ['pendidikan_terakhir', 'tmt_masuk_ditjen', 'jenis_masuk', 'tanggal_keluar', 'alasan_keluar'];

const OPSI_STATUS_PEGAWAI = ['PNS', 'PPPK', 'PPPK Paruh Waktu', 'PJLP'];
const OPSI_JALUR_BANGKOM = ['Klasikal / Pelatihan Teknis', 'Non-Klasikal (70:20:10)', 'Coaching / Mentoring', 'Webinar / Seminar', 'Tugas Belajar / Pendidikan'];
const OPSI_STATUS_VERIFIKASI = ['Menunggu Verifikasi', 'Valid', 'Ditolak'];

const DEFAULT_KONFIG = [
  ['kota_surat', '', 'Kota di kaki surat'],
  ['alamat_kop', '', 'Alamat, telepon, dan website pada kop surat'],
  ['nama_kementerian', '', 'Diisi pengguna'],
  ['nama_ditjen', '', 'Diisi pengguna'],
  ['kota_surat', '', 'Kota di kaki surat'],
  ['kode_klasifikasi_default', '', 'Dipakai jika satker tidak punya kode klasifikasi sendiri'],
  ['format_nomor_asn', '{nomor_urut}/{kode_unit}/{kode_klasifikasi}/{bulan_2_digit}/{tahun}', 'Placeholder boleh diubah'],
  ['format_nomor_nonasn', '{nomor_urut}/{kode_unit_ppk}/{kode_klasifikasi}/{bulan_2_digit}/{tahun}', 'Placeholder boleh diubah'],
  ['toleransi_selisih', '0', 'Selisih netto (Rp) yang masih dianggap cocok'],
  ['akhiran_kode_unit_ppk', '-PPK', 'Ditambahkan ke kode unit surat untuk nomor surat PJLP ({kode_unit_ppk}). Kosongkan jika tidak perlu'],
  ['email_pic_sdm', '', 'Email penerima notifikasi peringatan dini H-60'],
  ['target_jp_pns', '20', 'Target minimal JP tahunan PNS'],
  ['target_jp_pppk', '24', 'Target JP tahunan PPPK'],
  ['hari_alert_h_minus', '60', 'Batas hari peringatan dini sebelum jatuh tempo layanan'],
  ['bup_usia_default', '58', 'Batas usia pensiun bawaan jika kolom bup_usia pegawai kosong'],
  ['folder_output_id', '', 'ID folder Drive untuk PDF (diisi lewat menu Pengaturan)'],
  ['folder_aset_id', '', 'ID folder Drive untuk logo/TTD'],
  ['template_asn_id', '', 'ID Google Docs template ASN'],
  ['template_nonasn_id', '', 'ID Google Docs template Non-ASN'],
  ['format_nomor_tnd', '{nomor_urut}/{kode_unit}/{kode_klasifikasi}/{bulan_2_digit}/{tahun}', 'Format nomor surat dokumen TND (Menkominfo 03/2019)']
];

const DEFAULT_MAPPING = (function () {
  const m = [];
  function p(j, b, u, k, s, cat) { m.push({ jenis: j, bagian: b, urutan: u, komponen: k, sumber: s, aktif: true, catatan: cat || '' }); }
  // --- ASN: penghasilan ---
  p('ASN', 'PENGHASILAN', 1, 'Gaji Pokok / Pensiun', 'gaji.gjpokok');
  p('ASN', 'PENGHASILAN', 2, 'Tunjangan Istri/Suami', 'gaji.tjistri');
  p('ASN', 'PENGHASILAN', 3, 'Tunjangan Anak', 'gaji.tjanak');
  p('ASN', 'PENGHASILAN', 4, 'Tunjangan Umum PNS / Struktural / Fungsional', 'gaji.tjupns');
  p('ASN', 'PENGHASILAN', 4, 'Tunjangan Umum PNS / Struktural / Fungsional', 'gaji.tjstruk');
  p('ASN', 'PENGHASILAN', 4, 'Tunjangan Umum PNS / Struktural / Fungsional', 'gaji.tjfungs');
  p('ASN', 'PENGHASILAN', 5, 'Tunjangan Beras', 'gaji.tjberas');
  p('ASN', 'PENGHASILAN', 6, 'Tunjangan Khusus Pajak', 'gaji.tjpph');
  p('ASN', 'PENGHASILAN', 6, 'Tunjangan Khusus Pajak', 'tukin.tunj_pajak');
  p('ASN', 'PENGHASILAN', 7, 'Pembulatan', 'gaji.pembul');
  p('ASN', 'PENGHASILAN', 8, 'Uang Makan', 'makan.kotor');
  p('ASN', 'PENGHASILAN', 9, 'Tunjangan Kinerja', 'tukin.kotor');
  p('ASN', 'PENGHASILAN', 10, 'Penghasilan Lainnya yang Pembayarannya Terpisah dari Pembayaran Gaji', '', 'Default 0 (configurable)');
  // --- ASN: potongan ---
  p('ASN', 'POTONGAN', 1, 'Iuran Wajib Pegawai', 'gaji.potpfk10');
  p('ASN', 'POTONGAN', 2, 'BPJS', 'gaji.bpjs');
  p('ASN', 'POTONGAN', 2, 'BPJS', 'gaji.bpjs2', 'BPJS 1% keluarga lain');
  p('ASN', 'POTONGAN', 3, 'Pajak Penghasilan', 'gaji.potpph');
  p('ASN', 'POTONGAN', 3, 'Pajak Penghasilan', 'tukin.pajak');
  p('ASN', 'POTONGAN', 3, 'Pajak Penghasilan', 'makan.pph');
  p('ASN', 'POTONGAN', 4, 'Potongan Lainnya', 'tukin.potongan', 'Configurable via Pengaturan > Mapping Komponen');
  // --- ASN: pembanding rekonsiliasi ---
  p('ASN', 'REKON', 1, 'Bersih gaji', 'gaji.bersih');
  p('ASN', 'REKON', 2, 'Bersih tukin', 'tukin.bersih_2', 'bersih_2 = kotor - potongan - pajak + tunj_pajak');
  p('ASN', 'REKON', 3, 'Bersih uang makan', 'makan.bersih');
  // --- Non-ASN ---
  p('NON_ASN', 'PENGHASILAN', 1, 'Gaji Pokok', 'nonasn.gaji_pokok');
  p('NON_ASN', 'POTONGAN', 1, 'BPJS Kesehatan', 'nonasn.bpjs_kesehatan');
  p('NON_ASN', 'POTONGAN', 2, 'BPJS Ketenagakerjaan', 'nonasn.bpjs_ketenagakerjaan');
  p('NON_ASN', 'POTONGAN', 3, 'Pajak Penghasilan', 'nonasn.pph');
  p('NON_ASN', 'POTONGAN', 4, 'Potongan Lainnya', 'nonasn.potongan_lain');
  p('NON_ASN', 'REKON', 1, 'Bersih Non-ASN', 'nonasn.bersih');
  return m;
})();

function catat_(level, pesan) {
  console.log('[' + level + '] ' + pesan);
}

// Pencatat lama. Kini meneruskan ke catatAudit_ (Fondasi.gs) agar format Audit_Log seragam.
function auditLog_(aksi, objek, detail) {
  catatAudit_({ aksi: aksi, tingkat: 'INFO', objek: objek, detail: detail });
}

function denganKunci_(nama, fn) {
  const kunci = LockService.getScriptLock();
  if (!kunci.tryLock(30000)) {
    throw new Error('Sistem sedang dipakai proses lain (' + nama + '). Coba lagi sebentar.');
  }
  try {
    catat_('INFO', nama + ' mulai');
    const hasil = fn();
    catat_('INFO', nama + ' selesai');
    return hasil;
  } catch (e) {
    catat_('ERROR', nama + ' gagal: ' + e.message);
    throw e;
  } finally {
    kunci.releaseLock();
  }
}

function onOpen() {
  const ui = SpreadsheetApp.getUi();
  ui.createMenu('SDMA Assistant')
    .addItem('Setup awal sistem', 'setupSistem')
    .addSubMenu(ui.createMenu('Monitoring Karier & JP')
      .addItem('Sinkronisasi Early-Warning Karier & Rekap JP', 'sinkronisasiKarierDanJP')
      .addItem('Kirim Email Peringatan Dini (H-60)', 'kirimEmailPeringatanKarier')
      .addItem('Pasang trigger form Bangkom', 'pasangTriggerFormBangkom'))
    .addItem('Impor Spreadsheet Bulanan (URL / ID)', 'bukaDialogImportBulanan')
    .addSeparator()
    .addItem('Cek Schema & Parser (Dry Run)', 'testImportBulananSchema')
    .addItem('Bersihkan Data Uang Makan Nyaru (PNS/PPPK)', 'bersihkanDataNyaruUangMakan')
    .addItem('Audit Data Dobel (Semua Bulan - Cek Saja)', 'auditDobelSemuaBulan')
    .addItem('Bersihkan Data Dobel (Semua Bulan)', 'bersihkanDobelSemuaBulan')
    .addItem('Generate Referensi & Peta Jabatan JF 2027', 'jalankanSeedReferensiJf')
    .addSeparator()
    .addSubMenu(ui.createMenu('Fondasi')
      .addItem('Siapkan lingkungan UJI (salinan saja)', 'siapkanLingkunganUjiDariMenu')
      .addItem('Migrasi kolom Audit_Log', 'migrasiAuditLogDariMenu')
      .addItem('Pasang pemicu arsip Audit_Log', 'pasangPemicuAuditDariMenu'))
    .addToUi();
}

function setupSistem() {
  const migrasiPortal = typeof migrasiPortalSdma_ === 'function' ? migrasiPortalSdma_() : [];
  return denganKunci_('setupSistem', function () {
    const ss = getDb_();
    const hasil = [];
    Object.keys(DEFINISI_SHEET).forEach(function (nama) {
      const header = DEFINISI_SHEET[nama];
      let sh = ss.getSheetByName(nama);
      if (!sh) {
        sh = ss.insertSheet(nama);
        sh.getRange(1, 1, 1, header.length).setValues([header]).setFontWeight('bold').setBackground('#e8eef7');
        sh.setFrozenRows(1);
        hasil.push('DIBUAT: ' + nama);
      } else {
        const ada = sh.getRange(1, 1, 1, header.length).getValues()[0];
        if (ada.join('|') === header.join('|')) hasil.push('sudah ada: ' + nama);
        else {
          const tambah = tambahKolomBaru_(sh, header);
          hasil.push(tambah.length ? 'DITAMBAH KOLOM ' + nama + ': ' + tambah.join(', ') : 'PERINGATAN header berbeda (tidak diubah): ' + nama);
        }
      }
      header.forEach(function (h, i) {
        if (KOLOM_TEKS.indexOf(h) >= 0) sh.getRange(1, i + 1, sh.getMaxRows(), 1).setNumberFormat('@');
      });
    });
    isiDefault_(ss.getSheetByName('Konfigurasi_Umum'), DEFAULT_KONFIG);
    const kunciBaru = tambahKonfigBaru_(ss.getSheetByName('Konfigurasi_Umum'), DEFAULT_KONFIG);
    if (kunciBaru.length) hasil.push('KONFIG DITAMBAH: ' + kunciBaru.join(', '));
    terapkanValidasiBaru_(ss);
    isiDefault_(ss.getSheetByName('Mapping_Komponen'), DEFAULT_MAPPING.map(function (r) {
      return [r.jenis, r.bagian, r.urutan, r.komponen, r.sumber, r.aktif, r.catatan];
    }));
    if (typeof migrasiDashboard_ === 'function') migrasiDashboard_().forEach(function (x) { hasil.push(x); });
    auditLog_('SETUP', 'sistem', hasil.join('; '));
    return hasil;
  });
}

function tambahKolomBaru_(sh, header) {
  const lama = sh.getRange(1, 1, 1, Math.max(sh.getLastColumn(), 1)).getValues()[0].map(String);
  while (lama.length && lama[lama.length - 1] === '') lama.pop();
  const awalan = lama.length > 0 && lama.length < header.length && lama.every(function (h, i) { return h === header[i]; });
  if (!awalan) return [];
  const baru = header.slice(lama.length);
  sh.getRange(1, lama.length + 1, 1, baru.length).setValues([baru]).setFontWeight('bold').setBackground('#e8eef7');
  return baru;
}

function tambahKonfigBaru_(sh, daftar) {
  const v = sh.getDataRange().getValues();
  const ada = {};
  v.slice(1).forEach(function (r) { ada[String(r[0])] = true; });
  const baru = daftar.filter(function (r) { return !ada[r[0]]; });
  if (baru.length) sh.getRange(sh.getLastRow() + 1, 1, baru.length, 3).setValues(baru);
  return baru.map(function (r) { return r[0]; });
}

function terapkanValidasiBaru_(ss) {
  const pasang = function (namaSheet, kolom, opsi) {
    const sh = ss.getSheetByName(namaSheet);
    if (!sh) return;
    const header = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
    const k = header.indexOf(kolom) + 1;
    if (!k) return;
    sh.getRange(2, k, Math.max(sh.getMaxRows() - 1, 1), 1).setDataValidation(
      SpreadsheetApp.newDataValidation().requireValueInList(opsi, true).setAllowInvalid(false).build()
    );
  };
  pasang('Data_Pegawai', 'status_pegawai', OPSI_STATUS_PEGAWAI);
  pasang('Riwayat_Bangkom_JP', 'jalur_bangkom', OPSI_JALUR_BANGKOM);
  pasang('Riwayat_Bangkom_JP', 'status_verifikasi', OPSI_STATUS_VERIFIKASI);
  // Status layanan: teks lama tetap boleh (setAllowInvalid true) supaya catatan lama tidak ditolak.
  const shTl = ss.getSheetByName('Timeline_Tracker');
  if (shTl && typeof OPSI_STATUS_LAYANAN_ !== 'undefined') {
    const k = shTl.getRange(1, 1, 1, shTl.getLastColumn()).getValues()[0].indexOf('status') + 1;
    if (k) shTl.getRange(2, k, Math.max(shTl.getMaxRows() - 1, 1), 1).setDataValidation(
      SpreadsheetApp.newDataValidation().requireValueInList(OPSI_STATUS_LAYANAN_, true).setAllowInvalid(true).build());
  }
}

function isiDefault_(sh, baris) {
  if (sh.getLastRow() > 1) return;
  sh.getRange(2, 1, baris.length, baris[0].length).setValues(baris);
}

function bacaMapping_() {
  const sh = getDb_().getSheetByName('Mapping_Komponen');
  const v = sh.getDataRange().getValues();
  const h = v.shift();
  return v.filter(function (r) { return r[0] !== ''; }).map(function (r) {
    const o = {}; h.forEach(function (k, i) { o[k] = r[i]; }); return o;
  });
}