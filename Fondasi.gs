// Penanda versi untuk pemeriksa file di Beranda (Paket 8). Naikkan bila file ini diganti di paket berikutnya.
var VERSI_BERKAS_FONDASI = 8;

/**
 * SDMA Assistant - Langkah 0 Fondasi
 * F1: lingkungan uji (getDb_, getEnv_, VERSI_APP, siapkanLingkunganUji)
 * F5: log error ke Audit_Log (catatAudit_, jalankanApi_, GalatPengguna_, Kesehatan Sistem)
 *
 * Script Properties yang dipakai:
 *   ENV                 'UJI' atau 'PROD' (bawaan PROD)
 *   SPREADSHEET_ID      ID spreadsheet database (kosong = spreadsheet tempat skrip terikat)
 *   PROD_SPREADSHEET_ID ID spreadsheet produksi (pagar agar UJI tidak menulis ke PROD)
 *   ARSIP_ID            ID spreadsheet arsip Audit_Log (dibuat otomatis bila kosong)
 */

const VERSI_APP = '0.1-uji';

// ======================================================================
// F1. Lingkungan uji
// ======================================================================

let DB_CACHE_ = null;

function propScript_(kunci) {
  try { return String(PropertiesService.getScriptProperties().getProperty(kunci) || '').trim(); }
  catch (e) { return ''; }
}

function getEnv_() {
  return propScript_('ENV').toUpperCase() === 'UJI' ? 'UJI' : 'PROD';
}

// Satu-satunya pintu ke spreadsheet database.
function getDb_() {
  if (DB_CACHE_) return DB_CACHE_;
  const id = propScript_('SPREADSHEET_ID');
  const idProd = propScript_('PROD_SPREADSHEET_ID');
  if (id && getEnv_() === 'UJI' && idProd && id === idProd) {
    throw new GalatPengguna_('Lingkungan UJI menunjuk ke spreadsheet PRODUKSI. Jalankan siapkanLingkunganUji dari editor.');
  }
  DB_CACHE_ = id ? SpreadsheetApp.openById(id) : SpreadsheetApp.getActiveSpreadsheet();
  if (!DB_CACHE_) throw new Error('Spreadsheet database tidak ditemukan. Isi Script Property SPREADSHEET_ID.');
  return DB_CACHE_;
}

// Fungsi publik tanpa garis bawah bisa dipanggil dari google.script.run.
// Pagar ini memastikan hanya pemilik skrip (dari editor/menu) yang bisa menjalankannya.
function wajibPemilikSkrip_() {
  let aktif = '', efektif = '';
  try { aktif = String(Session.getActiveUser().getEmail() || '').toLowerCase(); } catch (e) { }
  try { efektif = String(Session.getEffectiveUser().getEmail() || '').toLowerCase(); } catch (e) { }
  if (!aktif || aktif !== efektif) throw new Error('Fungsi ini hanya boleh dijalankan pemilik skrip dari editor Apps Script.');
}

function uiAman_() {
  try { return SpreadsheetApp.getUi(); } catch (e) { return null; }
}

/**
 * Jalankan SEKALI dari editor Apps Script di salinan spreadsheet UJI
 * (pilih fungsi siapkanLingkunganUji, klik Run). Data sensitif ikut disamarkan.
 * Untuk tanpa penyamaran: jalankan siapkanLingkunganUjiTanpaSamar.
 */
// Dari EDITOR: tanpa kotak dialog (dialog hanya muncul di tab spreadsheet, skrip bisa menunggu sampai habis waktu).
function siapkanLingkunganUji() { return siapkanLingkunganUji_(true, false); }
function siapkanLingkunganUjiTanpaSamar() { return siapkanLingkunganUji_(false, false); }
// Dari MENU spreadsheet (SDMA Assistant > Fondasi): pakai kotak konfirmasi.
function siapkanLingkunganUjiDariMenu() { return siapkanLingkunganUji_(true, true); }

function siapkanLingkunganUji_(samarkanData, dariMenu) {
  wajibPemilikSkrip_();
  const props = PropertiesService.getScriptProperties();
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) throw new Error('Jalankan dari proyek Apps Script yang terikat ke salinan spreadsheet UJI.');
  const id = ss.getId();
  const idProd = propScript_('PROD_SPREADSHEET_ID');
  if (idProd && id === idProd) throw new Error('DITOLAK: spreadsheet ini adalah PRODUKSI (PROD_SPREADSHEET_ID).');
  if (propScript_('ENV').toUpperCase() === 'PROD') throw new Error('DITOLAK: Script Property ENV sudah PROD. Hapus dulu bila ini benar salinan uji.');

  const ui = dariMenu ? uiAman_() : null;
  if (ui) {
    const jawab = ui.alert('Siapkan lingkungan UJI',
      'Spreadsheet "' + ss.getName() + '" akan ditandai UJI.' + (samarkanData ? ' NPWP, rekening, BPJS, dan Taspen akan diganti angka acak.' : '') + ' Lanjut?',
      ui.ButtonSet.YES_NO);
    if (jawab !== ui.Button.YES) return 'Dibatalkan.';
  }

  props.setProperty('ENV', 'UJI');
  props.setProperty('SPREADSHEET_ID', id);
  DB_CACHE_ = ss;
  const hasil = ['ENV=UJI', 'SPREADSHEET_ID=' + id.substring(0, 8) + '…'];
  if (samarkanData) hasil.push.apply(hasil, samarkanDataUji_(ss));
  migrasiAuditLog_();
  catatAudit_({ aksi: 'SIAPKAN_UJI', tingkat: 'INFO', objek: 'lingkungan', detail: hasil.join('; ') });
  if (ui) ui.alert('Selesai', hasil.join('\n'), ui.ButtonSet.OK);
  console.log(hasil.join('\n'));
  return hasil;
}

const KOLOM_SAMAR_UJI_ = ['npwp', 'rekening', 'norek', 'no_bpjs_kes', 'no_bpjs_tk', 'no_taspen'];

function samarkanDataUji_(ss) {
  const hasil = [];
  ss.getSheets().forEach(function (sh) {
    const nama = sh.getName();
    if (nama !== 'Data_Pegawai' && nama.indexOf('Raw_') !== 0 && nama !== 'NonASN_Bulanan') return;
    SpreadsheetApp.flush();
    const n = sh.getLastRow() - 1;
    if (n < 1) return;
    const header = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(function (h) { return String(h).trim().toLowerCase(); });
    header.forEach(function (h, i) {
      if (KOLOM_SAMAR_UJI_.indexOf(h) < 0) return;
      const rg = sh.getRange(2, i + 1, n, 1);
      const v = rg.getValues().map(function (r) { return [acakDigit_(r[0])]; });
      rg.setNumberFormat('@').setValues(v);
      hasil.push('disamarkan ' + nama + '.' + h + ' (' + n + ' baris)');
      console.log(hasil[hasil.length - 1]);
    });
  });
  return hasil;
}

// Ganti tiap digit dengan digit acak; tanda baca dan panjang tetap.
function acakDigit_(v) {
  const s = String(v === null || v === undefined ? '' : v);
  if (!s.trim()) return s;
  return s.replace(/\d/g, function () { return String(Math.floor(Math.random() * 10)); });
}

function infoLingkungan_() {
  let id = '';
  try { id = getDb_().getId(); } catch (e) { id = ''; }
  return { env: getEnv_(), versi: VERSI_APP, id_db: id ? id.substring(0, 8) + '…' : '' };
}

// ======================================================================
// F5. Log error dan pembungkus api
// ======================================================================

// Error wajar (validasi / bukan wilayahmu). Pesannya aman ditampilkan apa adanya.
function GalatPengguna_(pesan) {
  const e = new Error(pesan);
  e.name = 'GalatPengguna';
  e.galatPengguna = true;
  Object.setPrototypeOf(e, GalatPengguna_.prototype);
  return e;
}
GalatPengguna_.prototype = Object.create(Error.prototype);
GalatPengguna_.prototype.constructor = GalatPengguna_;
GalatPengguna_.prototype.name = 'GalatPengguna';

function adalahGalatPengguna_(e) {
  return !!e && (e instanceof GalatPengguna_ || e.galatPengguna === true);
}

function buatKodeGalat_() {
  return 'G-' + Utilities.getUuid().replace(/-/g, '').substring(0, 4).toUpperCase();
}

// Kolom Audit_Log. 'user' = email (nama lama dipertahankan agar data lama tetap terbaca).
const KOLOM_AUDIT_ = ['waktu', 'user', 'aksi', 'objek', 'detail', 'peran', 'tingkat', 'kode', 'layar', 'versi', 'env', 'jejak'];
const ALIAS_KOLOM_AUDIT_ = { email: 'user' };

// Idempoten: buat tab bila belum ada, tambah kolom yang belum ada di kanan.
function migrasiAuditLog_() {
  const ss = getDb_();
  let sh = ss.getSheetByName('Audit_Log');
  if (!sh) {
    sh = ss.insertSheet('Audit_Log');
    sh.getRange(1, 1, 1, KOLOM_AUDIT_.length).setValues([KOLOM_AUDIT_]).setFontWeight('bold').setBackground('#e8eef7');
    sh.setFrozenRows(1);
    HEADER_AUDIT_ = null;
    return ['Audit_Log dibuat'];
  }
  const lastCol = Math.max(1, sh.getLastColumn());
  const ada = sh.getRange(1, 1, 1, lastCol).getValues()[0].map(function (h) { return String(h).trim(); });
  while (ada.length && ada[ada.length - 1] === '') ada.pop();
  const kurang = KOLOM_AUDIT_.filter(function (k) {
    if (ada.indexOf(k) >= 0) return false;
    const alias = Object.keys(ALIAS_KOLOM_AUDIT_).filter(function (a) { return ALIAS_KOLOM_AUDIT_[a] === k; })[0];
    return !(alias && ada.indexOf(alias) >= 0);
  });
  if (kurang.length) {
    if (sh.getMaxColumns() < ada.length + kurang.length) sh.insertColumnsAfter(sh.getMaxColumns(), ada.length + kurang.length - sh.getMaxColumns());
    sh.getRange(1, ada.length + 1, 1, kurang.length).setValues([kurang]).setFontWeight('bold').setBackground('#e8eef7');
  }
  HEADER_AUDIT_ = null;
  return kurang.length ? ['Audit_Log +' + kurang.join(', ')] : ['Audit_Log sudah lengkap'];
}
function migrasiAuditLog() {
  wajibPemilikSkrip_();
  const hasil = migrasiAuditLog_();
  console.log(hasil.join('\n'));
  return hasil;
}
function migrasiAuditLogDariMenu() {
  const hasil = migrasiAuditLog();
  const ui = uiAman_();
  if (ui) ui.alert('Migrasi Audit_Log', hasil.join('\n'), ui.ButtonSet.OK);
}

let HEADER_AUDIT_ = null;
function petaHeaderAudit_(sh) {
  if (HEADER_AUDIT_) return HEADER_AUDIT_;
  const h = sh.getRange(1, 1, 1, Math.max(1, sh.getLastColumn())).getValues()[0].map(function (x) { return String(x).trim(); });
  const m = {};
  h.forEach(function (k, i) { if (k) m[k] = i; });
  Object.keys(ALIAS_KOLOM_AUDIT_).forEach(function (a) { if (m[a] !== undefined && m[ALIAS_KOLOM_AUDIT_[a]] === undefined) m[ALIAS_KOLOM_AUDIT_[a]] = m[a]; });
  HEADER_AUDIT_ = { peta: m, lebar: h.length };
  return HEADER_AUDIT_;
}

// Konteks peran diisi F2 nanti (KONTEKS_AKTIF_.peran). Sekarang boleh kosong.
let KONTEKS_AKTIF_ = null;

function emailAktif_() {
  try { return String(Session.getActiveUser().getEmail() || '').trim().toLowerCase(); } catch (e) { return ''; }
}

function potong_(v, n) {
  const s = String(v === null || v === undefined ? '' : v);
  return s.length > n ? s.substring(0, n) + '…' : s;
}

/**
 * o = {aksi, tingkat:'INFO'|'PERINGATAN'|'GALAT', objek, detail, kode, layar, jejak, email?}
 * Tidak pernah melempar error ke pemanggil.
 */
function catatAudit_(o) {
  o = o || {};
  let kunci = null, pegangKunci = false;
  try {
    const sh = getDb_().getSheetByName('Audit_Log');
    if (!sh) return;
    const hd = petaHeaderAudit_(sh);
    const tingkat = o.tingkat || 'INFO';
    const batasDetail = (tingkat === 'INFO') ? 5000 : 500;
    const nilai = {
      waktu: new Date(),
      user: o.email !== undefined ? o.email : emailAktif_(),
      peran: (KONTEKS_AKTIF_ && KONTEKS_AKTIF_.peran) || '',
      aksi: o.aksi || '',
      tingkat: tingkat,
      objek: potong_(o.objek, 200),
      detail: potong_(o.detail, batasDetail),
      kode: o.kode || '',
      layar: potong_(o.layar, 100),
      versi: VERSI_APP,
      env: getEnv_(),
      jejak: potong_(o.jejak, 1000)
    };
    const baris = new Array(hd.lebar).fill('');
    Object.keys(nilai).forEach(function (k) { if (hd.peta[k] !== undefined) baris[hd.peta[k]] = nilai[k]; });

    kunci = LockService.getScriptLock();
    // Bila pemanggil sudah memegang kunci (denganKunci_), jangan ambil/lepas lagi.
    if (!kunci.hasLock()) {
      if (!kunci.tryLock(5000)) { console.error('catatAudit_: kunci sibuk', JSON.stringify(nilai)); return; }
      pegangKunci = true;
    }
    sh.appendRow(baris);
  } catch (e) {
    console.error('catatAudit_ gagal: ' + (e && e.message));
  } finally {
    if (pegangKunci && kunci) { try { kunci.releaseLock(); } catch (x) { } }
  }
}

// Date -> string; google.script.run membuang respons yang berisi Date bersarang.
function bersihkanDate_(v, dalam) {
  dalam = dalam || 0;
  if (v instanceof Date) {
    if (isNaN(v.getTime())) return '';
    const jam = Utilities.formatDate(v, 'Asia/Jakarta', 'HH:mm:ss');
    return Utilities.formatDate(v, 'Asia/Jakarta', jam === '00:00:00' ? 'yyyy-MM-dd' : "yyyy-MM-dd'T'HH:mm:ss");
  }
  if (dalam > 12 || v === null || typeof v !== 'object') return v;
  if (Array.isArray(v)) {
    for (let i = 0; i < v.length; i++) v[i] = bersihkanDate_(v[i], dalam + 1);
    return v;
  }
  Object.keys(v).forEach(function (k) { v[k] = bersihkanDate_(v[k], dalam + 1); });
  return v;
}

/**
 * Pembungkus semua api*. opsi disiapkan untuk F2 (opsi.peran = daftar peran yang boleh).
 * - Sukses -> {ok:true, data}
 * - GalatPengguna_ -> {ok:false, error:pesan} (tidak dicatat)
 * - Error biasa (new Error di kode lama, umumnya validasi) -> pesan tetap tampil + kode, dicatat PERINGATAN
 * - Error sistem (TypeError, ReferenceError, Exception layanan Google) -> pesan umum + kode, dicatat GALAT
 */
function jalankanApi_(nama, fn, opsi) {
  opsi = opsi || {};
  try {
    // F2: pemeriksaan peran akan ditambahkan di sini.
    const data = fn();
    return { ok: true, data: bersihkanDate_(data) };
  } catch (e) {
    if (adalahGalatPengguna_(e)) return { ok: false, error: e.message };
    const kode = buatKodeGalat_();
    const pesanAsli = e && e.message ? e.message : String(e);
    const jenis = e && e.name ? e.name : 'Error';
    const sistem = jenis !== 'Error' || /^Exception:/i.test(pesanAsli);
    console.error('[' + nama + '] ' + kode + ' ' + pesanAsli + (e && e.stack ? '\n' + e.stack : ''));
    catatAudit_({
      aksi: 'GALAT_SERVER',
      tingkat: sistem ? 'GALAT' : 'PERINGATAN',
      objek: nama,
      detail: jenis + ': ' + pesanAsli,
      jejak: e && e.stack ? e.stack : '',
      kode: kode
    });
    return {
      ok: false,
      error: sistem ? 'Terjadi kesalahan di server (kode ' + kode + '). Sudah dicatat.' : pesanAsli + ' (kode ' + kode + ')',
      kode: kode
    };
  }
}

// ---------- Log error dari klien ----------
function apiCatatGalatKlien(p) {
  try {
    p = p || {};
    const email = emailAktif_() || 'anonim';
    const cache = CacheService.getScriptCache();
    const kunciRem = 'galatKlien_' + Utilities.base64EncodeWebSafe(email).substring(0, 60) + '_' + Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyyMMddHH');
    const n = Number(cache.get(kunciRem) || 0);
    if (n >= 30) return { ok: true, data: { dicatat: false, alasan: 'batas' } };
    cache.put(kunciRem, String(n + 1), 3700);
    const kode = buatKodeGalat_();
    catatAudit_({
      aksi: 'GALAT_KLIEN',
      tingkat: 'GALAT',
      objek: potong_(p.sumber, 150) + (p.baris ? ':' + Number(p.baris) + ':' + Number(p.kolom || 0) : ''),
      detail: potong_(p.pesan, 400) + (p.ua ? ' | ' + potong_(p.ua, 90) : ''),
      layar: potong_(p.layar, 100),
      jejak: potong_(p.jejak, 1000),
      kode: kode
    });
    return { ok: true, data: { dicatat: true, kode: kode } };
  } catch (e) {
    console.error('apiCatatGalatKlien: ' + e.message);
    return { ok: false, error: 'gagal mencatat' };
  }
}

// ---------- Kesehatan Sistem ----------
function kesehatanSistem_(hari) {
  // Sementara memakai cek admin lama. F2 akan menggantinya dengan ADMIN_ROOT.
  if (!cekPeranPengguna_().is_admin) throw new GalatPengguna_('Kamu tidak punya akses ke fitur ini.');
  hari = Math.max(1, Math.min(90, Number(hari) || 7));
  const sh = getDb_().getSheetByName('Audit_Log');
  const kosong = { hari: hari, jumlah: { GALAT: 0, PERINGATAN: 0, INFO: 0 }, grup: [] };
  if (!sh || sh.getLastRow() < 2) return kosong;
  const hd = petaHeaderAudit_(sh);
  const p = hd.peta;
  if (p.tingkat === undefined) return kosong;
  const batas = new Date(Date.now() - hari * 86400000);
  // Baca dari bawah (baris terbaru) maksimal 20.000 baris agar cepat.
  const last = sh.getLastRow();
  const mulai = Math.max(2, last - 20000 + 1);
  const v = sh.getRange(mulai, 1, last - mulai + 1, hd.lebar).getValues();
  const jumlah = { GALAT: 0, PERINGATAN: 0, INFO: 0 };
  const grup = {};
  for (let i = v.length - 1; i >= 0; i--) {
    const r = v[i];
    const w = r[p.waktu];
    const t = w instanceof Date ? w : new Date(w);
    if (isNaN(t.getTime()) || t < batas) continue;
    const tk = String(r[p.tingkat] || 'INFO').toUpperCase();
    jumlah[tk] = (jumlah[tk] || 0) + 1;
    if (tk !== 'GALAT' && tk !== 'PERINGATAN') continue;
    const detail = String(r[p.detail] || '');
    const kunciGrup = tk + '|' + String(r[p.aksi] || '') + '|' + String(r[p.objek] || '') + '|' + detail.substring(0, 200);
    if (!grup[kunciGrup]) {
      grup[kunciGrup] = { tingkat: tk, aksi: r[p.aksi], objek: r[p.objek], detail: detail.substring(0, 300), jumlah: 0, terakhir: t, kode_terakhir: p.kode !== undefined ? r[p.kode] : '' };
    }
    grup[kunciGrup].jumlah++;
  }
  const daftar = Object.keys(grup).map(function (k) { return grup[k]; })
    .sort(function (a, b) { return (a.tingkat === b.tingkat ? 0 : (a.tingkat === 'GALAT' ? -1 : 1)) || b.jumlah - a.jumlah; })
    .slice(0, 50);
  return { hari: hari, jumlah: jumlah, grup: daftar };
}

// ---------- Arsip Audit_Log (pemicu bulanan) ----------
function arsipAuditLog() { return arsipAuditLog_(); }

function arsipAuditLog_() {
  const sh = getDb_().getSheetByName('Audit_Log');
  if (!sh || sh.getLastRow() <= 50000) return 'Audit_Log belum lewat 50.000 baris. Tidak diarsip.';
  const kunci = LockService.getScriptLock();
  if (!kunci.tryLock(30000)) return 'Kunci sibuk, coba lagi nanti.';
  try {
    const props = PropertiesService.getScriptProperties();
    let idArsip = propScript_('ARSIP_ID');
    let arsip;
    if (idArsip) arsip = SpreadsheetApp.openById(idArsip);
    else {
      arsip = SpreadsheetApp.create('SDMA Audit_Log ARSIP [' + getEnv_() + ']');
      props.setProperty('ARSIP_ID', arsip.getId());
    }
    const lebar = sh.getLastColumn();
    const header = sh.getRange(1, 1, 1, lebar).getValues()[0];
    let shA = arsip.getSheetByName('Audit_Log');
    if (!shA) {
      shA = arsip.insertSheet('Audit_Log');
      shA.getRange(1, 1, 1, lebar).setValues([header]);
      shA.setFrozenRows(1);
    }
    const batas = new Date();
    batas.setMonth(batas.getMonth() - 12);
    const n = sh.getLastRow() - 1;
    const v = sh.getRange(2, 1, n, lebar).getValues();
    // Log ditulis berurutan waktu, jadi baris lama ada di atas. Hitung blok teratas yang > 12 bulan.
    let k = 0;
    while (k < v.length) {
      const w = v[k][0] instanceof Date ? v[k][0] : new Date(v[k][0]);
      if (isNaN(w.getTime()) || w >= batas) break;
      k++;
    }
    if (!k) return 'Tidak ada baris lebih dari 12 bulan.';
    shA.getRange(shA.getLastRow() + 1, 1, k, lebar).setValues(v.slice(0, k));
    sh.deleteRows(2, k);
    HEADER_AUDIT_ = null;
    catatAudit_({ aksi: 'ARSIP_AUDIT', tingkat: 'INFO', objek: 'Audit_Log', detail: k + ' baris dipindah ke arsip' });
    return k + ' baris dipindah ke arsip.';
  } finally {
    kunci.releaseLock();
  }
}

// Jalankan SEKALI dari editor: pasang pemicu bulanan arsipAuditLog (tidak dobel).
function pasangPemicuAudit() {
  wajibPemilikSkrip_();
  const ada = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'arsipAuditLog'; });
  let pesan = 'Pemicu arsip Audit_Log sudah terpasang.';
  if (!ada) {
    ScriptApp.newTrigger('arsipAuditLog').timeBased().onMonthDay(1).atHour(2).create();
    pesan = 'Pemicu arsip Audit_Log terpasang (tiap tanggal 1, jam 02.00).';
  }
  console.log(pesan);
  return pesan;
}
function pasangPemicuAuditDariMenu() {
  const pesan = pasangPemicuAudit();
  const ui = uiAman_();
  if (ui) ui.alert('Pemicu', pesan, ui.ButtonSet.OK);
}
