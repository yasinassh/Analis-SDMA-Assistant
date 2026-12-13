// Jalankan fungsi ini dari toolbar editor Apps Script untuk verifikasi menyeluruh sebelum deploy.
function jalankanSemuaTestWeb() {
  const hasil = [
    testDoGetHtml_(),
    testKetersediaanFungsi_(),
    testSmokeEndpointReadOnly_()
  ];
  const gagal = hasil.filter(r => !r.ok);
  Logger.log(hasil.map(r => (r.ok ? 'PASS' : 'FAIL') + ' | ' + r.nama + ': ' + r.detail).join('\n'));
  if (gagal.length) throw new Error(gagal.length + ' grup pengujian gagal. Periksa Execution log.');
  Logger.log('SEMUA PENGUJIAN WEB.GS LULUS.');
}

function testDoGetHtml_() {
  const out = doGet();
  const konten = out && typeof out.getContent === 'function' ? out.getContent() : '';
  const ok = konten.indexOf('SDMA Assistant') >= 0 && out.getTitle() === 'SDMA Assistant';
  return {
    nama: 'doGet()',
    ok,
    detail: ok ? 'Index.html termuat (' + konten.length + ' karakter)' : 'HtmlOutput tidak sesuai'
  };
}

function testKetersediaanFungsi_() {
  const internalWajib = [
    'muatAwal_', 'bacaKonfig_', 'simpanKonfig_', 'simpanSatker_', 'simpanPejabat_',
    'buatTemplateContoh_', 'simpanTemplate_', 'setFolder_', 'previewAset_', 'unggahAset_',
    'daftarMapping_', 'simpanMapping_', 'resetMappingDefault_',
    'simpanPegawai_', 'setAktifPegawai_', 'previewImportPegawai_', 'simpanImportPegawai_',
    'periksaUpload_', 'simpanUpload_', 'riwayatUpload_', 'simpanNonAsnManual_', 'kelengkapanBulan_',
    'muatKonteksSurat_', 'pratinjauSurat_', 'buatSuratBatch_', 'buatZipSurat_', 'unduhBerkas_',
    'riwayatGenerate_', 'riwayatNomor_', 'riwayatUploadSemua_', 'voidSurat_', 'diagnostikSistem_',
    'unduhAdkPenghasilanLain_', 'muatKonteksTnd_', 'pratinjauNomorTnd_', 'buatTemplateTnd_',
    'buatSemuaTemplateTnd_', 'simpanTemplateTnd_', 'buatDokumenTnd_', 'riwayatTnd_',
    'konteksPortal_', 'monitoringAkJf_', 'pratinjauMigrasiAkUrl_', 'pratinjauImportAkFile_',
    'simpanMigrasiAkJf_', 'simpanSatuanAkJf_', 'detailProfilPegawai_', 'petaJabatanDirektorat_',
    'simpanPetaJabatanSatuan_', 'pratinjauImportPetaJabatan_', 'simpanImportPetaJabatan_',
    'timKerjaSatker_', 'simpanTimKerjaSatuan_', 'simpanAnggotaTim_', 'hapusAnggotaTim_',
    'pratinjauImportTimKerja_', 'simpanImportTimKerja_', 'kbProsedurSdm_'
  ];
  const hilang = internalWajib.filter(n => typeof globalThis[n] !== 'function');
  return {
    nama: 'Ketersediaan ' + internalWajib.length + ' fungsi internal',
    ok: hilang.length === 0,
    detail: hilang.length ? 'Tidak ditemukan: ' + hilang.join(', ') : 'Semua simbol cocok'
  };
}

function testSmokeEndpointReadOnly_() {
  const now = new Date();
  const bln = now.getMonth() || 12;
  const thn = now.getMonth() ? now.getFullYear() : now.getFullYear() - 1;

  const kasus = [
    ['apiKonteksPortal', () => apiKonteksPortal()],
    ['apiMuatAwal', () => apiMuatAwal()],
    ['apiKonfig', () => apiKonfig()],
    ['apiDaftarSatker', () => apiDaftarSatker()],
    ['apiDaftarPejabat', () => apiDaftarPejabat()],
    ['apiDaftarPegawai', () => apiDaftarPegawai()],
    ['apiDaftarMapping', () => apiDaftarMapping()],
    ['apiKelengkapan', () => apiKelengkapan(bln, thn)],
    ['apiMuatKonteksSurat', () => apiMuatKonteksSurat()],
    ['apiMuatKonteksTnd', () => apiMuatKonteksTnd()],
    ['apiMonitoringAkJf', () => apiMonitoringAkJf()],
    ['apiPetaJabatanDirektorat', () => apiPetaJabatanDirektorat()],
    ['apiTimKerjaSatker', () => apiTimKerjaSatker()],
    ['apiKbProsedurSdm', () => apiKbProsedurSdm()],
    ['apiDiagnostik', () => apiDiagnostik()]
  ];

  const gagal = [];
  kasus.forEach(([nama, fn]) => {
    const res = fn();
    if (!res || res.ok !== true) {
      gagal.push(nama + ' -> ' + (res && res.error ? res.error : 'respons tidak valid'));
    }
  });

  return {
    nama: 'Smoke test ' + kasus.length + ' endpoint read-only',
    ok: gagal.length === 0,
    detail: gagal.length ? gagal.join(' | ') : 'Semua mengembalikan { ok: true }'
  };
}

/**
 * 1. Jalankan SEKALI dari editor Apps Script untuk menggeser bulan di UangMakan_Normalized
 *    mengikuti tanggal bayar (kolom 'tgl') dari Raw_UangMakan_PNS & Raw_UangMakan_PPPK.
 */
function perbaikiBulanBayarUangMakanExisting() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const tglMap = {}; // key: "uploadId|nip" -> { bulanBayar, tahunBayar }

  // Baca tanggal bayar aktual dari Raw_UangMakan_PNS (upload_id=0, tgl=5, nip=7)
  // dan Raw_UangMakan_PPPK (upload_id=0, tgl=3, nip=9)
  [
    { name: 'Raw_UangMakan_PNS', idxTgl: 5, idxNip: 7 },
    { name: 'Raw_UangMakan_PPPK', idxTgl: 3, idxNip: 9 }
  ].forEach(cfg => {
    const sh = ss.getSheetByName(cfg.name);
    if (!sh || sh.getLastRow() < 2) return;
    sh.getDataRange().getValues().slice(1).forEach(r => {
      const uid = String(r[0] || '').trim();
      const nip = String(r[cfg.idxNip] || '').trim();
      const d = parseTanggalGajiWeb_(r[cfg.idxTgl]);
      if (uid && nip && d) {
        tglMap[`${uid}|${nip}`] = { bulan: d.getMonth() + 1, tahun: d.getFullYear() };
      }
    });
  });

  const normSh = ss.getSheetByName('UangMakan_Normalized');
  if (!normSh || normSh.getLastRow() < 2) return;
  const range = normSh.getDataRange();
  const vals = range.getValues();

  // UangMakan_Normalized: upload_id=0, status_data=1, id_pegawai=2, bulan=4, tahun=5
  for (let i = 1; i < vals.length; i++) {
    const key = `${String(vals[i][0]).trim()}|${String(vals[i][2]).trim()}`;
    if (tglMap[key]) {
      vals[i][4] = tglMap[key].bulan; // Geser bulan ke bulan tanggal bayar (mis. 1 -> 2)
      vals[i][5] = tglMap[key].tahun;
    }
  }
  range.setValues(vals);
  SpreadsheetApp.flush();
}

/**
 * 2. Panggil fungsi ini di dalam skrip upload Uang Makan saat memetakan bulan & tahun.
 *    Mengambil bulan & tahun dari kolom 'tgl' (misal "05/02/2026" -> bulan: 2, tahun: 2026).
 */
function getPeriodeBayarUangMakan_(tglRaw, blnFallback, thnFallback) {
  const d = parseTanggalGajiWeb_(tglRaw);
  if (d) return { bulan: d.getMonth() + 1, tahun: d.getFullYear() };
  // Fallback jika kolom tgl kosong: geser +1 kecuali Desember (12) tetap Desember
  const bln = Number(blnFallback);
  const thn = Number(thnFallback);
  return bln === 12 ? { bulan: 12, tahun: thn } : { bulan: bln + 1, tahun: thn };
}

function parseTanggalGajiWeb_(val) {
  if (val instanceof Date && !isNaN(val)) return val;
  const m = String(val || '').trim().match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  return m ? new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1])) : null;
}