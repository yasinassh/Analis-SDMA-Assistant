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

// Wrap each endpoint in an arrow function so missing symbols are caught inside try/catch.
function jalan_(fn) {
  try {
    return { ok: true, data: fn() };
  } catch (e) {
    console.error(e);
    return { ok: false, error: e && e.message ? e.message : String(e) };
  }
}

function apiMuatAwal() { return jalan_(() => muatAwal_()); }
function apiKonfig() { return jalan_(() => bacaKonfig_()); }
function apiSimpanKonfig(o) { return jalan_(() => simpanKonfig_(o)); }
function apiDaftarSatker() {
  return jalan_(() => typeof globalThis.daftarSatker_ === 'function' ? daftarSatker_() : bacaTabel_('Daftar_Satuan_Kerja').rows);
}
function apiSimpanSatker(o, mode) { return jalan_(() => simpanSatker_(o, mode)); }
function apiDaftarPejabat() {
  return jalan_(() => {
    if (typeof globalThis.daftarPejabat_ === 'function') return daftarPejabat_();
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const nama = ss.getSheetByName('Daftar_Pejabat') ? 'Daftar_Pejabat' : 'Pejabat_Penandatangan';
    return bacaTabel_(nama).rows;
  });
}
function apiSimpanPejabat(o) { return jalan_(() => simpanPejabat_(o)); }
function apiBuatTemplateContoh(jenis) { return jalan_(() => buatTemplateContoh_(jenis)); }
function apiSimpanTemplate(jenis, url) { return jalan_(() => simpanTemplate_(jenis, url)); }
function apiSetFolder(jenis, url) { return jalan_(() => setFolder_(jenis, url)); }
function apiPreviewAset(jenis) { return jalan_(() => previewAset_(jenis)); }
function apiUnggahAset(jenis, nama, mime, b64) { return jalan_(() => unggahAset_(jenis, nama, mime, b64)); }
function apiDaftarMapping() { return jalan_(() => daftarMapping_()); }
function apiSimpanMapping(rows) { return jalan_(() => simpanMapping_(rows)); }
function apiResetMapping() { return jalan_(() => resetMappingDefault_()); }

function apiDaftarPegawai() {
  return jalan_(() => typeof globalThis.daftarPegawai_ === 'function' ? daftarPegawai_() : bacaTabel_('Data_Pegawai').rows);
}
function apiSimpanPegawai(o, mode) { return jalan_(() => simpanPegawai_(o, mode)); }
function apiSetAktifPegawai(nip, aktif) { return jalan_(() => setAktifPegawai_(nip, aktif)); }
function apiPreviewImportPegawai(csv) { return jalan_(() => previewImportPegawai_(csv)); }
function apiSimpanImportPegawai(csv, mode) { return jalan_(() => simpanImportPegawai_(csv, mode)); }

function apiPeriksaUpload(jenis, opsi, nama, b64) { return jalan_(() => periksaUpload_(jenis, opsi, nama, b64)); }
function apiSimpanUpload(jenis, opsi, nama, b64, aksi, setuju) { return jalan_(() => simpanUpload_(jenis, opsi, nama, b64, aksi, setuju)); }
function apiRiwayatUpload(jenis) { return jalan_(() => riwayatUpload_(jenis)); }
function apiSimpanNonAsnManual(o) { return jalan_(() => simpanNonAsnManual_(o)); }
function apiKelengkapan(bulan, tahun) { return jalan_(() => kelengkapanBulan_(bulan, tahun)); }

function apiMuatKonteksSurat() { return jalan_(() => muatKonteksSurat_()); }
function apiPratinjauSurat(args) { return jalan_(() => pratinjauSurat_(args)); }
function apiBuatSurat(args, ids) { return jalan_(() => buatSuratBatch_(args, ids)); }
function apiBuatZip(fileIds, label) { return jalan_(() => buatZipSurat_(fileIds, label)); }
function apiUnduhBerkas(fileId) { return jalan_(() => unduhBerkas_(fileId)); }
function apiRiwayatGenerate() { return jalan_(() => riwayatGenerate_()); }
function apiRiwayatNomor() { return jalan_(() => riwayatNomor_()); }
function apiRiwayatUploadSemua() { return jalan_(() => riwayatUploadSemua_()); }
function apiVoidSurat(nomor, alasan) { return jalan_(() => voidSurat_(nomor, alasan)); }
function apiDiagnostik() { return jalan_(() => diagnostikSistem_()); }

function apiUnduhAdk(tahun, jenisPegawai, batasBulan, format) {
  return jalan_(() => unduhAdkPenghasilanLain_(tahun, jenisPegawai, batasBulan, format));
}

function apiMuatKonteksTnd() { return jalan_(() => muatKonteksTnd_()); }
function apiPratinjauNomorTnd(jenis, kodeSatker, tgl, mulai) { return jalan_(() => pratinjauNomorTnd_(jenis, kodeSatker, tgl, mulai)); }
function apiBuatTemplateTnd(jenis, jenisKop) { return jalan_(() => buatTemplateTnd_(jenis, jenisKop)); }
function apiBuatSemuaTemplateTnd() { return jalan_(() => buatSemuaTemplateTnd_()); }
function apiSimpanTemplateTnd(jenis, url) { return jalan_(() => simpanTemplateTnd_(jenis, url)); }
function apiBuatDokumenTnd(payload) { return jalan_(() => buatDokumenTnd_(payload)); }
function apiRiwayatTnd() { return jalan_(() => riwayatTnd_()); }

function apiKonteksPortal() { return jalan_(() => konteksPortal_()); }
function apiMonitoringAkJf() { return jalan_(() => monitoringAkJf_()); }
function apiPratinjauMigrasiAkUrl(url) { return jalan_(() => pratinjauMigrasiAkUrl_(url)); }
function apiPratinjauImportAkFile(namaFile, b64) { return jalan_(() => pratinjauImportAkFile_(namaFile, b64)); }
function apiSimpanMigrasiAkJf(items) { return jalan_(() => simpanMigrasiAkJf_(items)); }
function apiSimpanSatuanAkJf(payload) { return jalan_(() => simpanSatuanAkJf_(payload)); }

function apiDetailProfilPegawai(nip) { return jalan_(() => detailProfilPegawai_(nip)); }

function apiPetaJabatanDirektorat() { return jalan_(() => petaJabatanDirektorat_()); }
function apiSimpanPetaJabatanSatuan(payload) { return jalan_(() => simpanPetaJabatanSatuan_(payload)); }
function apiPratinjauImportPetaJabatan(namaFile, b64) { return jalan_(() => pratinjauImportPetaJabatan_(namaFile, b64)); }
function apiSimpanImportPetaJabatan(namaFile, b64, mode) { return jalan_(() => simpanImportPetaJabatan_(namaFile, b64, mode)); }

function apiTimKerjaSatker() { return jalan_(() => timKerjaSatker_()); }
function apiSimpanTimKerjaSatuan(payload) { return jalan_(() => simpanTimKerjaSatuan_(payload)); }
function apiSimpanAnggotaTim(payload) { return jalan_(() => simpanAnggotaTim_(payload)); }
function apiHapusAnggotaTim(idPenugasan) { return jalan_(() => hapusAnggotaTim_(idPenugasan)); }
function apiPratinjauImportTimKerja(namaFile, b64) { return jalan_(() => pratinjauImportTimKerja_(namaFile, b64)); }
function apiSimpanImportTimKerja(namaFile, b64, mode) { return jalan_(() => simpanImportTimKerja_(namaFile, b64, mode)); }

function apiKbProsedurSdm() { return jalan_(() => kbProsedurSdm_()); }

function diagnostikSistem_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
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
  return { versi: 'v3.1', masalah, info };
}

// --- Modul Knowledge Base & Simulasi Jabatan Fungsional (JF) ---
function apiKonteksModulJf() { return jalan_(function () { return getKonteksModulJf_(); }); }
function apiDataKbDanRegulasi() { return jalan_(function () { return getDataKbDanRegulasi_(); }); }
function apiMatriksJabatanSatker(kodeSatker) { return jalan_(function () { return getMatriksJabatanSatker_(kodeSatker); }); }
function apiReferensiFormasiJf(kodeSatker) { return jalan_(function () { return getReferensiFormasiJf_(kodeSatker); }); }
function apiReferensiKoefisienAk() { return jalan_(function () { return getReferensiKoefisienAk_(); }); }
function apiDaftarPegawaiJfSatker(kodeSatker) { return jalan_(function () { return getDaftarPegawaiJfSatker_(kodeSatker); }); }
function apiProyeksiAkPegawaiSatker(payload) { return jalan_(function () { return proyeksiAkPegawaiSatker_(payload); }); }
function apiSimpanReferensiJfAdmin(payload) { return jalan_(function () { return simpanReferensiJfAdmin_(payload); }); }