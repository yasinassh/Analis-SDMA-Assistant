/**
 * Modul Impor Massal Spreadsheet Bulanan (Opsi C) untuk Analis SDMA Assistant.
 * Membaca tab Gaji Pokok (A:AX), Tukin, Uang Makan PNS, dan Uang Makan PPPK
 * lalu menormalisasi ke Raw_*, *_Normalized, Data_Pegawai, Riwayat_Upload, dan Audit_Log.
 */

// function onOpen() {
//   tambahMenuImportBulanan(SpreadsheetApp.getUi());
// }

function tambahMenuImportBulanan(ui) {
  (ui || SpreadsheetApp.getUi())
    .createMenu('Import Bulanan (Opsi C)')
    .addItem('1. Impor Spreadsheet Bulanan (URL / ID)', 'bukaDialogImportBulanan')
    .addSeparator()
    .addItem('2. Cek Schema & Parser (Dry Run)', 'testImportBulananSchema')
    .addItem('3. Bersihkan Data Uang Makan Nyaru (PNS/PPPK)', 'bersihkanDataNyaruUangMakan')
    .addToUi();
}

function bukaDialogImportBulanan() {
  const html = HtmlService.createHtmlOutput(`
    <style>
      body { font-family: Arial, sans-serif; font-size: 13px; color: #1f2937; padding: 12px; }
      label { display: block; font-weight: bold; margin-top: 10px; margin-bottom: 4px; }
      input, select { width: 100%; box-sizing: border-box; padding: 7px; border: 1px solid #cbd5e1; border-radius: 4px; }
      .hint { font-size: 11px; color: #64748b; margin-top: 3px; }
      button { margin-top: 16px; width: 100%; padding: 9px; background: #1d4ed8; color: #fff; border: none; border-radius: 4px; font-weight: bold; cursor: pointer; }
      button:disabled { background: #94a3b8; }
      #status { margin-top: 10px; font-size: 12px; white-space: pre-wrap; }
    </style>
    <div>
      <label>URL atau ID Spreadsheet Sumber Bulanan</label>
      <input id="srcUrl" type="text" placeholder="Tempel link Google Sheets bulanan..." />
      <div class="hint">Pastikan file sumber sudah dalam format Google Sheets (bukan .xlsx mentah).</div>

      <label>Label Batch</label>
      <select id="labelBatch">
        <option value="Reguler" selected>Reguler</option>
        <option value="Susulan">Susulan / Kekurangan</option>
        <option value="THR">THR</option>
        <option value="Gaji ke-13">Gaji ke-13</option>
      </select>

      <label>Penanganan Periode yang Sudah Ada</label>
      <select id="modeDuplikat">
        <option value="TIMPA" selected>Timpa Data Lama pada Bulan/Tahun & Batch yang Sama</option>
        <option value="TAMBAH">Tambahkan Tanpa Menimpa (Susulan/Terpisah)</option>
      </select>

      <button id="btnRun" onclick="jalankan()">Proses Impor Semua Tab</button>
      <div id="status"></div>
    </div>
    <script>
      function jalankan() {
        const url = document.getElementById('srcUrl').value.trim();
        if (!url) { alert('Masukkan URL atau ID Spreadsheet sumber.'); return; }
        const btn = document.getElementById('btnRun');
        const st = document.getElementById('status');
        btn.disabled = true;
        st.textContent = 'Membaca & menormalisasi data...';
        google.script.run
          .withSuccessHandler(res => {
            btn.disabled = false;
            st.textContent = res.message;
          })
          .withFailureHandler(err => {
            btn.disabled = false;
            st.textContent = 'Gagal: ' + err.message;
          })
          .prosesImportSpreadsheetBulanan({
            sourceUrlOrId: url,
            labelBatch: document.getElementById('labelBatch').value,
            modeDuplikat: document.getElementById('modeDuplikat').value
          });
      }
    </script>
  `).setWidth(430).setHeight(330);
  SpreadsheetApp.getUi().showModalDialog(html, 'Impor Data Gaji, Tukin & Uang Makan');
}

function prosesImportSpreadsheetBulanan(params) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);

  try {
    const srcId = extractSpreadsheetId_(params.sourceUrlOrId);
    const srcSs = SpreadsheetApp.openById(srcId);
    const srcName = srcSs.getName();
    const targetSs = SpreadsheetApp.getActiveSpreadsheet();
    const userEmail = Session.getActiveUser().getEmail() || 'admin@instansi.go.id';
    const labelBatch = params.labelBatch || 'Reguler';
    const modeDuplikat = params.modeDuplikat || 'TIMPA';
    const stamp = Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyyMMdd-HHmmss');

    const pegSyncMap = {};
    const riwayatRows = [];
    const ringkasan = [];

    // 1. Proses Tab Gaji Pokok (hanya kolom A:AX / indeks 0..49)
    const shGajiSrc = findSheetByKeywords_(srcSs, ['gaji pokok', 'gaji']);
    if (shGajiSrc) {
      const resGaji = importGajiPokok_(shGajiSrc, targetSs, `UP-${stamp}-gaji`, labelBatch, modeDuplikat, pegSyncMap);
      if (resGaji.total > 0) {
        riwayatRows.push([
          `UP-${stamp}-gaji`, new Date(), userEmail, 'Data Gaji', labelBatch, srcName,
          resGaji.bulan, resGaji.tahun, resGaji.total, resGaji.total, 0, modeDuplikat.toLowerCase(), 'SELESAI'
        ]);
        ringkasan.push(`• Gaji Pokok (${resGaji.bulan}/${resGaji.tahun}): ${resGaji.total} baris (PNS: ${resGaji.pns}, PPPK: ${resGaji.pppk})`);
      }
    }

    // 2. Proses Tab Tukin (periode kinerja dari bulan_awal/tahun_awal; bulan bayar dari bulan_awal+1)
    const shTukinSrc = findSheetByKeywords_(srcSs, ['tukin']);
    if (shTukinSrc) {
      const resTukin = importTukin_(shTukinSrc, targetSs, `UP-${stamp}-tukin`, labelBatch, modeDuplikat, pegSyncMap);
      if (resTukin.total > 0) {
        riwayatRows.push([
          `UP-${stamp}-tukin`, new Date(), userEmail, 'Data Tukin', labelBatch, srcName,
          resTukin.bulanBayar, resTukin.tahunBayar, resTukin.total, resTukin.total, 0, modeDuplikat.toLowerCase(), 'SELESAI'
        ]);
        ringkasan.push(`• Tukin (Kinerja ${resTukin.bulanKinerja}/${resTukin.tahunKinerja}, Bayar ${resTukin.bulanBayar}/${resTukin.tahunBayar}): ${resTukin.total} baris`);
      }
    }

    // 3. Proses Tab Uang Makan PNS & PPPK secara terpisah dan anti-tertukar
    const { shPns: shUmPnsSrc, shPppk: shUmPppkSrc } = findUangMakanSheets_(srcSs);
    const resUm = importUangMakan_(shUmPnsSrc, shUmPppkSrc, targetSs, `UP-${stamp}-makan`, labelBatch, modeDuplikat, pegSyncMap);
    if (resUm.total > 0) {
      const blnInfo = resUm.bulanPns || resUm.bulanPppk;
      const thnInfo = resUm.tahunPns || resUm.tahunPppk;
      riwayatRows.push([
        `UP-${stamp}-makan`, new Date(), userEmail, 'Uang Makan', labelBatch, srcName,
        blnInfo, thnInfo, resUm.total, resUm.total, 0, modeDuplikat.toLowerCase(), 'SELESAI'
      ]);
      ringkasan.push(`• Uang Makan (${blnInfo}/${thnInfo}): ${resUm.total} baris (PNS: ${resUm.pns}, PPPK: ${resUm.pppk})`);
    }

    // 4. Sinkronisasi otomatis pegawai baru ke Data_Pegawai
    const pegBaruCount = syncDataPegawai_(targetSs, pegSyncMap);
    if (pegBaruCount > 0) {
      ringkasan.push(`• Master Data_Pegawai: ${pegBaruCount} NIP baru ditambahkan otomatis`);
    }

    // 5. Catat ke Riwayat_Upload & Audit_Log secara batch
    if (riwayatRows.length > 0) {
      appendRowsBatch_(targetSs.getSheetByName('Riwayat_Upload'), riwayatRows);
      appendRowsBatch_(targetSs.getSheetByName('Audit_Log'), [[
        new Date(), userEmail, 'IMPORT_BULANAN', srcName, ringkasan.join(' | ')
      ]]);
    }

    return {
      ok: true,
      message: ringkasan.length > 0
        ? `Impor selesai dari "${srcName}":\n${ringkasan.join('\n')}`
        : 'Tidak ada baris data valid yang ditemukan pada tab sumber.'
    };
  } finally {
    lock.releaseLock();
  }
}

function importGajiPokok_(shSrc, targetSs, uploadId, labelBatch, modeDuplikat, pegSyncMap) {
  const lastRow = shSrc.getLastRow();
  if (lastRow < 2) return { total: 0 };

  const maxCols = Math.min(shSrc.getLastColumn(), 50);
  const rows = shSrc.getRange(2, 1, lastRow - 1, maxCols).getValues();

  const rawOut = [];
  const normOut = [];
  let isBlokPppk = false;
  let seenPns = false;
  let countPns = 0;
  let countPppk = 0;
  let refBulan = 0;
  let refTahun = 0;

  rows.forEach((r, idx) => {
    const kdsatker = String(r[0] || '').trim();
    const nip = String(r[7] || '').replace(/\D/g, '');

    if (!nip || kdsatker.toLowerCase() === 'kdsatker') {
      if (seenPns && !nip) isBlokPppk = true;
      return;
    }

    const kdgol = String(r[10] || '').trim();
    const statusPeg = deteksiStatusAsn_(nip, kdgol, isBlokPppk ? 'PPPK' : 'PNS');
    if (statusPeg === 'PNS') seenPns = true;
    if (statusPeg === 'PPPK') countPppk++; else countPns++;

    const bulan = parseNumID_(r[3]);
    const tahun = parseNumID_(r[4]);
    if (!refBulan && bulan) { refBulan = bulan; refTahun = tahun; }

    const nogaji = String(r[5] || '').trim();
    const nmpeg = String(r[8] || '').trim();
    const npwp = String(r[11] || '').trim();
    const nmBank = String(r[13] || '').trim();
    const rekening = String(r[14] || '').trim();

    const clean50 = Array.from({ length: 50 }, (_, c) => (c >= 21 && c <= 42) || c === 48 || c === 49 ? parseNumID_(r[c]) : (r[c] ?? ''));
    clean50[0] = kdsatker;
    clean50[3] = bulan;
    clean50[4] = tahun;
    clean50[5] = nogaji;
    clean50[7] = nip;
    clean50[8] = nmpeg;
    clean50[11] = npwp;
    clean50[14] = rekening;

    rawOut.push([uploadId, idx + 2, ...clean50]);

    const komponenNominal = clean50.slice(21, 43);
    normOut.push([
      uploadId, 'AKTIF', nip, nmpeg, statusPeg, bulan, tahun, kdsatker, nogaji, labelBatch,
      ...komponenNominal, clean50[48], clean50[49]
    ]);

    pegSyncMap[nip] = { nip, nama: nmpeg, status: statusPeg, kdsatker, kdgol, npwp, rekening, nama_bank: nmBank };
  });

  if (rawOut.length === 0) return { total: 0 };

  const shRaw = targetSs.getSheetByName('Raw_Gaji');
  const shNorm = targetSs.getSheetByName('Gaji_Normalized');
  if (modeDuplikat === 'TIMPA') {
    hapusPeriodeSama_(shRaw, 5, 6, refBulan, refTahun);
    hapusPeriodeSamaNormalized_(shNorm, 5, 6, 9, refBulan, refTahun, labelBatch);
  }

  appendRowsBatch_(shRaw, rawOut, [3, 8, 10, 14, 17]);
  appendRowsBatch_(shNorm, normOut, [3, 8, 9]);
  return { total: rawOut.length, pns: countPns, pppk: countPppk, bulan: refBulan, tahun: refTahun };
}

function importTukin_(shSrc, targetSs, uploadId, labelBatch, modeDuplikat, pegSyncMap) {
  const lastRow = shSrc.getLastRow();
  if (lastRow < 2) return { total: 0 };

  const maxCols = Math.min(shSrc.getLastColumn(), 28);
  const rows = shSrc.getRange(2, 1, lastRow - 1, maxCols).getValues();

  const rawOut = [];
  const normOut = [];
  let refBlnKinerja = 0;
  let refThnKinerja = 0;
  let refBlnBayar = 0;
  let refThnBayar = 0;

  rows.forEach((r, idx) => {
    const nip = String(r[4] || '').replace(/\D/g, '');
    if (!nip || String(r[0]).toLowerCase() === 'id_tukin') return;

    const kdsatker = String(r[3] || '').trim();
    const nmpeg = String(r[5] || '').trim();
    const jnsPegKode = String(r[6] || '').trim();
    const fallbackStatus = jnsPegKode === '2' ? 'PPPK' : 'PNS';
    const statusPeg = (pegSyncMap[nip] && pegSyncMap[nip].status) || deteksiStatusAsn_(nip, '', fallbackStatus);
    const noTukin = String(r[2] || '').trim();

    const blnAwal = parseNumID_(r[21]);
    const thnAwal = parseNumID_(r[22]);
    const blnAkhir = parseNumID_(r[23]) || blnAwal;
    const thnAkhir = parseNumID_(r[24]) || thnAwal;
    const kaliBayar = parseNumID_(r[25]) || 1;

    const blnBayar = blnAwal === 12 ? 12 : (blnAwal % 12) + 1;
    const thnBayar = thnAwal;

    if (!refBlnKinerja && blnAwal) {
      refBlnKinerja = blnAwal;
      refThnKinerja = thnAwal;
      refBlnBayar = blnBayar;
      refThnBayar = thnBayar;
    }

    const kotor = parseNumID_(r[11]);
    const potongan = parseNumID_(r[12]);
    const bersih = parseNumID_(r[13]);
    const pajak = parseNumID_(r[14]);
    const tunjPajak = parseNumID_(r[15]);
    const bersih2 = parseNumID_(r[16]);

    const clean28 = Array.from({ length: 28 }, (_, c) => (c >= 11 && c <= 16) ? parseNumID_(r[c]) : (r[c] ?? ''));
    clean28[2] = noTukin;
    clean28[3] = kdsatker;
    clean28[4] = nip;
    clean28[18] = String(r[18] || '').trim();

    rawOut.push([uploadId, idx + 2, ...clean28]);
    normOut.push([
      uploadId, 'AKTIF', nip, nmpeg, statusPeg, blnBayar, thnBayar, kdsatker, noTukin,
      blnAwal, thnAwal, blnAkhir, thnAkhir, kaliBayar, labelBatch,
      kotor, potongan, bersih, pajak, tunjPajak, bersih2
    ]);

    if (!pegSyncMap[nip]) {
      pegSyncMap[nip] = {
        nip, nama: nmpeg, status: statusPeg, kdsatker, kdgol: '',
        npwp: '', rekening: String(r[18] || '').trim(), nama_bank: String(r[20] || '').trim()
      };
    }
  });

  if (rawOut.length === 0) return { total: 0 };

  const shRaw = targetSs.getSheetByName('Raw_Tukin');
  const shNorm = targetSs.getSheetByName('Tukin_Normalized');
  if (modeDuplikat === 'TIMPA') {
    hapusPeriodeSama_(shRaw, 23, 24, refBlnKinerja, refThnKinerja);
    hapusPeriodeSamaNormalized_(shNorm, 9, 10, 14, refBlnKinerja, refThnKinerja, labelBatch);
  }

  appendRowsBatch_(shRaw, rawOut, [5, 6, 7, 20, 21]);
  appendRowsBatch_(shNorm, normOut, [3, 8, 9]);
  return {
    total: rawOut.length,
    bulanKinerja: refBlnKinerja,
    tahunKinerja: refThnKinerja,
    bulanBayar: refBlnBayar,
    tahunBayar: refThnBayar
  };
}

function importUangMakan_(shPns, shPppk, targetSs, uploadId, labelBatch, modeDuplikat, pegSyncMap) {
  const rawPnsOut = [];
  const rawPppkOut = [];
  const normPnsOut = [];
  const normPppkOut = [];

  let refBlnKinerjaPns = 0, refThnKinerjaPns = 0, refBlnBayarPns = 0, refThnBayarPns = 0;
  let refBlnKinerjaPppk = 0, refThnKinerjaPppk = 0, refBlnBayarPppk = 0, refThnBayarPppk = 0;
  const docNumsPns = new Set();
  const docNumsPppk = new Set();

  // Jika ingin uang makan rutin bulan berjalan selalu masuk sebagai 'Susulan', ganti baris bawah menjadi:
  // const batchUm = labelBatch === 'Reguler' ? 'Susulan' : labelBatch;
  const batchUm = labelBatch;

  // 1. Proses Uang Makan PNS (NIP 18 digit di kolom F / indeks 5)
  if (shPns && shPns.getLastRow() >= 2 && isSheetFormatUmPns_(shPns)) {
    const maxCols = Math.min(shPns.getLastColumn(), 20);
    const rows = shPns.getRange(2, 1, shPns.getLastRow() - 1, maxCols).getValues();
    rows.forEach((r, idx) => {
      const nip = String(r[5] || '').replace(/\D/g, '');
      if (nip.length !== 18 || String(r[0]).toLowerCase() === 'kdsatker') return;

      const kdsatker = String(r[0] || '').trim();
      const blnKinerja = parseNumID_(r[1]);
      const thnKinerja = parseNumID_(r[2]);
      const { bulanBayar, tahunBayar } = hitungPeriodeBayar_(blnKinerja, thnKinerja, batchUm, 'UANG_MAKAN');

      if (!refBlnKinerjaPns && blnKinerja >= 1 && blnKinerja <= 12) {
        refBlnKinerjaPns = blnKinerja;
        refThnKinerjaPns = thnKinerja;
        refBlnBayarPns = bulanBayar;
        refThnBayarPns = tahunBayar;
      }

      const nogaji = String(r[4] || '').trim();
      if (nogaji) docNumsPns.add(nogaji);

      const nmpeg = String(r[6] || '').trim();
      const kdgol = String(r[7] || '').trim();
      const npwp = String(r[8] || '').trim();
      const nmbank = String(r[10] || '').trim();
      const norek = String(r[11] || '').trim();
      const jmlhari = parseNumID_(r[14]);
      const tarif = parseNumID_(r[15]);
      const pph = parseNumID_(r[16]);
      const kotor = parseNumID_(r[17]);
      const potongan = parseNumID_(r[18]);
      const bersih = parseNumID_(r[19]);

      const clean20 = Array.from({ length: 20 }, (_, c) => (c >= 14 && c <= 19) ? parseNumID_(r[c]) : (r[c] ?? ''));
      clean20[0] = kdsatker;
      clean20[4] = nogaji;
      clean20[5] = nip;
      clean20[8] = npwp;
      clean20[11] = norek;

      // Raw tetap menyimpan bulan kehadiran asli; Normalized menyimpan bulanBayar (N+1 / 12)
      rawPnsOut.push([uploadId, idx + 2, ...clean20]);
      normPnsOut.push([
        uploadId, 'AKTIF', nip, nmpeg, bulanBayar, tahunBayar, kdsatker, 'PNS', nogaji, batchUm,
        jmlhari, tarif, kotor, potongan, pph, bersih
      ]);

      if (!pegSyncMap[nip]) {
        pegSyncMap[nip] = { nip, nama: nmpeg, status: 'PNS', kdsatker, kdgol, npwp, rekening: norek, nama_bank: nmbank };
      }
    });
  }

  // 2. Proses Uang Makan PPPK (NIP 18 digit di kolom H / indeks 7)
  if (shPppk && shPppk.getLastRow() >= 2 && isSheetFormatUmPppk_(shPppk)) {
    const maxCols = Math.min(shPppk.getLastColumn(), 18);
    const rows = shPppk.getRange(2, 1, shPppk.getLastRow() - 1, maxCols).getValues();
    rows.forEach((r, idx) => {
      const nip = String(r[7] || '').replace(/\D/g, '');
      if (nip.length !== 18 || String(r[0]).toLowerCase() === 'nomakan') return;

      const nomakan = String(r[0] || '').trim();
      if (nomakan) docNumsPppk.add(nomakan);

      const blnKinerja = parseNumID_(r[2]);
      const thnKinerja = parseNumID_(r[3]);
      const { bulanBayar, tahunBayar } = hitungPeriodeBayar_(blnKinerja, thnKinerja, batchUm, 'UANG_MAKAN');

      if (!refBlnKinerjaPppk && blnKinerja >= 1 && blnKinerja <= 12) {
        refBlnKinerjaPppk = blnKinerja;
        refThnKinerjaPppk = thnKinerja;
        refBlnBayarPppk = bulanBayar;
        refThnBayarPppk = tahunBayar;
      }

      const kdsatker = String(r[4] || '').trim();
      const kdgol = String(r[8] || '').trim();
      const nmpeg = String(r[10] || '').trim();
      const jmlhari = parseNumID_(r[11]);
      const tarif = parseNumID_(r[12]);
      const kotor = parseNumID_(r[13]);
      const pph = parseNumID_(r[14]);
      const bersih = parseNumID_(r[15]);
      const rekening = String(r[16] || '').trim();
      const potongan = Math.max(kotor - bersih, pph);

      const clean18 = Array.from({ length: 18 }, (_, c) => (c >= 11 && c <= 15) ? parseNumID_(r[c]) : (r[c] ?? ''));
      clean18[0] = nomakan;
      clean18[4] = kdsatker;
      clean18[7] = nip;
      clean18[16] = rekening;

      rawPppkOut.push([uploadId, idx + 2, ...clean18]);
      normPppkOut.push([
        uploadId, 'AKTIF', nip, nmpeg, bulanBayar, tahunBayar, kdsatker, 'PPPK', nomakan, batchUm,
        jmlhari, tarif, kotor, potongan, pph, bersih
      ]);

      if (!pegSyncMap[nip]) {
        pegSyncMap[nip] = { nip, nama: nmpeg, status: 'PPPK', kdsatker, kdgol, npwp: '', rekening, nama_bank: '' };
      }
    });
  }

  const normOut = [...normPnsOut, ...normPppkOut];
  if (normOut.length === 0) return { total: 0 };

  const shRawPns = targetSs.getSheetByName('Raw_UangMakan_PNS');
  const shRawPppk = targetSs.getSheetByName('Raw_UangMakan_PPPK');
  const shNorm = targetSs.getSheetByName('UangMakan_Normalized');

  if (modeDuplikat === 'TIMPA') {
    if (rawPnsOut.length > 0 && refBlnKinerjaPns > 0) {
      hapusPeriodeSama_(shRawPns, 3, 4, refBlnKinerjaPns, refThnKinerjaPns);
      // Khusus bulan bayar 12 (gabungan Nov & Des), filter juga berdasarkan nomor dokumen agar Nov tidak terhapus saat upload Des
      const filterDokPns = refBlnBayarPns === 12 ? docNumsPns : null;
      hapusPeriodeSamaNormalized_(shNorm, 4, 5, 9, refBlnBayarPns, refThnBayarPns, batchUm, 7, 'PNS', 8, filterDokPns);
    }
    if (rawPppkOut.length > 0 && refBlnKinerjaPppk > 0) {
      hapusPeriodeSama_(shRawPppk, 4, 5, refBlnKinerjaPppk, refThnKinerjaPppk);
      const filterDokPppk = refBlnBayarPppk === 12 ? docNumsPppk : null;
      hapusPeriodeSamaNormalized_(shNorm, 4, 5, 9, refBlnBayarPppk, refThnBayarPppk, batchUm, 7, 'PPPK', 8, filterDokPppk);
    }
  }

  if (rawPnsOut.length > 0) appendRowsBatch_(shRawPns, rawPnsOut, [3, 7, 8, 11, 14]);
  if (rawPppkOut.length > 0) appendRowsBatch_(shRawPppk, rawPppkOut, [3, 7, 10, 19]);
  appendRowsBatch_(shNorm, normOut, [3, 7, 9]);

  return {
    total: normOut.length,
    pns: rawPnsOut.length,
    pppk: rawPppkOut.length,
    bulanPns: refBlnBayarPns,
    tahunPns: refThnBayarPns,
    bulanPppk: refBlnBayarPppk,
    tahunPppk: refThnBayarPppk
  };
}

function hapusPeriodeSamaNormalized_(sh, colBlnIdx, colThnIdx, colBatchIdx, bln, thn, batch, colJenisIdx, jenisPegawai, colDocIdx, docSet) {
  if (!sh || sh.getLastRow() < 2) return;
  const data = sh.getDataRange().getValues();
  const kept = [data[0]];
  for (let i = 1; i < data.length; i++) {
    const samePeriod = parseNumID_(data[i][colBlnIdx]) === bln && parseNumID_(data[i][colThnIdx]) === thn;
    const sameBatch = String(data[i][colBatchIdx] || '').trim().toLowerCase() === batch.toLowerCase();
    const sameJenis = colJenisIdx === undefined
      ? true
      : String(data[i][colJenisIdx] || '').trim().toUpperCase() === String(jenisPegawai || '').toUpperCase();
    const sameDoc = (!docSet || docSet.size === 0 || colDocIdx === undefined)
      ? true
      : docSet.has(String(data[i][colDocIdx] || '').trim());

    if (samePeriod && sameBatch && sameJenis && sameDoc) continue;
    kept.push(data[i]);
  }
  if (kept.length !== data.length) {
    sh.clearContents();
    sh.getRange(1, 1, kept.length, kept[0].length).setValues(kept);
  }
}

// Pemisahan tab Uang Makan PNS vs PPPK agar tidak tertukar saat salah satu tab tidak ada
function findUangMakanSheets_(ss) {
  const sheets = ss.getSheets();
  const shPppk = sheets.find(s => {
    const n = s.getName().toLowerCase();
    return n.includes('makan') && n.includes('pppk');
  }) || null;

  const shPns = sheets.find(s => {
    if (shPppk && s.getSheetId() === shPppk.getSheetId()) return false;
    const n = s.getName().toLowerCase();
    return n.includes('makan') && !n.includes('pppk');
  }) || null;

  return { shPns, shPppk };
}

function isSheetFormatUmPns_(sh) {
  const sample = sh.getRange(2, 1, Math.min(5, sh.getLastRow() - 1), Math.min(8, sh.getLastColumn())).getValues();
  return sample.some(r => String(r[5] || '').replace(/\D/g, '').length === 18);
}

function isSheetFormatUmPppk_(sh) {
  const sample = sh.getRange(2, 1, Math.min(5, sh.getLastRow() - 1), Math.min(10, sh.getLastColumn())).getValues();
  return sample.some(r => String(r[7] || '').replace(/\D/g, '').length === 18);
}

// Deteksi status PNS vs PPPK dari pola NIP 18 digit (digit 13-14 = 21/22 untuk PPPK) & kode golongan
function deteksiStatusAsn_(nip, kdgol, fallbackStatus) {
  const d = String(nip || '').replace(/\D/g, '');
  if (d.length === 18) {
    const kodeJenis = d.slice(12, 14);
    if (kodeJenis === '21' || kodeJenis === '22') return 'PPPK';
  }
  const gol = String(kdgol || '').trim().toUpperCase();
  if (/^(I|II|III|IV|V|VI|VII|VIII|IX|X|XI|XII|XIII|XIV|XV|XVI|XVII)$/.test(gol)) return 'PPPK';
  if (/^(1[1-4]|2[1-4]|3[1-4]|4[1-5])$/.test(gol)) return 'PNS';
  return fallbackStatus || 'PNS';
}

function syncDataPegawai_(targetSs, pegSyncMap) {
  const shPeg = targetSs.getSheetByName('Data_Pegawai');
  if (!shPeg) return 0;

  const existing = shPeg.getDataRange().getValues();
  const idxMap = {};
  for (let i = 1; i < existing.length; i++) {
    const id = String(existing[i][0] || '').trim();
    if (id) idxMap[id] = i;
  }

  const newRows = [];
  let updatedExisting = false;

  Object.keys(pegSyncMap).forEach(nip => {
    const p = pegSyncMap[nip];
    if (String(nip).replace(/\D/g, '').length !== 18) return;

    if (idxMap[nip] !== undefined) {
      const r = existing[idxMap[nip]];
      if (!r[9] && p.npwp) { r[9] = p.npwp; updatedExisting = true; }
      if (!r[14] && p.rekening) { r[14] = p.rekening; updatedExisting = true; }
      if (!r[15] && p.nama_bank) { r[15] = p.nama_bank; updatedExisting = true; }
    } else {
      const row29 = Array(29).fill('');
      row29[0] = p.nip;
      row29[1] = p.nama;
      row29[2] = p.status;
      row29[3] = p.kdsatker;
      row29[6] = p.kdgol;
      row29[9] = p.npwp;
      row29[14] = p.rekening;
      row29[15] = p.nama_bank;
      row29[16] = true;
      newRows.push(row29);
    }
  });

  if (updatedExisting && existing.length > 1) {
    shPeg.getRange(2, 1, existing.length - 1, existing[0].length).setValues(existing.slice(1));
  }
  if (newRows.length > 0) {
    appendRowsBatch_(shPeg, newRows, [1, 4, 10, 15]);
  }
  return newRows.length;
}

function parseNumID_(val) {
  if (typeof val === 'number') return isNaN(val) ? 0 : val;
  if (val === null || val === undefined || val === '') return 0;
  let s = String(val).trim().replace(/[^\d.,-]/g, '');
  if (!s) return 0;
  if (s.includes('.') && s.includes(',')) {
    s = s.replace(/\./g, '').replace(',', '.');
  } else if (s.includes('.')) {
    const parts = s.split('.');
    s = parts.length > 2 || parts[parts.length - 1].length === 3 ? s.replace(/\./g, '') : s;
  } else if (s.includes(',')) {
    s = s.replace(',', '.');
  }
  const num = Number(s);
  return isNaN(num) ? 0 : num;
}

function extractSpreadsheetId_(input) {
  const match = String(input || '').match(/\/d\/([a-zA-Z0-9-_]+)/);
  return match ? match[1] : String(input || '').trim();
}

function findSheetByKeywords_(ss, keywords) {
  const sheets = ss.getSheets();
  for (const kw of keywords) {
    const found = sheets.find(s => s.getName().toLowerCase().includes(kw));
    if (found) return found;
  }
  return null;
}

function hapusPeriodeSama_(sh, colBlnIdx, colThnIdx, bln, thn) {
  if (!sh || sh.getLastRow() < 2) return;
  const data = sh.getDataRange().getValues();
  const kept = [data[0]];
  for (let i = 1; i < data.length; i++) {
    if (parseNumID_(data[i][colBlnIdx]) === bln && parseNumID_(data[i][colThnIdx]) === thn) continue;
    kept.push(data[i]);
  }
  if (kept.length !== data.length) {
    sh.clearContents();
    sh.getRange(1, 1, kept.length, kept[0].length).setValues(kept);
  }
}

function hapusPeriodeSamaNormalized_(sh, colBlnIdx, colThnIdx, colBatchIdx, bln, thn, batch, colJenisIdx, jenisPegawai) {
  if (!sh || sh.getLastRow() < 2) return;
  const data = sh.getDataRange().getValues();
  const kept = [data[0]];
  for (let i = 1; i < data.length; i++) {
    const samePeriod = parseNumID_(data[i][colBlnIdx]) === bln && parseNumID_(data[i][colThnIdx]) === thn;
    const sameBatch = String(data[i][colBatchIdx] || '').trim().toLowerCase() === batch.toLowerCase();
    const sameJenis = colJenisIdx === undefined
      ? true
      : String(data[i][colJenisIdx] || '').trim().toUpperCase() === String(jenisPegawai || '').toUpperCase();
    if (samePeriod && sameBatch && sameJenis) continue;
    kept.push(data[i]);
  }
  if (kept.length !== data.length) {
    sh.clearContents();
    sh.getRange(1, 1, kept.length, kept[0].length).setValues(kept);
  }
}

function appendRowsBatch_(sh, rows, textColIndices1Based) {
  if (!sh || !rows || rows.length === 0) return;
  const startRow = sh.getLastRow() + 1;
  const numCols = rows[0].length;
  (textColIndices1Based || []).forEach(c => {
    sh.getRange(startRow, c, rows.length, 1).setNumberFormat('@');
  });
  sh.getRange(startRow, 1, rows.length, numCols).setValues(rows);
}

// Membersihkan baris PPPK/P1 yang telanjur masuk ke Raw_UangMakan_PNS, UangMakan_Normalized, dan Data_Pegawai
function bersihkanDataNyaruUangMakan() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let dihapusRawPns = 0;
  let dihapusNorm = 0;
  let dihapusPeg = 0;

  const shRawPns = ss.getSheetByName('Raw_UangMakan_PNS');
  if (shRawPns && shRawPns.getLastRow() >= 2) {
    const data = shRawPns.getDataRange().getValues();
    const kept = [data[0]];
    for (let i = 1; i < data.length; i++) {
      const nip = String(data[i][7] || '').replace(/\D/g, '');
      if (nip.length === 18 && deteksiStatusAsn_(nip, '', 'PNS') === 'PNS') {
        kept.push(data[i]);
      } else {
        dihapusRawPns++;
      }
    }
    if (dihapusRawPns > 0) {
      shRawPns.clearContents();
      shRawPns.getRange(1, 1, kept.length, kept[0].length).setValues(kept);
    }
  }

  const shNorm = ss.getSheetByName('UangMakan_Normalized');
  if (shNorm && shNorm.getLastRow() >= 2) {
    const data = shNorm.getDataRange().getValues();
    const kept = [data[0]];
    for (let i = 1; i < data.length; i++) {
      const nip = String(data[i][2] || '').replace(/\D/g, '');
      const status = String(data[i][7] || '').trim().toUpperCase();
      if (nip.length === 18 && deteksiStatusAsn_(nip, '', status) === status) {
        kept.push(data[i]);
      } else {
        dihapusNorm++;
      }
    }
    if (dihapusNorm > 0) {
      shNorm.clearContents();
      shNorm.getRange(1, 1, kept.length, kept[0].length).setValues(kept);
    }
  }

  const shPeg = ss.getSheetByName('Data_Pegawai');
  if (shPeg && shPeg.getLastRow() >= 2) {
    const data = shPeg.getDataRange().getValues();
    const kept = [data[0]];
    for (let i = 1; i < data.length; i++) {
      const id = String(data[i][0] || '').trim();
      // Pertahankan NIP 18 digit ASN atau ID PJLP yang sah; buang kode nyaru seperti 'P1'/'P2'
      if (/^\d{18}$/.test(id) || /^PRD-/i.test(id)) {
        kept.push(data[i]);
      } else {
        dihapusPeg++;
      }
    }
    if (dihapusPeg > 0) {
      shPeg.clearContents();
      shPeg.getRange(1, 1, kept.length, kept[0].length).setValues(kept);
    }
  }

  SpreadsheetApp.getUi().alert(
    `Pembersihan selesai:\n` +
    `• Raw_UangMakan_PNS: ${dihapusRawPns} baris nyaru dihapus\n` +
    `• UangMakan_Normalized: ${dihapusNorm} baris korup/nyaru dihapus\n` +
    `• Data_Pegawai: ${dihapusPeg} baris tidak valid (seperti P1) dihapus`
  );
}

// Self-check parser titik "." dan verifikasi keberadaan tab target
function testImportBulananSchema() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const wajib = [
    'Raw_Gaji', 'Gaji_Normalized', 'Raw_Tukin', 'Tukin_Normalized',
    'Raw_UangMakan_PNS', 'Raw_UangMakan_PPPK', 'UangMakan_Normalized',
    'Data_Pegawai', 'Riwayat_Upload', 'Audit_Log'
  ];
  const hilang = wajib.filter(name => !ss.getSheetByName(name));
  if (hilang.length > 0) throw new Error('Tab target tidak ditemukan: ' + hilang.join(', '));

  if (parseNumID_('19.280.000') !== 19280000) throw new Error('Parser titik ribuan gagal.');
  if (parseNumID_(5345200) !== 5345200) throw new Error('Parser angka murni gagal.');
  if (deteksiStatusAsn_('196906272025212001', 'IX', 'PNS') !== 'PPPK') throw new Error('Deteksi NIP PPPK gagal.');
  SpreadsheetApp.getUi().alert('Validasi OK: Seluruh 10 tab target siap, parser numerik "." dan deteksi PNS/PPPK terverifikasi.');
}

// Menu: cek dobel tanpa menghapus vs bersihkan permanen di semua bulan
function auditDobelSemuaBulan() { return prosesCekDobelSemuaBulan_(false); }
function bersihkanDobelSemuaBulan() { return prosesCekDobelSemuaBulan_(true); }
function auditDanBersihkanDobelMaret() { return bersihkanDobelSemuaBulan(); } // alias kompatibilitas

function prosesCekDobelSemuaBulan_(hapusDobel) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);

  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const ui = SpreadsheetApp.getUi();

    if (hapusDobel) {
      const jawab = ui.alert(
        'Konfirmasi Pembersihan Data Dobel',
        'Sistem akan menghapus seluruh baris dobel di semua bulan pada Gaji_Normalized, Tukin_Normalized, dan UangMakan_Normalized (baris pertama tetap dipertahankan). Lanjutkan?',
        ui.ButtonSet.YES_NO
      );
      if (jawab !== ui.Button.YES) return;
    }

    // Konfigurasi kunci unik per tabel (mengecualikan label_batch agar dobel beda label tetap tertangkap)
    const targetConfigs = [
      {
        sheetName: 'Gaji_Normalized',
        colBln: 5, colThn: 6, colBatch: 9,
        buildKey: r => [
          normNip_(r[2]), Number(r[5]) || 0, Number(r[6]) || 0,
          normDoc_(r[8]), Math.round(Number(r[10]) || 0), Math.round(Number(r[31]) || 0)
        ].join('|')
      },
      {
        sheetName: 'Tukin_Normalized',
        colBln: 5, colThn: 6, colBatch: 14,
        buildKey: r => [
          normNip_(r[2]), Number(r[5]) || 0, Number(r[6]) || 0,
          normDoc_(r[8]), Number(r[9]) || 0, Math.round(Number(r[20]) || 0)
        ].join('|')
      },
      {
        sheetName: 'UangMakan_Normalized',
        colBln: 4, colThn: 5, colBatch: 9,
        buildKey: r => [
          normNip_(r[2]), Number(r[4]) || 0, Number(r[5]) || 0,
          String(r[7] || '').trim().toUpperCase(), normDoc_(r[8]),
          Number(r[10]) || 0, Math.round(Number(r[15]) || 0)
        ].join('|')
      }
    ];

    const laporan = [];
    let totalDobelSemuaTab = 0;

    targetConfigs.forEach(cfg => {
      const sh = ss.getSheetByName(cfg.sheetName);
      if (!sh || sh.getLastRow() < 2) return;

      const vals = sh.getDataRange().getValues();
      const header = vals[0];
      const seen = new Set();
      const keptRows = [header];
      const rekapPerPeriode = {};
      let dobelTab = 0;

      for (let i = 1; i < vals.length; i++) {
        const r = vals[i];
        if (String(r[1] || '').toUpperCase() !== 'AKTIF') {
          keptRows.push(r);
          continue;
        }

        const key = cfg.buildKey(r);
        if (seen.has(key)) {
          dobelTab++;
          const periode = `${String(r[cfg.colBln] || 0).padStart(2, '0')}/${r[cfg.colThn] || 0} (${r[cfg.colBatch] || '-'})`;
          rekapPerPeriode[periode] = (rekapPerPeriode[periode] || 0) + 1;
        } else {
          seen.add(key);
          keptRows.push(r);
        }
      }

      if (dobelTab > 0) {
        totalDobelSemuaTab += dobelTab;
        if (hapusDobel) {
          sh.clearContents();
          sh.getRange(1, 1, keptRows.length, header.length).setValues(keptRows);
        }
        const detailBulan = Object.keys(rekapPerPeriode)
          .sort()
          .map(p => `   - ${p}: ${rekapPerPeriode[p]} baris`)
          .join('\n');
        laporan.push(`• ${cfg.sheetName}: ${dobelTab} baris dobel\n${detailBulan}`);
      } else {
        laporan.push(`• ${cfg.sheetName}: 0 baris dobel (bersih)`);
      }
    });

    if (hapusDobel && totalDobelSemuaTab > 0) {
      const shAudit = ss.getSheetByName('Audit_Log');
      const userEmail = Session.getActiveUser().getEmail() || 'admin@instansi.go.id';
      if (shAudit) {
        appendRowsBatch_(shAudit, [[
          new Date(), userEmail, 'BERSIHKAN_DOBEL_SEMUA_BULAN',
          `Total ${totalDobelSemuaTab} baris dihapus`, laporan.join(' | ').replace(/\n/g, ' ')
        ]]);
      }
    }

    const judul = hapusDobel ? 'Hasil Pembersihan Dobel (Semua Bulan)' : 'Hasil Audit Dobel (Mode Cek Saja)';
    ui.alert(`${judul}\n\n${laporan.join('\n')}`);
  } finally {
    lock.releaseLock();
  }
}

function normNip_(v) { return String(v || '').replace(/\D/g, ''); }
function normDoc_(v) { return String(v || '').trim().replace(/^0+/, ''); }

// Self-check logika kunci unik: membedakan Reguler vs THR, tetapi menangkap dobel beda label_batch
function testCekDobelSemuaBulan() {
  const rReguler = ['UP-1', 'AKTIF', '199001012020121001', 'Budi', 'PNS', 3, 2026, '694731', '000045', 'Reguler', 3500000, ...Array(20).fill(0), 3150000];
  const rDobelBedaLabel = ['UP-2', 'AKTIF', '199001012020121001', 'Budi', 'PNS', 3, 2026, '45', 'THR', 3500000, ...Array(20).fill(0), 3150000];
  const rThrAsli = ['UP-3', 'AKTIF', '199001012020121001', 'Budi', 'PNS', 3, 2026, '000099', 'THR', 3500000, ...Array(20).fill(0), 3500000];

  const keyFn = r => [normNip_(r[2]), Number(r[5]), Number(r[6]), normDoc_(r[8]), Math.round(Number(r[10])), Math.round(Number(r[31]))].join('|');
  if (keyFn(rReguler) !== keyFn(rDobelBedaLabel)) throw new Error('Gagal mendeteksi dobel beda format nogaji/label_batch.');
  if (keyFn(rReguler) === keyFn(rThrAsli)) throw new Error('THR asli keliru dianggap dobel Gaji Reguler.');
  SpreadsheetApp.getUi().alert('Test OK: Deteksi dobel semua bulan terverifikasi.');
}