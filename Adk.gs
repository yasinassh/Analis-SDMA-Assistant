/**
 * SDMA Assistant - Generator ADK Penghasilan Lain v1.2 (.txt tanpa header & .xlsx dengan header)
 */

const HEADER_ADK = [
  'Kode Satker', 'NIP', 'Nama', 'Tahun', 'Bulan', 'Kode Jenis Bayar', 'Jenis Bayar',
  'Nilai Bruto', 'Nilai Potongan', 'Nilai Bersih', 'PPh', 'Tunjangan PPh', 'Kode Kawin Awal Tahun'
];
const JENIS_BAYAR_ADK = { rtn: 'Rutin', thr: 'THR', k13: 'Bulan Ke-13' };

function kodeJenisBayarAdk_(labelBatch) {
  const s = String(labelBatch || '').trim().toLowerCase();
  if (s === 'thr') return 'thr';
  if (s === 'bulan ke-13' || s === 'k13') return 'k13';
  return 'rtn';
}

function ptkpKeKdKawin_(ptkp) {
  const m = /^(TK|K)\s*\/?\s*([0-3])$/i.exec(String(ptkp || '').trim());
  if (!m) return '';
  return (m[1].toUpperCase() === 'K' ? '110' : '100') + m[2];
}

function bersihTab_(s) {
  return String(s === null || s === undefined ? '' : s).replace(/[\t\r\n]+/g, ' ').trim();
}

function susunAdkPenghasilanLain(pegawaiList, tukinRows, rawGajiRows, tahun, jenisPegawai, batasBulan) {
  const thn = Number(tahun);
  const batas = Math.max(0, Math.min(12, Number(batasBulan)));
  const targetSt = String(jenisPegawai || '').toUpperCase();
  if (targetSt !== 'PNS' && targetSt !== 'PPPK') throw new Error('Jenis pegawai harus PNS atau PPPK.');

  // 1) Indeks kdsatker & kdkawin awal tahun dari Raw_Gaji
  const infoGaji = {};
  let satkerDominan = '';
  const hitungSatker = {};
  (rawGajiRows || []).forEach(function (r) {
    const nip = bersihTab_(r.nip);
    if (!nip) return;
    const kdSat = bersihTab_(r.kdsatker);
    const kdKaw = bersihTab_(r.kdkawin);
    const rThn = Number(r.tahun) || 0;
    const rBln = Number(r.bulan) || 99;
    if (kdSat.length === 6) {
      hitungSatker[kdSat] = (hitungSatker[kdSat] || 0) + 1;
      if (!satkerDominan || hitungSatker[kdSat] > (hitungSatker[satkerDominan] || 0)) satkerDominan = kdSat;
    }
    const prev = infoGaji[nip];
    const samaThn = rThn === thn;
    const lebihAwal = !prev || (samaThn && !prev.samaThn) || (samaThn === prev.samaThn && rBln < prev.bln);
    if (lebihAwal) {
      infoGaji[nip] = {
        kdsatker: kdSat || (prev ? prev.kdsatker : ''),
        kdkawin: kdKaw || (prev ? prev.kdkawin : ''),
        bln: rBln,
        samaThn: samaThn
      };
    }
  });

  // 2) Agregasi Tukin_Normalized per (nip, bulan, kode_jenis_bayar)
  const agg = {};
  const nipAdaTukin = {};
  (tukinRows || []).forEach(function (r) {
    if (r.status_data !== 'AKTIF' || Number(r.tahun) !== thn) return;
    const nip = bersihTab_(r.id_pegawai);
    const bln = Number(r.bulan);
    if (!nip || !(bln >= 1 && bln <= 12)) return;
    if (String(r.status_pegawai || '').toUpperCase() === targetSt) nipAdaTukin[nip] = true;
    if (bln > batas) return;

    const kode = kodeJenisBayarAdk_(r.label_batch);
    const k = nip + '|' + bln + '|' + kode;
    if (!agg[k]) agg[k] = { kotor: 0, potongan: 0, bersih: 0, pajak: 0, tunj_pajak: 0 };
    agg[k].kotor += Number(r.kotor) || 0;
    agg[k].potongan += Number(r.potongan) || 0;
    agg[k].bersih += Number(r.bersih) || 0;
    agg[k].pajak += Number(r.pajak) || 0;
    agg[k].tunj_pajak += Number(r.tunj_pajak) || 0;
  });

  // 3) Susun baris 13 kolom per pegawai (wajib 12 bulan rtn + thr/k13 bila ada)
  const daftarPeg = (pegawaiList || []).filter(function (p) {
    if (String(p.status_pegawai || '').toUpperCase() !== targetSt) return false;
    const aktif = p.aktif === true || String(p.aktif).toUpperCase() === 'TRUE';
    return aktif || !!nipAdaTukin[bersihTab_(p.nip_atau_id)];
  });

  const rows = [];
  const peringatan = [];
  daftarPeg.forEach(function (p) {
    const nip = bersihTab_(p.nip_atau_id);
    const nama = bersihTab_(p.nama);
    const g = infoGaji[nip] || {};
    const kdSatker = g.kdsatker || satkerDominan || bersihTab_(p.kode_satker);
    const kdKawin = g.kdkawin || ptkpKeKdKawin_(p.status_ptkp);
    if (!kdKawin) peringatan.push(nip + ' (' + nama + '): Kode Kawin Awal Tahun kosong');
    if (kdSatker.length !== 6) peringatan.push(nip + ' (' + nama + '): Kode Satker "' + kdSatker + '" bukan 6 digit');

    for (let b = 1; b <= 12; b++) {
      ['rtn', 'thr', 'k13'].forEach(function (kode) {
        const d = agg[nip + '|' + b + '|' + kode];
        if (kode !== 'rtn' && !d) return;
        const v = d || { kotor: 0, potongan: 0, bersih: 0, pajak: 0, tunj_pajak: 0 };
        rows.push([
          kdSatker, nip, nama, String(thn), String(b),
          kode, JENIS_BAYAR_ADK[kode],
          Math.round(v.kotor), Math.round(v.potongan), Math.round(v.bersih),
          Math.round(v.pajak), Math.round(v.tunj_pajak),
          kdKawin
        ]);
      });
    }
  });

  return {
    rows: rows,
    teks: rows.map(function (r) { return r.join('\t'); }).join('\r\n'),
    jumlah_pegawai: daftarPeg.length,
    jumlah_baris: rows.length,
    peringatan: peringatan
  };
}

// Konversi rows + HEADER_ADK ke base64 .xlsx lewat Google Sheet sementara di folder output privat
function buatXlsxAdk_(rows) {
  if (typeof Drive === 'undefined') throw new Error('Drive API v3 belum aktif di Apps Script Services.');
  const folder = pastikanFolder_('folder_output_id', 'SDMA Assistant - Output');
  const tmp = Drive.Files.create({
    name: 'TEMP_ADK_' + Date.now(),
    mimeType: 'application/vnd.google-apps.spreadsheet',
    parents: [folder.getId()]
  });
  try {
    const ss = SpreadsheetApp.openById(tmp.id);
    const sh = ss.getSheets()[0];
    sh.setName('Sheet1');
    const semua = [HEADER_ADK].concat(rows);
    // Paksa kolom teks sebelum menulis agar NIP 18 digit & nol di depan Kode Satker tidak rusak di Excel
    [1, 2, 3, 4, 5, 6, 7, 13].forEach(function (col) {
      sh.getRange(1, col, semua.length, 1).setNumberFormat('@');
    });
    sh.getRange(1, 1, semua.length, HEADER_ADK.length).setValues(semua);
    sh.getRange(1, 1, 1, HEADER_ADK.length).setFontWeight('bold');
    SpreadsheetApp.flush();
    const blob = DriveApp.getFileById(tmp.id).getAs(MimeType.MICROSOFT_EXCEL);
    return Utilities.base64Encode(blob.getBytes());
  } finally {
    try { Drive.Files.remove(tmp.id); } catch (e) { auditLog_('HAPUS_TEMP_GAGAL', tmp.id, e.message); }
  }
}

function unduhAdkPenghasilanLain_(tahun, jenisPegawai, batasBulan, format) {
  const thn = Number(tahun);
  const fmt = String(format || 'txt').toLowerCase() === 'xlsx' ? 'xlsx' : 'txt';
  if (!(Number.isInteger(thn) && thn >= 2020 && thn <= 2100)) throw new Error('Tahun tidak valid.');
  const res = susunAdkPenghasilanLain(
    bacaTabel_('Data_Pegawai').rows,
    bacaTabel_('Tukin_Normalized').rows,
    bacaTabel_('Raw_Gaji').rows,
    thn, jenisPegawai, batasBulan
  );
  if (!res.jumlah_baris) throw new Error('Tidak ada pegawai ' + jenisPegawai + ' untuk dibuatkan ADK.');

  const dasarNama = 'ADK_Penghasilan_Lain_' + jenisPegawai + '_' + thn + '_sdBln' + batasBulan;
  const out = {
    format: fmt,
    nama_file: dasarNama + '.' + fmt,
    jumlah_pegawai: res.jumlah_pegawai,
    jumlah_baris: res.jumlah_baris,
    peringatan: res.peringatan.slice(0, 30)
  };
  if (fmt === 'xlsx') {
    out.mime = MimeType.MICROSOFT_EXCEL;
    out.b64 = buatXlsxAdk_(res.rows);
  } else {
    out.teks = res.teks;
  }
  auditLog_('UNDUH_ADK', jenisPegawai + '_' + thn + '_' + fmt, 'pegawai=' + res.jumlah_pegawai + ', baris=' + res.jumlah_baris + ', batas_bulan=' + batasBulan);
  return out;
}

function tesAdkPenghasilanLain() {
  const peg = [{ nip_atau_id: '199001012015031001', nama: 'BUDI', status_pegawai: 'PNS', aktif: true, kode_satker: '1' }];
  const gaji = [{ nip: '199001012015031001', tahun: 2026, bulan: 1, kdsatker: '694731', kdkawin: '1102' }];
  const tukin = [
    { status_data: 'AKTIF', id_pegawai: '199001012015031001', status_pegawai: 'PNS', tahun: 2026, bulan: 4, label_batch: 'Reguler', kotor: 5000000, potongan: 100000, bersih: 4900000, pajak: 200000, tunj_pajak: 200000 },
    { status_data: 'AKTIF', id_pegawai: '199001012015031001', status_pegawai: 'PNS', tahun: 2026, bulan: 4, label_batch: 'THR', kotor: 2500000, potongan: 0, bersih: 2500000, pajak: 100000, tunj_pajak: 100000 },
    { status_data: 'AKTIF', id_pegawai: '199001012015031001', status_pegawai: 'PNS', tahun: 2026, bulan: 12, label_batch: 'Reguler', kotor: 5000000, potongan: 0, bersih: 5000000, pajak: 200000, tunj_pajak: 200000 }
  ];
  const r = susunAdkPenghasilanLain(peg, tukin, gaji, 2026, 'PNS', 11);
  if (HEADER_ADK.length !== 13 || r.rows.length !== 13 || r.rows[12][7] !== 0) {
    throw new Error('Gagal validasi struktur ADK');
  }
  Logger.log('LULUS tesAdkPenghasilanLain (' + r.rows.length + ' baris).');
}