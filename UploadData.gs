/**
 * SDMA Assistant - Akses data upload bulanan (Sheets/Drive).
 * Alur: baca file (XLSX lewat Drive sementara, atau CSV) -> periksa -> konfirmasi -> simpan Raw + Normalized.
 * Aturan: data lama tidak pernah dihapus, hanya diberi status. Penyimpanan memakai LockService + Audit_Log.
 */

const BATAS_BERKAS_BYTE = 10 * 1024 * 1024;
const LABEL_BATCH = ['Reguler', 'Susulan', 'Rapelan', 'THR', 'Bulan Ke-13'];

// ===== Membaca file =====
function bacaBerkas_(namaFile, b64) {
  if (!b64) throw new Error('File kosong');
  if (b64.length * 0.75 > BATAS_BERKAS_BYTE) throw new Error('File terlalu besar (maksimal 10 MB).');
  const nama = String(namaFile || '').toLowerCase();
  if (/\.csv$/.test(nama)) {
    return { values: parseCSV(Utilities.newBlob(Utilities.base64Decode(b64)).getDataAsString('UTF-8')), catatan: [] };
  }
  if (/\.xlsx$/.test(nama)) return bacaXlsx_(b64);
  throw new Error('Format file harus .xlsx atau .csv');
}

// XLSX dibuka sebentar sebagai Google Sheets di folder privat, dibaca, lalu DIHAPUS PERMANEN.
function bacaXlsx_(b64) {
  if (typeof Drive === 'undefined') {
    throw new Error('Layanan Drive API belum diaktifkan. Di editor Apps Script: Services (tanda +) > Drive API > Add, lalu simpan dan muat ulang.');
  }
  const folder = pastikanFolder_('folder_output_id', 'SDMA Assistant - Output');
  const blob = Utilities.newBlob(Utilities.base64Decode(b64), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'upload.xlsx');
  const f = Drive.Files.create({ name: 'TEMP_UPLOAD_' + new Date().getTime(), mimeType: 'application/vnd.google-apps.spreadsheet', parents: [folder.getId()] }, blob);
  const catatan = [];
  let values = [];
  try {
    const sheets = SpreadsheetApp.openById(f.id).getSheets();
    if (sheets.length > 1) catatan.push('File berisi ' + sheets.length + ' sheet; hanya sheet pertama ("' + sheets[0].getName() + '") yang dibaca.');
    values = sheets[0].getDataRange().getValues().map(function (r) {
      return r.map(function (v) { return v instanceof Date ? Utilities.formatDate(v, TZ, 'yyyy-MM-dd') : v; });
    });
  } finally {
    try { Drive.Files.remove(f.id); }
    catch (e) {
      auditLog_('HAPUS_TEMP_GAGAL', f.id, e.message);
      catatan.push('PENTING: file sementara gagal dihapus otomatis (ID ' + f.id + '). Hapus manual di folder "SDMA Assistant - Output".');
    }
  }
  return { values: values, catatan: catatan };
}

// ===== Konteks pemeriksaan =====
function cekJenis_(kode) {
  const J = JENIS_DATA[kode];
  if (!J) throw new Error('Jenis data tidak dikenal: ' + kode);
  return J;
}

function normOpsi_(kode, opsi) {
  const bulan = Number(opsi && opsi.bulan), tahun = Number(opsi && opsi.tahun);
  if (!(Number.isInteger(bulan) && bulan >= 1 && bulan <= 12)) throw new Error('Bulan tidak valid');
  if (!(Number.isInteger(tahun) && tahun >= 2000 && tahun <= 2100)) throw new Error('Tahun tidak valid');
  let label = '';
  if (kode !== 'pjlp') {
    label = String((opsi && opsi.label_batch) || 'Reguler');
    if (LABEL_BATCH.indexOf(label) < 0) throw new Error('Label batch harus: ' + LABEL_BATCH.join(', '));
  }
  return { bulan: bulan, tahun: tahun, label_batch: label };
}

function ctxUpload_(kode, o) {
  const J = cekJenis_(kode);
  const pegawai = {};
  bacaTabel_('Data_Pegawai').rows.forEach(function (r) {
    pegawai[String(r.nip_atau_id)] = { nama: r.nama, status_pegawai: r.status_pegawai, aktif: boolSheet_(r.aktif), kode_satker: String(r.kode_satker) };
  });
  const kunciAda = {};
  bacaTabel_(J.norm).rows.forEach(function (r) {
    if (r.status_data === 'AKTIF' && !J.unit(r, o)) kunciAda[J.kunciNorm(r)] = true;
  });
  return { pegawai: pegawai, kunciAda: kunciAda };
}

function aktifPadaUnit_(kode, o) {
  const J = cekJenis_(kode);
  return bacaTabel_(J.norm).rows.filter(function (r) { return r.status_data === 'AKTIF' && J.unit(r, o); })
    .map(function (r) { return { _baris: r._baris, id_pegawai: r.id_pegawai, upload_id: r.upload_id }; });
}

// ===== Periksa (tidak menyimpan apa pun) =====
function periksaUpload_(kode, opsi, namaFile, b64) {
  const J = cekJenis_(kode), o = normOpsi_(kode, opsi);
  const b = bacaBerkas_(namaFile, b64);
  const h = prosesUpload(kode, b.values, o, ctxUpload_(kode, o));
  const aktif = aktifPadaUnit_(kode, o);
  const idLama = {};
  aktif.forEach(function (x) { idLama[x.upload_id] = true; });
  const uploadLama = bacaTabel_('Riwayat_Upload').rows.filter(function (r) { return idLama[r.upload_id]; })
    .map(function (r) { return { upload_id: r.upload_id, waktu: r.waktu, nama_file: r.nama_file, baris_valid: r.baris_valid }; });
  const laporan = [];
  h.error.forEach(function (e) { laporan.push({ tingkat: 'ERROR', baris: e.baris, id: e.id, pesan: e.pesan }); });
  h.peringatan.forEach(function (p) { laporan.push({ tingkat: 'PERINGATAN', baris: p.baris, id: p.id, pesan: p.pesan }); });
  return {
    label: J.label, baris_header: h.baris_header, kolom_hilang: h.kolom_hilang, kolom_diabaikan: h.kolom_diabaikan,
    total: h.total, jumlah_valid: h.valid.length, jumlah_error: h.error.length, jumlah_peringatan: h.peringatan.length,
    error: h.error.slice(0, 200), peringatan: h.peringatan.slice(0, 200), peringatan_file: h.peringatan_file,
    ringkasan: h.ringkasan, contoh: h.contoh, catatan: b.catatan,
    laporan: laporan.slice(0, 1500),
    duplikat: { ada: aktif.length > 0, jumlah_baris: aktif.length, upload_lama: uploadLama }
  };
}

// ===== Simpan =====
function aturStatus_(namaSheet, daftar) {
  if (!daftar.length) return;
  const sh = sheet_(namaSheet);
  const kol = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].indexOf('status_data') + 1;
  daftar.forEach(function (x) { sh.getRange(x.baris, kol).setValue(x.status); });
}

function tulisBaris_(namaSheet, baris) {
  if (!baris.length) return;
  const sh = sheet_(namaSheet);
  sh.getRange(sh.getLastRow() + 1, 1, baris.length, baris[0].length).setValues(baris.map(function (r) { return r.map(amanSel_); }));
}

function simpanUpload_(kode, opsi, namaFile, b64, aksi, setujuiError) {
  return denganKunci_('simpanUpload', function () {
    const J = cekJenis_(kode), o = normOpsi_(kode, opsi);
    const b = bacaBerkas_(namaFile, b64);
    const h = prosesUpload(kode, b.values, o, ctxUpload_(kode, o));
    if (h.kolom_hilang.length) throw new Error('Kolom wajib hilang: ' + h.kolom_hilang.join(', '));
    if (!h.valid.length) throw new Error('Tidak ada baris valid untuk disimpan.');
    if (h.error.length && !setujuiError) throw new Error(h.error.length + ' baris error. Centang persetujuan bahwa baris error tidak disimpan.');

    const aktifLama = aktifPadaUnit_(kode, o);
    let aksiCatat = 'baru';
    if (aktifLama.length) {
      if (aksi !== 'replace' && aksi !== 'revisi') {
        if (aksi === 'batal') return { dibatalkan: true, pesan: 'Upload dibatalkan. Tidak ada data yang berubah.' };
        throw new Error('Data untuk bulan ini sudah ada. Pilih Replace atau Revisi (atau Batal).');
      }
      aksiCatat = aksi;
    }
    const normBaru = h.valid.map(function (v) { return v.norm; });
    const rencana = rencanaDuplikat(aksiCatat === 'baru' ? 'replace' : aksiCatat, aktifLama, normBaru);
    const uploadId = 'UP-' + Utilities.formatDate(new Date(), TZ, 'yyyyMMdd-HHmmss') + '-' + kode;

    const tandai = rencana.tandai.map(function (t) { return { baris: t.baris, status: t.status }; });
    aturStatus_(J.norm, tandai);
    try {
      const hdrNorm = DEFINISI_SHEET[J.norm];
      normBaru.forEach(function (n) { n.upload_id = uploadId; });
      tulisBaris_(J.norm, normBaru.map(function (n) { return hdrNorm.map(function (k) { return n[k] === undefined ? '' : n[k]; }); }));
      if (J.raw !== J.norm) {
        tulisBaris_(J.raw, h.valid.map(function (v) { return [uploadId, v.no].concat(J.header.map(function (k) { return v.raw[k]; })); }));
      }
    } catch (e) {
      aturStatus_(J.norm, rencana.tandai.map(function (t) { return { baris: t.baris, status: 'AKTIF' }; }));
      throw new Error('Gagal menyimpan: ' + e.message + '. Data lama dikembalikan seperti semula.');
    }

    let user = '';
    try { user = Session.getActiveUser().getEmail(); } catch (e) { user = ''; }
    tulisBaris_('Riwayat_Upload', [[uploadId, new Date(), user, J.label, o.label_batch, String(namaFile || ''), o.bulan, o.tahun, h.total, h.valid.length, h.error.length, aksiCatat, 'SELESAI']]);
    if (rencana.upload_lama.length) {
      const sh = sheet_('Riwayat_Upload'), t = bacaTabel_('Riwayat_Upload'), kolStatus = t.header.indexOf('status') + 1;
      t.rows.forEach(function (r) {
        if (rencana.upload_lama.indexOf(r.upload_id) >= 0) {
          sh.getRange(r._baris, kolStatus).setValue(aksiCatat === 'replace' ? 'DIGANTI oleh ' + uploadId : 'SEBAGIAN DIREVISI oleh ' + uploadId);
        }
      });
    }
    auditLog_('UPLOAD_DATA', uploadId, J.label + ' ' + o.bulan + '/' + o.tahun + ' ' + o.label_batch + ' | valid=' + h.valid.length + ', error=' + h.error.length + ', aksi=' + aksiCatat + ', ditandai=' + tandai.length);
    return {
      upload_id: uploadId, disimpan: h.valid.length, error: h.error.length, ditandai: tandai.length, aksi: aksiCatat, catatan: b.catatan,
      pesan: h.valid.length + ' baris tersimpan' + (tandai.length ? ', ' + tandai.length + ' baris lama dinonaktifkan' : '') + '.'
    };
  });
}

function riwayatUpload_(kode) {
  const J = cekJenis_(kode);
  return bacaTabel_('Riwayat_Upload').rows.filter(function (r) { return r.jenis_data === J.label; }).reverse().slice(0, 15)
    .map(function (r) { return { upload_id: r.upload_id, waktu: r.waktu, nama_file: r.nama_file, bulan: r.bulan, tahun: r.tahun, label_batch: r.label_batch, baris_valid: r.baris_valid, baris_error: r.baris_error, aksi: r.aksi_duplikat, status: r.status }; });
}

// ===== Input Manual Data Non-ASN / PJLP =====
function simpanNonAsnManual_(o) {
  return denganKunci_('simpanNonAsnManual', function () {
    const bulan = Number(o.bulan), tahun = Number(o.tahun);
    if (!(Number.isInteger(bulan) && bulan >= 1 && bulan <= 12)) throw new Error('Bulan tidak valid');
    if (!(Number.isInteger(tahun) && tahun >= 2000 && tahun <= 2100)) throw new Error('Tahun tidak valid');

    const id = String(o.id_pegawai || '').trim();
    if (!id) throw new Error('Pegawai PJLP wajib dipilih');
    const peg = bacaTabel_('Data_Pegawai').rows.filter(function (r) { return String(r.nip_atau_id) === id; })[0];
    if (!peg) throw new Error('ID pegawai "' + id + '" tidak ditemukan di Data Pegawai');

    const angka = {};
    KOLOM_ANGKA.nonasn.forEach(function (k) {
      const n = parseAngka(o[k]);
      if (isNaN(n)) throw new Error('Nominal ' + k + ' tidak valid');
      angka[k] = n;
    });
    if (o.bersih === '' || o.bersih === null || o.bersih === undefined) {
      angka.bersih = Math.round((angka.gaji_pokok - angka.bpjs_kesehatan - angka.bpjs_ketenagakerjaan - angka.pph - angka.potongan_lain) * 100) / 100;
    }

    const lama = bacaTabel_('NonASN_Bulanan').rows.filter(function (r) {
      return r.status_data === 'AKTIF' && String(r.id_pegawai) === id && Number(r.bulan) === bulan && Number(r.tahun) === tahun;
    });
    if (lama.length && o.aksi_duplikat !== 'replace') {
      return {
        butuh_konfirmasi: true,
        pesan: 'Data PJLP untuk ' + peg.nama + ' bulan ' + bulan + '/' + tahun + ' sudah ada. Konfirmasi untuk mengganti data lama (data lama dinonaktifkan, tidak dihapus).'
      };
    }

    const uploadId = 'MAN-' + Utilities.formatDate(new Date(), TZ, 'yyyyMMdd-HHmmss') + '-pjlp';
    if (lama.length) {
      aturStatus_('NonASN_Bulanan', lama.map(function (x) { return { baris: x._baris, status: 'DIGANTI' }; }));
    }

    const rowObj = {
      upload_id: uploadId, status_data: 'AKTIF',
      id_pegawai: id, nama: peg.nama, bulan: bulan, tahun: tahun,
      jabatan: String(o.jabatan || peg.jabatan || '').trim(),
      gaji_pokok: angka.gaji_pokok, bpjs_kesehatan: angka.bpjs_kesehatan,
      bpjs_ketenagakerjaan: angka.bpjs_ketenagakerjaan, pph: angka.pph,
      potongan_lain: angka.potongan_lain, bersih: angka.bersih,
      nama_bank: String(o.nama_bank || peg.nama_bank || '').trim(),
      rekening: String(o.rekening || peg.rekening || '').trim()
    };
    const hdr = DEFINISI_SHEET.NonASN_Bulanan;
    tulisBaris_('NonASN_Bulanan', [hdr.map(function (k) { return rowObj[k] === undefined ? '' : rowObj[k]; })]);

    let user = '';
    try { user = Session.getActiveUser().getEmail(); } catch (e) { user = ''; }
    tulisBaris_('Riwayat_Upload', [[uploadId, new Date(), user, 'Data PJLP', 'Manual', 'Input Manual (' + peg.nama + ')', bulan, tahun, 1, 1, 0, lama.length ? 'replace' : 'baru', 'SELESAI']]);
    auditLog_('INPUT_MANUAL_PJLP', uploadId, id + ' ' + bulan + '/' + tahun + ' bersih=' + angka.bersih);
    return { pesan: 'Data PJLP untuk ' + peg.nama + ' (' + bulan + '/' + tahun + ') berhasil disimpan.' };
  });
}

// ===== Perbaikan Sekali Jalan untuk Header Gaji_Normalized (32 -> 34 kolom) =====
function perbaikiHeaderGajiNormalized() {
  return denganKunci_('perbaikiHeaderGajiNormalized', function () {
    const sh = sheet_('Gaji_Normalized');
    const hdrBaru = DEFINISI_SHEET.Gaji_Normalized;
    const baris2 = sh.getRange(2, 9, 1, 2).getValues()[0];
    if (LABEL_BATCH.indexOf(String(baris2[1])) < 0) {
      throw new Error('Header Gaji_Normalized sudah sejajar atau struktur baris data berbeda.');
    }
    if (sh.getMaxColumns() < hdrBaru.length) {
      sh.insertColumnsAfter(sh.getMaxColumns(), hdrBaru.length - sh.getMaxColumns());
    }
    sh.getRange(1, 1, 1, hdrBaru.length).setValues([hdrBaru]).setFontWeight('bold').setBackground('#e8eef7');
    hdrBaru.forEach(function (h, i) {
      if (KOLOM_TEKS.indexOf(h) >= 0) sh.getRange(1, i + 1, sh.getMaxRows(), 1).setNumberFormat('@');
    });
    auditLog_('PERBAIKI_HEADER', 'Gaji_Normalized', 'Header diselaraskan ke 34 kolom (nogaji & label_batch)');
    return 'Header Gaji_Normalized berhasil diselaraskan menjadi 34 kolom.';
  });
}

function kelengkapanBulan_(bulan, tahun) {
  const bln = Number(bulan);
  const thn = Number(tahun);
  const k = typeof bacaKonfig_ === 'function' ? bacaKonfig_() : {};
  const toleransi = Number(k.toleransi_selisih) || 1;

  const satkerMap = {};
  bacaTabel_('Daftar_Satuan_Kerja').rows.forEach(function (s) {
    satkerMap[String(s.kode_satker)] = s.nama_satker || s.kode_satker;
  });

  const sumById = function (rows, idKey, fnMap) {
    const out = {};
    rows.forEach(function (r) {
      if (r.status_data !== 'AKTIF' || Number(r.bulan) !== bln || Number(r.tahun) !== thn) return;
      const id = String(r[idKey] || '').trim();
      if (!id) return;
      if (!out[id]) out[id] = { ada: true, bruto: 0, pot: 0, netto: 0 };
      fnMap(out[id], r);
    });
    return out;
  };

  const gajiMap = sumById(bacaTabel_('Gaji_Normalized').rows, 'id_pegawai', function (acc, r) {
    const br = (Number(r.gjpokok) || 0) + (Number(r.tjistri) || 0) + (Number(r.tjanak) || 0) +
      (Number(r.tjupns) || 0) + (Number(r.tjstruk) || 0) + (Number(r.tjfungs) || 0) +
      (Number(r.tjberas) || 0) + (Number(r.tjpph) || 0) + (Number(r.pembul) || 0);
    const pt = (Number(r.potpfk10) || 0) + (Number(r.potpph) || 0) + (Number(r.bpjs) || 0) + (Number(r.bpjs2) || 0);
    acc.bruto += br;
    acc.pot += pt;
    acc.netto += Number(r.bersih) || 0;
  });

  const tukinMap = sumById(bacaTabel_('Tukin_Normalized').rows, 'id_pegawai', function (acc, r) {
    acc.bruto += Number(r.kotor) || 0;
    acc.pot += (Number(r.potongan) || 0) + (Number(r.pajak) || 0);
    acc.netto += Number(r.bersih_2 !== '' && r.bersih_2 !== undefined ? r.bersih_2 : r.bersih) || 0;
  });

  const makanMap = sumById(bacaTabel_('UangMakan_Normalized').rows, 'id_pegawai', function (acc, r) {
    acc.bruto += Number(r.kotor) || 0;
    acc.pot += Number(r.pph) || 0;
    acc.netto += Number(r.bersih) || 0;
  });

  const pjlpMap = sumById(bacaTabel_('NonASN_Bulanan').rows, 'id_pegawai', function (acc, r) {
    acc.bruto += Number(r.gaji_pokok) || 0;
    acc.pot += (Number(r.bpjs_kesehatan) || 0) + (Number(r.bpjs_ketenagakerjaan) || 0) +
      (Number(r.pph) || 0) + (Number(r.potongan_lain) || 0);
    acc.netto += Number(r.bersih) || 0;
  });

  const aktif = { PNS: 0, PPPK: 0, PJLP: 0 };
  let punyaGaji = 0, punyaTukin = 0, punyaMakan = 0, punyaPjlp = 0;
  let lengkap = 0, dikecualikan = 0, selisih = 0;
  let totBruto = 0, totPot = 0, totNetto = 0;
  const belumLengkap = [];

  bacaTabel_('Data_Pegawai').rows.forEach(function (p) {
    if (!boolSheet_(p.aktif)) return;
    const id = String(p.nip_atau_id || '').trim();
    const st = p.status_pegawai === 'NON_ASN' ? 'PJLP' : String(p.status_pegawai || '').trim();
    const satker = satkerMap[String(p.kode_satker)] || String(p.kode_satker || '-');

    if (st === 'PNS' || st === 'PPPK') {
      aktif[st]++;
      const g = gajiMap[id], t = tukinMap[id], m = makanMap[id];
      if (g) punyaGaji++;
      if (t) punyaTukin++;
      if (m) punyaMakan++;

      const kurang = [];
      if (!g) kurang.push('Gaji');
      if (!t) kurang.push('Tukin');
      if (!m) kurang.push('Uang Makan');

      if (!kurang.length) lengkap++;
      else belumLengkap.push({ id: id, nama: p.nama, status: st, satker: satker, kurang: kurang.join(', ') });

      const br = (g ? g.bruto : 0) + (t ? t.bruto : 0) + (m ? m.bruto : 0);
      const pt = (g ? g.pot : 0) + (t ? t.pot : 0) + (m ? m.pot : 0);
      const nt = (g ? g.netto : 0) + (t ? t.netto : 0) + (m ? m.netto : 0);
      totBruto += br;
      totPot += pt;
      totNetto += nt;
      if (Math.abs((br - pt) - nt) > toleransi) selisih++;
    } else if (st === 'PJLP') {
      aktif.PJLP++;
      const pj = pjlpMap[id];
      if (pj) {
        punyaPjlp++;
        lengkap++;
        totBruto += pj.bruto;
        totPot += pj.pot;
        totNetto += pj.netto;
        if (Math.abs((pj.bruto - pj.pot) - pj.netto) > toleransi) selisih++;
      } else {
        belumLengkap.push({ id: id, nama: p.nama, status: 'PJLP', satker: satker, kurang: 'Data PJLP' });
      }
    } else {
      dikecualikan++;
    }
  });

  const riwayat = bacaTabel_('Riwayat_Upload').rows.slice(-10).reverse().map(function (r) {
    return {
      waktu: r.waktu,
      jenis: r.jenis_data,
      bulan: r.bulan,
      tahun: r.tahun,
      label: r.label_batch,
      valid: r.baris_valid,
      error: r.baris_error
    };
  });

  return {
    ringkasan: {
      aktif: aktif,
      punya_gaji: punyaGaji,
      punya_tukin: punyaTukin,
      punya_makan: punyaMakan,
      punya_pjlp: punyaPjlp,
      lengkap: lengkap,
      belum_lengkap: belumLengkap.length,
      dikecualikan: dikecualikan,
      bruto: Math.round(totBruto),
      pengurangan: Math.round(totPot),
      netto: Math.round(totNetto)
    },
    selisih: selisih,
    belum_lengkap: belumLengkap,
    riwayat_upload: riwayat
  };
}