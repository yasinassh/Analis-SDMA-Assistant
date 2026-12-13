/**
 * SDMA Assistant - Dashboard kepegawaian: baca sheet, migrasi kolom/sheet, endpoint.
 * Hitungan ada di DashboardHitung.gs (murni, teruji).
 * Butuh: Data.gs (bacaTabel_, bacaKonfig_), KarirData.gs (konfigKarier_, hariIniIso_), Karir.gs,
 *        PortalData.gs (hitungPrediksiAkPegawai_, bacaTabelOpsional_), Beranda.gs (wajibAdminBeranda_), Fondasi.gs.
 */

const OPSI_PENDIDIKAN_ = ['SD', 'SLTP', 'SLTP Kejuruan', 'SLTA', 'D-I', 'D-II', 'D-III', 'D-IV', 'S1', 'S2', 'S3', 'Dokter', 'Apoteker'];
const OPSI_JENIS_MASUK_ = ['CPNS/PPPK baru', 'Mutasi masuk'];
const OPSI_ALASAN_KELUAR_ = ['Mengundurkan diri', 'Meninggal dunia', 'Mutasi keluar', 'Pensiun', 'Diberhentikan', 'Lainnya'];

// Contoh bawaan. WAJIB dicocokkan dengan DIPA; kode kosong = belum dipetakan (tampil di dashboard).
const DEFAULT_PEMETAAN_MAK_ = (function () {
  const r = [];
  const p = function (st, src, kode, cat) { r.push([st, src, kode, true, cat || (kode ? 'Contoh bawaan, cocokkan dengan DIPA' : 'Isi kode akun sesuai DIPA')]); };
  [['gjpokok', '511111'], ['pembul', '511119'], ['tjistri', '511121'], ['tjanak', '511122'], ['tjstruk', '511123'], ['tjfungs', '511124'],
    ['tjpph', '511125'], ['tjberas', '511126'], ['tjupns', '511151']].forEach(function (x) { p('PNS', 'gaji.' + x[0], x[1]); });
  p('PNS', 'makan.kotor', '511129');
  [['gjpokok', '511611'], ['pembul', '511619'], ['tjistri', '511621'], ['tjanak', '511622'], ['tjstruk', '511623'], ['tjfungs', '511624'],
    ['tjpph', '511625'], ['tjberas', '511626'], ['tjupns', '']].forEach(function (x) { p('PPPK', 'gaji.' + x[0], x[1]); });
  p('PPPK', 'makan.kotor', '');
  p('SEMUA', 'tukin.kotor', '512411');
  p('SEMUA', 'tukin.tunj_pajak', '512411');
  p('PJLP', 'nonasn.gaji_pokok', '');
  return r;
})();

// Tambah kolom Data_Pegawai menurut NAMA (aman bila sudah ada kolom portal di ujung), pasang validasi, isi pemetaan bawaan.
function migrasiDashboard_() {
  const ss = getDb_(), log = [];
  const sh = ss.getSheetByName('Data_Pegawai');
  if (sh) {
    const lastCol = Math.max(1, sh.getLastColumn());
    const hdr = sh.getRange(1, 1, 1, lastCol).getValues()[0].map(function (x) { return String(x).trim(); });
    const baru = KOLOM_PEGAWAI_DASHBOARD.filter(function (k) { return hdr.indexOf(k) < 0; });
    if (baru.length) {
      if (sh.getMaxColumns() < lastCol + baru.length) sh.insertColumnsAfter(sh.getMaxColumns(), lastCol + baru.length - sh.getMaxColumns());
      sh.getRange(1, lastCol + 1, 1, baru.length).setValues([baru]).setFontWeight('bold').setBackground('#e8eef7');
      log.push('Data_Pegawai +' + baru.join(', '));
    }
    // Sebatas baris yang ada: getRange di luar ukuran sheet akan menggagalkan setup.
    const semua = hdr.concat(baru), n = Math.max(1, sh.getMaxRows() - 1);
    [['pendidikan_terakhir', OPSI_PENDIDIKAN_], ['jenis_masuk', OPSI_JENIS_MASUK_], ['alasan_keluar', OPSI_ALASAN_KELUAR_]].forEach(function (v) {
      const c = semua.indexOf(v[0]) + 1;
      if (c) sh.getRange(2, c, n, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(v[1], true).setAllowInvalid(true).build());
    });
    ['tmt_masuk_ditjen', 'tanggal_keluar'].forEach(function (k) {
      const c = semua.indexOf(k) + 1;
      if (c) sh.getRange(2, c, n, 1).setNumberFormat('@');
    });
  }
  const pm = ss.getSheetByName('Pemetaan_MAK');
  if (pm && pm.getLastRow() <= 1) { isiDefault_(pm, DEFAULT_PEMETAAN_MAK_); log.push('Pemetaan_MAK diisi contoh bawaan'); }
  return log;
}

function bacaOpsional_(nama) {
  return getDb_().getSheetByName(nama) ? bacaTabel_(nama).rows : [];
}

function dashboard_() {
  wajibAdminBeranda_();
  const kf = konfigKarier_();
  const peta = typeof bacaTabelOpsional_ === 'function' ? bacaTabelOpsional_('Master_Peta_Jabatan') : [];
  const kini = new Date();
  return susunDashboard_({
    hariIni: hariIniIso_(),
    satker: bacaTabel_('Daftar_Satuan_Kerja').rows,
    pegawai: bacaTabel_('Data_Pegawai').rows,
    laporanJp: bacaOpsional_('Riwayat_Bangkom_JP'),
    sumber: { gaji: bacaOpsional_('Gaji_Normalized'), tukin: bacaOpsional_('Tukin_Normalized'), makan: bacaOpsional_('UangMakan_Normalized'), nonasn: bacaOpsional_('NonASN_Bulanan') },
    pemetaan: bacaOpsional_('Pemetaan_MAK'),
    pagu: bacaOpsional_('Pagu_MAK'),
    konfig: kf,
    prediksiAk: function (pg) { return hitungPrediksiAkPegawai_(pg, peta, kini); }
  });
}
