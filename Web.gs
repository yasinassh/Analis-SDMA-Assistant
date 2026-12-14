// Penanda versi untuk pemeriksa file di Beranda (Paket 8). Naikkan bila file ini diganti di paket berikutnya.
var VERSI_BERKAS_WEB = 8;

function paksaIzinDocs() {
  const d = DocumentApp.create('TEMP_CEK_IZIN');
  DriveApp.getFileById(d.getId()).setTrashed(true);
  Logger.log('Izin Google Docs berhasil disetujui.');
}

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('SDMA Assistant')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

// Semua endpoint lewat jalan_(nama, fn) -> jalankanApi_ (Fondasi.gs): error tercatat di Audit_Log.
// Bentuk lama jalan_(fn) tetap didukung.
function jalan_(nama, fn, opsi) {
  if (typeof nama === 'function') { opsi = fn; fn = nama; nama = 'api?'; }
  return jalankanApi_(nama, fn, opsi);
}

function apiMuatAwal() { return jalan_('apiMuatAwal', () => muatAwal_()); }
function apiKonfig() { return jalan_('apiKonfig', () => bacaKonfig_()); }
function apiSimpanKonfig(o) { return jalan_('apiSimpanKonfig', () => simpanKonfig_(o)); }
function apiDaftarSatker() {
  return jalan_('apiDaftarSatker', () => typeof globalThis.daftarSatker_ === 'function' ? daftarSatker_() : bacaTabel_('Daftar_Satuan_Kerja').rows);
}
function apiSimpanSatker(o, mode) { return jalan_('apiSimpanSatker', () => simpanSatker_(o, mode)); }
function apiDaftarPejabat() {
  return jalan_('apiDaftarPejabat', () => {
    if (typeof globalThis.daftarPejabat_ === 'function') return daftarPejabat_();
    const ss = getDb_();
    const nama = ss.getSheetByName('Daftar_Pejabat') ? 'Daftar_Pejabat' : 'Pejabat_Penandatangan';
    return bacaTabel_(nama).rows;
  });
}
function apiSimpanPejabat(o) { return jalan_('apiSimpanPejabat', () => simpanPejabat_(o)); }
function apiBuatTemplateContoh(jenis) { return jalan_('apiBuatTemplateContoh', () => buatTemplateContoh_(jenis)); }
function apiSimpanTemplate(jenis, url) { return jalan_('apiSimpanTemplate', () => simpanTemplate_(jenis, url)); }
function apiSetFolder(jenis, url) { return jalan_('apiSetFolder', () => setFolder_(jenis, url)); }
function apiPreviewAset(jenis) { return jalan_('apiPreviewAset', () => previewAset_(jenis)); }
function apiUnggahAset(jenis, nama, mime, b64) { return jalan_('apiUnggahAset', () => unggahAset_(jenis, nama, mime, b64)); }
function apiDaftarMapping() { return jalan_('apiDaftarMapping', () => daftarMapping_()); }
function apiSimpanMapping(rows) { return jalan_('apiSimpanMapping', () => simpanMapping_(rows)); }
function apiResetMapping() { return jalan_('apiResetMapping', () => resetMappingDefault_()); }

function apiDaftarPegawai() {
  return jalan_('apiDaftarPegawai', () => typeof globalThis.daftarPegawai_ === 'function' ? daftarPegawai_() : bacaTabel_('Data_Pegawai').rows);
}
function apiSimpanPegawai(o, mode) { return jalan_('apiSimpanPegawai', () => simpanPegawai_(o, mode)); }
function apiSetAktifPegawai(nip, aktif) { return jalan_('apiSetAktifPegawai', () => setAktifPegawai_(nip, aktif)); }
function apiPreviewImportPegawai(csv, jenis) { return jalan_('apiPreviewImportPegawai', () => previewImportPegawai_(csv, jenis)); }
function apiSimpanImportPegawai(csv, mode, jenis) { return jalan_('apiSimpanImportPegawai', () => simpanImportPegawai_(csv, mode, jenis)); }

function apiPeriksaUpload(jenis, opsi, nama, b64) { return jalan_('apiPeriksaUpload', () => periksaUpload_(jenis, opsi, nama, b64)); }
function apiSimpanUpload(jenis, opsi, nama, b64, aksi, setuju) { return jalan_('apiSimpanUpload', () => simpanUpload_(jenis, opsi, nama, b64, aksi, setuju)); }
function apiRiwayatUpload(jenis) { return jalan_('apiRiwayatUpload', () => riwayatUpload_(jenis)); }
function apiSimpanNonAsnManual(o) { return jalan_('apiSimpanNonAsnManual', () => simpanNonAsnManual_(o)); }
function apiKelengkapan(bulan, tahun) { return jalan_('apiKelengkapan', () => kelengkapanBulan_(bulan, tahun)); }

function apiMuatKonteksSurat() { return jalan_('apiMuatKonteksSurat', () => muatKonteksSurat_()); }
function apiPratinjauSurat(args) { return jalan_('apiPratinjauSurat', () => pratinjauSurat_(args)); }
function apiBuatSurat(args, ids) { return jalan_('apiBuatSurat', () => buatSuratBatch_(args, ids)); }
function apiBuatZip(fileIds, label) { return jalan_('apiBuatZip', () => buatZipSurat_(fileIds, label)); }
function apiUnduhBerkas(fileId) { return jalan_('apiUnduhBerkas', () => unduhBerkas_(fileId)); }
function apiRiwayatGenerate() { return jalan_('apiRiwayatGenerate', () => riwayatGenerate_()); }
function apiRiwayatNomor() { return jalan_('apiRiwayatNomor', () => riwayatNomor_()); }
function apiRiwayatUploadSemua() { return jalan_('apiRiwayatUploadSemua', () => riwayatUploadSemua_()); }
function apiVoidSurat(nomor, alasan) { return jalan_('apiVoidSurat', () => voidSurat_(nomor, alasan)); }
function apiDiagnostik() { return jalan_('apiDiagnostik', () => diagnostikSistem_()); }

function apiUnduhAdk(tahun, jenisPegawai, batasBulan, format) {
  return jalan_('apiUnduhAdk', () => unduhAdkPenghasilanLain_(tahun, jenisPegawai, batasBulan, format));
}

function apiMuatKonteksTnd() { return jalan_('apiMuatKonteksTnd', () => muatKonteksTnd_()); }
function apiPratinjauNomorTnd(jenis, kodeSatker, tgl, mulai) { return jalan_('apiPratinjauNomorTnd', () => pratinjauNomorTnd_(jenis, kodeSatker, tgl, mulai)); }
function apiBuatTemplateTnd(jenis, jenisKop) { return jalan_('apiBuatTemplateTnd', () => buatTemplateTnd_(jenis, jenisKop)); }
function apiBuatSemuaTemplateTnd() { return jalan_('apiBuatSemuaTemplateTnd', () => buatSemuaTemplateTnd_()); }
function apiSimpanTemplateTnd(jenis, url) { return jalan_('apiSimpanTemplateTnd', () => simpanTemplateTnd_(jenis, url)); }
function apiBuatDokumenTnd(payload) { return jalan_('apiBuatDokumenTnd', () => buatDokumenTnd_(payload)); }
function apiRiwayatTnd() { return jalan_('apiRiwayatTnd', () => riwayatTnd_()); }

function apiKonteksPortal() { return jalan_('apiKonteksPortal', () => konteksPortal_()); }
function apiMonitoringAkJf() { return jalan_('apiMonitoringAkJf', () => monitoringAkJf_()); }
function apiPratinjauMigrasiAkUrl(url) { return jalan_('apiPratinjauMigrasiAkUrl', () => pratinjauMigrasiAkUrl_(url)); }
function apiPratinjauImportAkFile(namaFile, b64) { return jalan_('apiPratinjauImportAkFile', () => pratinjauImportAkFile_(namaFile, b64)); }
function apiSimpanMigrasiAkJf(items) { return jalan_('apiSimpanMigrasiAkJf', () => simpanMigrasiAkJf_(items)); }
function apiSimpanSatuanAkJf(payload) { return jalan_('apiSimpanSatuanAkJf', () => simpanSatuanAkJf_(payload)); }

function apiDetailProfilPegawai(nip) { return jalan_('apiDetailProfilPegawai', () => detailProfilPegawai_(nip)); }

function apiPetaJabatanDirektorat() { return jalan_('apiPetaJabatanDirektorat', () => petaJabatanDirektorat_()); }
function apiSimpanPetaJabatanSatuan(payload) { return jalan_('apiSimpanPetaJabatanSatuan', () => simpanPetaJabatanSatuan_(payload)); }
function apiPratinjauImportPetaJabatan(namaFile, b64) { return jalan_('apiPratinjauImportPetaJabatan', () => pratinjauImportPetaJabatan_(namaFile, b64)); }
function apiSimpanImportPetaJabatan(namaFile, b64, mode) { return jalan_('apiSimpanImportPetaJabatan', () => simpanImportPetaJabatan_(namaFile, b64, mode)); }

function apiTimKerjaSatker() { return jalan_('apiTimKerjaSatker', () => timKerjaSatker_()); }
function apiSimpanTimKerjaSatuan(payload) { return jalan_('apiSimpanTimKerjaSatuan', () => simpanTimKerjaSatuan_(payload)); }
function apiSimpanAnggotaTim(payload) { return jalan_('apiSimpanAnggotaTim', () => simpanAnggotaTim_(payload)); }
function apiHapusAnggotaTim(idPenugasan) { return jalan_('apiHapusAnggotaTim', () => hapusAnggotaTim_(idPenugasan)); }
function apiPratinjauImportTimKerja(namaFile, b64) { return jalan_('apiPratinjauImportTimKerja', () => pratinjauImportTimKerja_(namaFile, b64)); }
function apiSimpanImportTimKerja(namaFile, b64, mode) { return jalan_('apiSimpanImportTimKerja', () => simpanImportTimKerja_(namaFile, b64, mode)); }

function apiKbProsedurSdm() { return jalan_('apiKbProsedurSdm', () => kbProsedurSdm_()); }

// Langkah 0 Fondasi (F5)
function apiKesehatanSistem(hari) { return jalan_('apiKesehatanSistem', () => kesehatanSistem_(hari)); }
function apiBeranda() { return jalan_('apiBeranda', () => beranda_()); }
function apiDashboard() { return jalan_('apiDashboard', () => dashboard_()); }
function apiDaftarLayanan() { return jalan_('apiDaftarLayanan', () => daftarLayanan_()); }
function apiDaftarPaguMak(tahun) { return jalan_('apiDaftarPaguMak', () => daftarPaguMak_(tahun)); }
function apiSimpanPaguMak(tahun, baris) { return jalan_('apiSimpanPaguMak', () => simpanPaguMak_(tahun, baris)); }
function apiSimpanLayanan(o) { return jalan_('apiSimpanLayanan', () => simpanLayanan_(o)); }
function apiLinimasaPegawai(nip) { return jalan_('apiLinimasaPegawai', () => linimasaPegawai_(nip)); }
// apiCatatGalatKlien ada di Fondasi.gs (sengaja tidak lewat jalan_ agar gagal log tidak memicu log lagi).

function diagnostikSistem_() {
  const ss = getDb_();
  const masalah = [];
  const info = [];
  const tabWajib = [
    'Data_Pegawai', 'Daftar_Satuan_Kerja', 'Konfigurasi_Umum',
    'Master_Peta_Jabatan', 'Master_Tim_Kerja', 'Anggota_Tim_Kerja', 'KB_Prosedur_SDM'
  ];
  tabWajib.forEach(t => {
    if (!ss.getSheetByName(t)) masalah.push('Tab belum ada: ' + t + ' (jalankan Setup awal sistem)');
  });
  const k = typeof globalThis.bacaKonfig_ === 'function' ? bacaKonfig_() : {};
  if (!k.folder_output_id) info.push('Folder output PDF belum diatur.');
  if (!k.template_asn_id) info.push('Template surat penghasilan ASN belum diatur.');
  if (!k.email_pic_sdm && !k.admin_sdm_emails) info.push('Email Admin SDMO belum diisi di Konfigurasi_Umum.');
  return { versi: VERSI_APP, env: getEnv_(), masalah, info };
}

// --- Modul Knowledge Base & Simulasi Jabatan Fungsional (JF) ---
function apiKonteksModulJf() { return jalan_('apiKonteksModulJf', function () { return getKonteksModulJf_(); }); }
function apiDataKbDanRegulasi() { return jalan_('apiDataKbDanRegulasi', function () { return getDataKbDanRegulasi_(); }); }
function apiMatriksJabatanSatker(kodeSatker) { return jalan_('apiMatriksJabatanSatker', function () { return getMatriksJabatanSatker_(kodeSatker); }); }
function apiReferensiFormasiJf(kodeSatker) { return jalan_('apiReferensiFormasiJf', function () { return getReferensiFormasiJf_(kodeSatker); }); }
function apiReferensiKoefisienAk() { return jalan_('apiReferensiKoefisienAk', function () { return getReferensiKoefisienAk_(); }); }
function apiDaftarPegawaiJfSatker(kodeSatker) { return jalan_('apiDaftarPegawaiJfSatker', function () { return getDaftarPegawaiJfSatker_(kodeSatker); }); }
function apiProyeksiAkPegawaiSatker(payload) { return jalan_('apiProyeksiAkPegawaiSatker', function () { return proyeksiAkPegawaiSatker_(payload); }); }
function apiSimpanReferensiJfAdmin(payload) { return jalan_('apiSimpanReferensiJfAdmin', function () { return simpanReferensiJfAdmin_(payload); }); }

// ===== Paket 8: versi file server =====
// Beranda membandingkan hasil ini dengan daftar file Paket 8 lalu menyebut file yang belum diganti.
function apiVersiBerkas() { return jalan_('apiVersiBerkas', () => versiBerkas_()); }
function versiBerkas_() {
  const v = function (nama) { try { return Number(globalThis[nama]) || 0; } catch (e) { return 0; } };
  return {
    paket: 8,
    berkas: {
      'Web.gs': VERSI_BERKAS_WEB,
      'Beranda.gs': v('VERSI_BERKAS_BERANDA'),
      'Config.gs': v('VERSI_BERKAS_CONFIG'),
      'Dashboard.gs': v('VERSI_BERKAS_DASHBOARD'),
      'DashboardHitung.gs': v('VERSI_BERKAS_DASHBOARDHITUNG'),
      'Data.gs': v('VERSI_BERKAS_DATA'),
      'Fondasi.gs': v('VERSI_BERKAS_FONDASI'),
      'JfSimulasi.gs': v('VERSI_BERKAS_JFSIMULASI'),
      'PortalData.gs': v('VERSI_BERKAS_PORTALDATA'),
      'Util.gs': v('VERSI_BERKAS_UTIL')
    }
  };
}
function apiSimpanPeraturan(row) { return jalan_('apiSimpanPeraturan', () => simpanPeraturan_(row)); }
