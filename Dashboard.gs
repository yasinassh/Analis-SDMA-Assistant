// Penanda versi untuk pemeriksa file di Beranda (Paket 8). Naikkan bila file ini diganti di paket berikutnya.
var VERSI_BERKAS_DASHBOARD = 8;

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

// Akses: payload dashboard hanya berisi hitungan (tanpa nama/NIP), kecuali daftar karier yang memang sudah ada sejak Paket 3.
// Sementara admin saja. Saat F2 (Akses_Pengguna) terpasang, TU satker cukup diberi hasil yang disaring ke kode_satker-nya.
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
    tracker: bacaOpsional_('Timeline_Tracker'),
    generate: bacaOpsional_('Riwayat_Generate'),
    konfig: kf,
    prediksiAk: function (pg) { return hitungPrediksiAkPegawai_(pg, peta, kini); }
  });
}

// ===== Catatan layanan (Timeline_Tracker) =====
// Satu baris = satu layanan yang sedang/sudah diurus. Status: Diterima, Diproses, Selesai, Ditolak, Batal.
function daftarLayanan_() {
  wajibAdminBeranda_();
  const sh = getDb_().getSheetByName('Timeline_Tracker');
  if (!sh || sh.getLastRow() < 2) return { baris: [], kolom_lengkap: !!sh && kolomLayananLengkap_(sh) };
  const satker = {};
  bacaTabel_('Daftar_Satuan_Kerja').rows.forEach(function (s) { satker[String(s.kode_satker)] = String(s.nama_satker || s.kode_satker); });
  const peta = satkerSemua_(bacaTabel_('Data_Pegawai').rows), hi = hariIniIso_();
  const baris = bacaTabel_('Timeline_Tracker').rows.map(function (r) {
    const sk = String(r.kode_satker || peta[String(r.nip_atau_id || '').trim()] || '');
    const st = statusLayanan_(r.status), tg = isoTanggal_(r.tanggal_target);
    return {
      id: String(r.id_timeline || ''), nip: String(r.nip_atau_id || ''), nama: String(r.nama || ''), jenis: String(r.jenis_layanan || ''),
      kode_satker: sk, satker: satker[sk] || sk, status: String(r.status || ''), kelas: st, lewat: st === 'PROSES' && !!tg && tg < hi,
      tanggal_masuk: isoTanggal_(r.tanggal_masuk), tanggal_target: tg, tanggal_selesai: isoTanggal_(r.tanggal_selesai),
      nomor_dokumen: String(r.nomor_dokumen || ''), pic: String(r.pic || ''), catatan: String(r.catatan || '')
    };
  });
  return { baris: baris, kolom_lengkap: kolomLayananLengkap_(sh) };
}

function kolomLayananLengkap_(sh) {
  const h = sh.getRange(1, 1, 1, Math.max(1, sh.getLastColumn())).getValues()[0].map(String);
  return ['kode_satker', 'tanggal_masuk', 'tanggal_selesai'].every(function (k) { return h.indexOf(k) >= 0; });
}

function simpanLayanan_(o) {
  wajibAdminSdmo_();
  o = o || {};
  const sh = getDb_().getSheetByName('Timeline_Tracker');
  if (!sh) throw new GalatPengguna_('Sheet Timeline_Tracker belum ada. Jalankan menu SDMA Assistant > Setup awal sistem.');
  if (!kolomLayananLengkap_(sh)) throw new GalatPengguna_('Kolom catatan layanan belum ditambahkan. Jalankan menu SDMA Assistant > Setup awal sistem sekali lagi.');
  const jenis = String(o.jenis || '').trim(), nip = String(o.nip || '').trim();
  if (!jenis) throw new GalatPengguna_('Jenis layanan wajib diisi.');
  if (!nip) throw new GalatPengguna_('NIP/ID pegawai wajib diisi.');
  const status = OPSI_STATUS_LAYANAN_.indexOf(o.status) >= 0 ? o.status : 'Diterima';
  const cekTgl = function (v, nama) {
    const t = String(v || '').trim();
    if (!t) return '';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(t)) throw new GalatPengguna_(nama + ' harus berformat yyyy-mm-dd.');
    return t;
  };
  const hi = hariIniIso_();
  const masuk = cekTgl(o.tanggal_masuk, 'Tanggal masuk') || hi;
  let selesai = cekTgl(o.tanggal_selesai, 'Tanggal selesai');
  if ((status === 'Selesai' || status === 'Ditolak') && !selesai) selesai = hi;
  if (status !== 'Selesai' && status !== 'Ditolak') selesai = '';
  if (selesai && selesai < masuk) throw new GalatPengguna_('Tanggal selesai tidak boleh sebelum tanggal masuk.');
  const pg = bacaTabel_('Data_Pegawai').rows.filter(function (r) { return String(r.nip_atau_id).trim() === nip; })[0];
  if (!pg) throw new GalatPengguna_('Pegawai dengan NIP/ID ' + nip + ' tidak ada di Data_Pegawai.');
  return denganKunci_('simpanLayanan', function () {
    const id = String(o.id || '').trim() || ('LY-' + hi.replace(/-/g, '') + '-' + Utilities.getUuid().slice(0, 6).toUpperCase());
    const hasil = upsert_('Timeline_Tracker', 'id_timeline', {
      id_timeline: id, nip_atau_id: nip, nama: String(pg.nama || ''), jenis_layanan: jenis, kode_satker: String(pg.kode_satker || ''),
      tanggal_masuk: masuk, tanggal_target: cekTgl(o.tanggal_target, 'Tenggat'), tanggal_selesai: selesai, status: status,
      nomor_dokumen: String(o.nomor_dokumen || '').trim(), pic: String(o.pic || '').trim(), catatan: String(o.catatan || '').trim(),
      diubah_oleh: emailAktif_(), diubah_pada: Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm')
    });
    auditLog_('LAYANAN_' + hasil.toUpperCase(), id, jenis + ' ' + nip + ' -> ' + status);
    return { id: id, hasil: hasil, status: status };
  });
}

// ===== Pagu per MAK (Paket 7): diisi dari aplikasi, bukan langsung di sheet =====
// Uraian usulan untuk kode yang lazim di akun 51 (Bagan Akun Standar). Tetap cocokkan dengan DIPA.
const URAIAN_MAK_USULAN_ = {
  '511111': 'Belanja Gaji Pokok PNS', '511119': 'Belanja Pembulatan Gaji PNS', '511121': 'Belanja Tunj. Suami/Istri PNS',
  '511122': 'Belanja Tunj. Anak PNS', '511123': 'Belanja Tunj. Struktural PNS', '511124': 'Belanja Tunj. Fungsional PNS',
  '511125': 'Belanja Tunj. PPh PNS', '511126': 'Belanja Tunj. Beras PNS', '511129': 'Belanja Uang Makan PNS', '511151': 'Belanja Tunjangan Umum PNS',
  '511611': 'Belanja Gaji Pokok PPPK', '511619': 'Belanja Pembulatan Gaji PPPK', '511621': 'Belanja Tunj. Suami/Istri PPPK',
  '511622': 'Belanja Tunj. Anak PPPK', '511623': 'Belanja Tunj. Struktural PPPK', '511624': 'Belanja Tunj. Fungsional PPPK',
  '511625': 'Belanja Tunj. PPh PPPK', '511626': 'Belanja Tunj. Beras PPPK', '512411': 'Belanja Pegawai (Tunjangan Kinerja)'
};

function sheetPaguMak_() {
  const ss = getDb_();
  let sh = ss.getSheetByName('Pagu_MAK');
  if (!sh) {
    sh = ss.insertSheet('Pagu_MAK');
    sh.getRange(1, 1, 1, DEFINISI_SHEET.Pagu_MAK.length).setValues([DEFINISI_SHEET.Pagu_MAK]).setFontWeight('bold');
    auditLog_('BUAT_SHEET', 'Pagu_MAK', 'dibuat dari form pagu');
  }
  return sh;
}

function daftarPaguMak_(tahun) {
  wajibAdminBeranda_();
  const th = Number(tahun) || Number(hariIniIso_().slice(0, 4));
  const semua = bacaOpsional_('Pagu_MAK');
  const tahunAda = {};
  semua.forEach(function (p) { if (Number(p.tahun)) tahunAda[Number(p.tahun)] = (tahunAda[Number(p.tahun)] || 0) + 1; });
  const baris = semua.filter(function (p) { return Number(p.tahun) === th; }).map(function (p) {
    return { kode_mak: String(p.kode_mak || '').trim(), uraian: String(p.uraian || ''), pagu: angkaAman_(p.pagu), aktif: p.aktif === '' || p.aktif === undefined ? true : aktifBaris_(p.aktif), catatan: String(p.catatan || '') };
  });
  const pemetaan = bacaOpsional_('Pemetaan_MAK');
  const usulan = {};
  pemetaan.forEach(function (m) {
    const k = String(m.kode_mak || '').trim();
    if (/^\d{6}$/.test(k) && aktifBaris_(m.aktif)) usulan[k] = URAIAN_MAK_USULAN_[k] || '';
  });
  let realisasi = {}, bulanAkhir = 0;
  try {
    const r = rekapRealisasi_({ gaji: bacaOpsional_('Gaji_Normalized'), tukin: bacaOpsional_('Tukin_Normalized'), makan: bacaOpsional_('UangMakan_Normalized'), nonasn: bacaOpsional_('NonASN_Bulanan') }, pemetaan, [], th);
    r.mak.forEach(function (m) { realisasi[m.kode] = m.bulan.reduce(function (a, b) { return a + b; }, 0); if (!(m.kode in usulan)) usulan[m.kode] = URAIAN_MAK_USULAN_[m.kode] || ''; });
    r.bulan_ada.forEach(function (ada, i) { if (ada) bulanAkhir = i + 1; });
  } catch (e) { realisasi = {}; }
  return {
    tahun: th,
    tahun_ada: Object.keys(tahunAda).map(Number).sort(),
    baris: baris,
    usulan: Object.keys(usulan).sort().map(function (k) { return { kode_mak: k, uraian: usulan[k] }; }),
    realisasi: realisasi,
    bulan_akhir: bulanAkhir,
    tahun_lalu: semua.filter(function (p) { return Number(p.tahun) === th - 1; }).map(function (p) { return { kode_mak: String(p.kode_mak || '').trim(), uraian: String(p.uraian || ''), pagu: angkaAman_(p.pagu) }; })
  };
}

// Ganti seluruh baris tahun itu dengan daftar dari form. Baris tahun lain tidak disentuh.
function simpanPaguMak_(tahun, daftar) {
  wajibAdminSdmo_();
  const th = Number(tahun);
  if (!(th >= 2000 && th <= 2100)) throw new GalatPengguna_('Tahun anggaran tidak valid.');
  const bersih = [], lihat = {};
  (daftar || []).forEach(function (d, i) {
    const kode = String(d.kode_mak || '').replace(/\D/g, '');
    const pagu = typeof d.pagu === 'number' ? d.pagu : angkaAman_(d.pagu);
    if (!kode && !pagu && !String(d.uraian || '').trim()) return; // baris kosong
    if (!/^\d{6}$/.test(kode)) throw new GalatPengguna_('Baris ' + (i + 1) + ': kode MAK harus 6 angka (mis. 511111).');
    if (lihat[kode]) throw new GalatPengguna_('Kode MAK ' + kode + ' muncul dua kali. Gabungkan pagunya dalam satu baris.');
    if (!(pagu >= 0)) throw new GalatPengguna_('Baris ' + (i + 1) + ': pagu harus angka 0 atau lebih.');
    lihat[kode] = true;
    bersih.push({ tahun: th, kode_mak: kode, uraian: String(d.uraian || '').trim(), kelompok: kode.slice(0, 2), pagu: pagu, aktif: d.aktif !== false, catatan: String(d.catatan || '').trim() });
  });
  return denganKunci_('simpanPaguMak', function () {
    const sh = sheetPaguMak_();
    const v = sh.getDataRange().getValues();
    const header = v[0].map(function (h) { return String(h).trim(); });
    DEFINISI_SHEET.Pagu_MAK.forEach(function (k) { if (header.indexOf(k) < 0) throw new GalatPengguna_('Kolom "' + k + '" tidak ada di sheet Pagu_MAK. Jalankan Setup awal sistem.'); });
    const iT = header.indexOf('tahun');
    const sisa = v.slice(1).filter(function (r) { return r.join('') !== '' && Number(r[iT]) !== th; });
    const baru = bersih.map(function (o) { return header.map(function (h) { return o[h] === undefined ? '' : o[h]; }); });
    const semua = sisa.concat(baru);
    if (v.length > 1) sh.getRange(2, 1, v.length - 1, header.length).clearContent();
    if (semua.length) sh.getRange(2, 1, semua.length, header.length).setValues(semua);
    const total = bersih.reduce(function (a, b) { return a + b.pagu; }, 0);
    auditLog_('SIMPAN_PAGU_MAK', 'Pagu_MAK ' + th, bersih.length + ' MAK, total ' + total);
    return { tahun: th, jumlah: bersih.length, total: total, pesan: 'Pagu ' + th + ' tersimpan: ' + bersih.length + ' MAK.' };
  });
}
