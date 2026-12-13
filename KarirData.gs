/**
 * SDMA Assistant - Modul Monitoring Siklus Karier dan JP (akses Sheets/Mail/Trigger).
 * Fungsi publik (dipanggil dari menu / trigger): sinkronisasiKarierDanJP, kirimEmailPeringatanKarier, onBangkomFormSubmit, pasangTriggerFormBangkom.
 * Penulisan ke Early_Warning_Karier dan Rekap_JP_Tahunan = hasil hitung (ditulis ulang tiap sinkronisasi); data sumber tidak diubah.
 */

// === [BARU / UPDATE TAHAP 1] ===
function hariIniIso_() { return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd'); }

function tampilPesan_(teks) {
  try { SpreadsheetApp.getUi().alert(teks); } catch (e) { catat_('INFO', teks); } // dipanggil dari trigger: tidak ada layar
}

function konfigKarier_() {
  const k = bacaKonfig_();
  const angka = function (v, d) { const n = Number(v); return (v !== undefined && String(v).trim() !== '' && isFinite(n)) ? n : d; };
  return {
    email: String(k.email_pic_sdm || '').trim(),
    targetPns: angka(k.target_jp_pns, 20), targetPppk: angka(k.target_jp_pppk, 24),
    hariAlert: Math.floor(angka(k.hari_alert_h_minus, 60)), bupDefault: Math.floor(angka(k.bup_usia_default, 58))
  };
}

// Tulis ulang baris hasil (bukan header) berdasarkan NAMA kolom di sheet, bukan urutan
function tulisUlangHasil_(nama, baris) {
  const sh = sheet_(nama);
  const lastCol = sh.getLastColumn();
  const header = sh.getRange(1, 1, 1, lastCol).getValues()[0].map(String);
  if (sh.getMaxRows() > 1) sh.getRange(2, 1, sh.getMaxRows() - 1, lastCol).clearContent();
  if (!baris.length) return 0;
  if (sh.getMaxRows() < baris.length + 1) sh.insertRowsAfter(sh.getMaxRows(), baris.length + 1 - sh.getMaxRows());
  sh.getRange(2, 1, baris.length, lastCol).setValues(baris.map(function (b) {
    return header.map(function (h) { return b[h] === undefined ? '' : amanSel_(b[h]); });
  }));
  return baris.length;
}

// Warna status: merah / kuning / hijau
function terapkanWarna_(nama, spesifikasi) {
  const sh = sheet_(nama);
  const header = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  const baris = Math.max(sh.getMaxRows() - 1, 1);
  const aturan = [];
  spesifikasi.forEach(function (s) {
    const kol = header.indexOf(s.kolom) + 1;
    if (!kol) return;
    const rng = sh.getRange(2, kol, baris, 1);
    const buat = function (warna, teks, persis) {
      let b = SpreadsheetApp.newConditionalFormatRule().setRanges([rng]);
      b = persis ? b.whenTextEqualTo(teks) : b.whenTextContains(teks);
      return b.setBackground(warna).build();
    };
    s.merah.forEach(function (t) { aturan.push(buat('#f4c7c3', t, false)); });
    s.kuning.forEach(function (t) { aturan.push(buat('#fce8b2', t, false)); });
    s.hijau.forEach(function (t) { aturan.push(buat('#b7e1cd', t, true)); });
  });
  sh.setConditionalFormatRules(aturan);
}

function earlyWarningKarier_() {
  const kf = konfigKarier_(), hi = hariIniIso_();
  const peg = bacaTabel_('Data_Pegawai').rows.filter(function (r) { return boolSheet_(r.aktif); });
  const baris = peg.map(function (r) { return hitungKarierPegawai(r, { hariIni: hi, hariAlert: kf.hariAlert, bupDefault: kf.bupDefault }); });
  tulisUlangHasil_('Early_Warning_Karier', baris);
  const spec = ['status_kgb', 'status_kp', 'status_bup', 'status_kontrak', 'status_mutasi_rotasi'].map(function (k) {
    return { kolom: k, merah: ['TERLAMBAT', 'WAJIB ROTASI'], kuning: ['H-', 'EVALUASI', 'CEK AK'], hijau: ['AMAN'] };
  });
  terapkanWarna_('Early_Warning_Karier', spec);
  return { jumlah: baris.length, mendesak: baris.filter(adaStatusMendesak).length };
}

function rekapJPTahunan_() {
  const kf = konfigKarier_(), tahun = Number(hariIniIso_().slice(0, 4));
  const peg = bacaTabel_('Data_Pegawai').rows.filter(function (r) { return boolSheet_(r.aktif); })
    .map(function (r) { return { nip_atau_id: String(r.nip_atau_id), nama: r.nama, status_pegawai: r.status_pegawai, unit_kerja: r.unit_kerja }; });
  const h = hitungRekapJP(peg, bacaTabel_('Riwayat_Bangkom_JP').rows, { tahun: tahun, targetPns: kf.targetPns, targetPppk: kf.targetPppk });
  tulisUlangHasil_('Rekap_JP_Tahunan', h.baris);
  terapkanWarna_('Rekap_JP_Tahunan', [{ kolom: 'status_pemenuhan_jp', merah: ['BELUM LAPOR', 'PERLU AKSELERASI'], kuning: ['DALAM PROSES'], hijau: ['TERPENUHI'] }]);
  const sh = sheet_('Rekap_JP_Tahunan'), kolPct = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].indexOf('persentase_capaian') + 1;
  if (kolPct) sh.getRange(2, kolPct, Math.max(sh.getMaxRows() - 1, 1), 1).setNumberFormat('0.0"%"');
  return { jumlah: h.baris.length, abaikan: h.abaikan, tahun: tahun };
}

// Menu: Monitoring Karier & JP > Sinkronisasi
function sinkronisasiKarierDanJP() {
  const r = denganKunci_('sinkronisasiKarierDanJP', function () {
    const ew = earlyWarningKarier_(), jp = rekapJPTahunan_();
    auditLog_('SINKRON_KARIER_JP', 'Early_Warning_Karier + Rekap_JP_Tahunan', 'pegawai=' + ew.jumlah + ', mendesak=' + ew.mendesak + ', rekap_jp=' + jp.jumlah + ' (tahun ' + jp.tahun + ')' + (jp.abaikan ? ', jp_tidak_valid_diabaikan=' + jp.abaikan : ''));
    return { ew: ew, jp: jp };
  });
  tampilPesan_('Sinkronisasi selesai.\nPegawai aktif dipantau: ' + r.ew.jumlah + '\nButir mendesak (perlu tindakan): ' + r.ew.mendesak + '\nRekap JP ' + r.jp.tahun + ': ' + r.jp.jumlah + ' pegawai' + (r.jp.abaikan ? '\nPeringatan: ' + r.jp.abaikan + ' laporan JP berisi angka tidak valid (diabaikan).' : ''));
  return r;
}

// Menu: Monitoring Karier & JP > Kirim Email Peringatan Dini
function kirimEmailPeringatanKarier() {
  const r = denganKunci_('kirimEmailPeringatanKarier', function () {
    const kf = konfigKarier_();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(kf.email)) throw new Error('email_pic_sdm belum diisi atau tidak valid di Konfigurasi_Umum.');
    earlyWarningKarier_(); // segarkan dulu supaya "sisa hari" sesuai hari ini
    const hi = hariIniIso_(), s = susunPeringatan(bacaTabel_('Early_Warning_Karier').rows, hi);
    if (!s.jumlah) { auditLog_('KIRIM_EMAIL_PERINGATAN', kf.email, 'tidak ada butir mendesak, email tidak dikirim'); return { terkirim: false, jumlah: 0 }; }
    if (MailApp.getRemainingDailyQuota() < 1) throw new Error('Kuota email harian Apps Script habis.');
    MailApp.sendEmail({ to: kf.email, subject: '[SDMA] Peringatan Dini Layanan Kepegawaian - ' + hi, htmlBody: s.html, name: 'SDMA Assistant' });
    auditLog_('KIRIM_EMAIL_PERINGATAN', kf.email, 'butir=' + s.jumlah + ', pegawai=' + s.pegawai);
    return { terkirim: true, jumlah: s.jumlah, pegawai: s.pegawai, email: kf.email };
  });
  tampilPesan_(r.terkirim ? 'Email terkirim ke ' + r.email + ' (' + r.jumlah + ' butir, ' + r.pegawai + ' pegawai).' : 'Tidak ada butir mendesak, email tidak dikirim.');
  return r;
}

// ===== Pelaporan sertifikat diklat lewat Google Form =====
function bacaJawabanForm_(e) {
  const jawab = {};
  if (e && e.range) {
    const sh = e.range.getSheet();
    if (sh.getName() === 'Riwayat_Bangkom_JP') throw new Error('Tab respons Google Form tidak boleh bernama "Riwayat_Bangkom_JP". Biarkan nama bawaan (mis. "Form Responses 1"); data akan disalin otomatis ke Riwayat_Bangkom_JP.');
    const lastCol = sh.getLastColumn();
    const head = sh.getRange(1, 1, 1, lastCol).getValues()[0], val = sh.getRange(e.range.getRow(), 1, 1, lastCol).getValues()[0];
    head.forEach(function (t, i) { if (String(t) !== '') jawab[String(t)] = val[i] instanceof Date ? Utilities.formatDate(val[i], TZ, 'yyyy-MM-dd') : val[i]; });
  }
  if (!Object.keys(jawab).length && e && e.namedValues) {
    Object.keys(e.namedValues).forEach(function (k) { const a = e.namedValues[k]; jawab[k] = Array.isArray(a) ? a[0] : a; });
  }
  if (!Object.keys(jawab).length) throw new Error('Tidak ada data respons form (fungsi ini harus dijalankan lewat trigger "On form submit").');
  return jawab;
}

// Trigger terpasang: Spreadsheet > On form submit
function onBangkomFormSubmit(e) {
  denganKunci_('onBangkomFormSubmit', function () {
    const m = petakanJawabanForm(bacaJawabanForm_(e));
    const catatan = [];
    const nip = String(m.nip_atau_id === undefined ? '' : m.nip_atau_id).trim();
    const pg = bacaTabel_('Data_Pegawai').rows.filter(function (r) { return String(r.nip_atau_id) === nip; })[0];
    if (!nip) catatan.push('NIP/ID kosong di form');
    else if (!pg) catatan.push('NIP/ID tidak ditemukan di Data_Pegawai');
    const selesai = isoKarier_(m.tanggal_selesai), mulai = isoKarier_(m.tanggal_mulai);
    let tahun = '';
    if (selesai) tahun = Number(selesai.slice(0, 4));
    else { tahun = Number(hariIniIso_().slice(0, 4)); catatan.push('tanggal_selesai kosong/tidak valid, tahun_anggaran memakai tahun berjalan'); }
    const jp = m.jumlah_jp === undefined || String(m.jumlah_jp).trim() === '' ? NaN : parseAngka(m.jumlah_jp);
    if (isNaN(jp)) catatan.push('jumlah_jp kosong/tidak valid');
    const adaIds = {};
    bacaTabel_('Riwayat_Bangkom_JP').rows.forEach(function (r) { adaIds[String(r.id_lapor)] = true; });
    let id = '';
    do { id = 'LP-' + Utilities.formatDate(new Date(), TZ, 'yyyyMMdd-HHmmss') + '-' + Math.floor(100 + Math.random() * 900); } while (adaIds[id]);
    const sudah = String(m.sudah_upload_simpatik === undefined ? '' : m.sudah_upload_simpatik).trim();
    const obj = {
      id_lapor: id, timestamp: new Date(), nip_atau_id: nip, nama: pg ? pg.nama : '', unit_kerja: pg ? pg.unit_kerja : '', status_pegawai: pg ? pg.status_pegawai : '',
      tahun_anggaran: tahun, jalur_bangkom: String(m.jalur_bangkom === undefined ? '' : m.jalur_bangkom).trim(), nama_kegiatan: String(m.nama_kegiatan === undefined ? '' : m.nama_kegiatan).trim(),
      penyelenggara: String(m.penyelenggara === undefined ? '' : m.penyelenggara).trim(), tanggal_mulai: mulai || '', tanggal_selesai: selesai || '', jumlah_jp: isNaN(jp) ? '' : jp,
      link_sertifikat_gdrive: String(m.link_sertifikat_gdrive === undefined ? '' : m.link_sertifikat_gdrive).trim(), sudah_upload_simpatik: sudah,
      status_verifikasi: 'Menunggu Verifikasi', verifikator: '', catatan_verifikasi: catatan.join('; ')
    };
    const sh = sheet_('Riwayat_Bangkom_JP');
    const header = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
    sh.getRange(sh.getLastRow() + 1, 1, 1, header.length).setValues([header.map(function (h) { return obj[h] === undefined ? '' : amanSel_(obj[h]); })]);
    auditLog_('BANGKOM_LAPOR', id, 'nip=' + nip + ', jp=' + (isNaN(jp) ? '?' : jp) + (catatan.length ? ' | ' + catatan.join('; ') : ''));
    rekapJPTahunan_();
  });
}

// Pasang trigger "On form submit" (aman dijalankan berulang)
function pasangTriggerFormBangkom() {
  const ada = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'onBangkomFormSubmit'; });
  if (ada) { tampilPesan_('Trigger form Bangkom sudah terpasang.'); return; }
  ScriptApp.newTrigger('onBangkomFormSubmit').forSpreadsheet(SpreadsheetApp.getActiveSpreadsheet()).onFormSubmit().create();
  auditLog_('PASANG_TRIGGER', 'onBangkomFormSubmit', 'on form submit');
  tampilPesan_('Trigger form Bangkom terpasang. Pastikan Google Form sudah ditautkan ke spreadsheet ini (Form > Respons > Tautkan ke Spreadsheet).');
}