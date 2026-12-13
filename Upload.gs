/**
 * SDMA Assistant - Langkah 3: logika upload data bulanan (fungsi murni, tanpa akses Sheets/Drive).
 * Tugas: cari header, validasi tiap baris, susun data RAW (apa adanya) dan NORMALIZED (untuk surat).
 * Tidak menghitung pajak/gaji. Hanya membaca, memeriksa, dan merapikan angka dari file upload.
 * Butuh: Config.gs (HEADER_*, KOLOM_ANGKA, KOLOM_TEKS), Mapping.gs (parseAngka, cekNIP).
 */

// cekBulan: 'ketat' = bulan di file harus sama dengan bulan yang dipilih (error jika beda)
//           'info'   = bulan di file boleh beda (susulan/rapelan), hanya diberi peringatan
//           false    = tidak diperiksa (tukin: periode boleh beberapa bulan)
function bangunJenisData_() {
const JENIS_DATA = {
  gaji: {
    label: 'Data Gaji', raw: 'Raw_Gaji', norm: 'Gaji_Normalized', header: HEADER_GAJI, angka: KOLOM_ANGKA.gaji,
    kId: 'nip', kNama: 'nmpeg', kSatker: 'kdsatker', kBulan: 'bulan', kTahun: 'tahun', cekBulan: 'info',
    wajib: ['nip', 'nmpeg', 'bulan', 'tahun', 'kdsatker', 'gjpokok', 'tjistri', 'tjanak', 'tjupns', 'tjstruk', 'tjfungs', 'tjberas', 'tjpph', 'pembul', 'potpfk10', 'potpph', 'bpjs', 'bpjs2', 'bersih'],
    tampil: ['id_pegawai', 'nama', 'status_pegawai', 'gjpokok', 'bersih'], jumlah: ['gjpokok', 'bersih']
  },
  tukin: {
    label: 'Data Tukin', raw: 'Raw_Tukin', norm: 'Tukin_Normalized', header: HEADER_TUKIN, angka: KOLOM_ANGKA.tukin,
    kId: 'nip', kNama: 'nama_pegawai', kSatker: 'kdsatker', cekBulan: false,
    wajib: ['nomor_tukin', 'nip', 'nama_pegawai', 'kdsatker', 'kotor', 'potongan', 'bersih', 'pajak', 'tunj_pajak', 'bersih_2', 'bulan_awal', 'tahun_awal', 'bulan_akhir', 'tahun_akhir', 'kali_pembayaran'],
    tampil: ['id_pegawai', 'nama', 'nomor_tukin', 'bulan_awal', 'bulan_akhir', 'kotor', 'bersih_2'], jumlah: ['kotor', 'bersih_2']
  },
  makan_pns: {
    label: 'Uang Makan PNS', raw: 'Raw_UangMakan_PNS', norm: 'UangMakan_Normalized', header: HEADER_MAKAN_PNS, angka: KOLOM_ANGKA.makan,
    kId: 'nip', kNama: 'nmpeg', kSatker: 'kdsatker', kBulan: 'bln', kTahun: 'thn', cekBulan: 'info', kNo: 'nogaji', jenisPeg: 'PNS',
    wajib: ['nip', 'nmpeg', 'bln', 'thn', 'kdsatker', 'nogaji', 'kotor', 'pph', 'bersih'],
    tampil: ['id_pegawai', 'nama', 'jenis_pegawai', 'jmlhari', 'kotor', 'bersih'], jumlah: ['kotor', 'bersih']
  },
  makan_pppk: {
    label: 'Uang Makan PPPK', raw: 'Raw_UangMakan_PPPK', norm: 'UangMakan_Normalized', header: HEADER_MAKAN_PPPK, angka: KOLOM_ANGKA.makan,
    kId: 'nip', kNama: 'nmpeg', kSatker: 'kdsatker', kBulan: 'bln', kTahun: 'thn', cekBulan: 'info', kNo: 'nomakan', jenisPeg: 'PPPK',
    wajib: ['nip', 'nmpeg', 'bln', 'thn', 'kdsatker', 'nomakan', 'kotor', 'pph', 'bersih'],
    tampil: ['id_pegawai', 'nama', 'jenis_pegawai', 'jmlhari', 'kotor', 'bersih'], jumlah: ['kotor', 'bersih']
  },
  pjlp: {
    label: 'Data PJLP', raw: 'NonASN_Bulanan', norm: 'NonASN_Bulanan', header: HEADER_NONASN, angka: KOLOM_ANGKA.nonasn,
    kId: 'id_pegawai', kNama: 'nama', kBulan: 'bulan', kTahun: 'tahun', cekBulan: 'ketat',
    wajib: ['id_pegawai', 'nama', 'bulan', 'tahun', 'gaji_pokok', 'bpjs_kesehatan', 'bpjs_ketenagakerjaan', 'pph', 'potongan_lain', 'bersih'],
    tampil: ['id_pegawai', 'nama', 'jabatan', 'gaji_pokok', 'bersih'], jumlah: ['gaji_pokok', 'bersih']
  }
};
// "Unit" = satu paket upload yang bisa diganti/direvisi: jenis + bulan realisasi + tahun (+ label batch / jenis pegawai)
function samaUnit_(n, o) {
  return Number(n.bulan) === o.bulan && Number(n.tahun) === o.tahun && String(n.label_batch || '') === String(o.label_batch || '');
}
JENIS_DATA.gaji.unit = samaUnit_;
JENIS_DATA.tukin.unit = samaUnit_;
JENIS_DATA.makan_pns.unit = function (n, o) { return samaUnit_(n, o) && String(n.jenis_pegawai) === 'PNS'; };
JENIS_DATA.makan_pppk.unit = function (n, o) { return samaUnit_(n, o) && String(n.jenis_pegawai) === 'PPPK'; };
JENIS_DATA.pjlp.unit = function (n, o) { return Number(n.bulan) === o.bulan && Number(n.tahun) === o.tahun; };

// Kunci data normalized: mencegah data yang sama terhitung dua kali (di file yang sama maupun upload lain)
JENIS_DATA.gaji.kunciNorm = function (n) { return [n.id_pegawai, n.nogaji, n.bulan, n.tahun].map(kn_).join('|'); };
JENIS_DATA.tukin.kunciNorm = function (n) { return kunciTukin(n); };
JENIS_DATA.makan_pns.kunciNorm = JENIS_DATA.makan_pppk.kunciNorm = function (n) { return [n.id_pegawai, n.nomor_uang_makan, n.bulan, n.tahun, n.jenis_pegawai].map(kn_).join('|'); };
JENIS_DATA.pjlp.kunciNorm = function (n) { return [n.id_pegawai, n.bulan, n.tahun].map(kn_).join('|'); };

return JENIS_DATA;
}

// JENIS_DATA dibangun saat pertama dipakai (bukan saat file dimuat), sehingga TIDAK bergantung pada urutan file
// di editor Apps Script. Sebelumnya, jika Upload dimuat sebelum Config, seluruh proyek gagal dimuat dan menu hilang.
let jenisDataCache_ = null;
const JENIS_DATA = new Proxy({}, {
  get: function (target, kunci) {
    if (!jenisDataCache_) jenisDataCache_ = bangunJenisData_();
    return jenisDataCache_[kunci];
  }
});

// ===== Alat bantu kecil =====
function normHeader_(h) { return String(h === null || h === undefined ? '' : h).trim().toLowerCase().replace(/\s+/g, '_'); }
function teksSel_(v) { return v === null || v === undefined ? '' : (typeof v === 'number' ? String(v) : String(v).trim()); }
// Samakan "010" dan 10 untuk perbandingan kunci
// Hanya angka pendek (maks 15 digit) yang diseragamkan; NIP 18 digit harus tetap teks utuh (Number() akan merusaknya)
function kn_(v) { const s = teksSel_(v); return /^-?\d{1,15}(\.\d+)?$/.test(s) ? String(Number(s)) : s; }
function kosongSemua_(sel) { return sel.every(function (v) { return teksSel_(v) === ''; }); }
function statusMaster_(s) { return s === 'NON_ASN' ? 'PJLP' : s; }

// NIP/ID: sel bertipe angka panjang = sudah rusak di file sumber (Excel hanya menyimpan 15 angka)
function cekPengenal_(v, label, error, peringatan) {
  if (typeof v === 'number') {
    if (!isFinite(v) || !Number.isInteger(v) || Math.abs(v) >= 1e15) {
      error.push(label + ' bertipe angka dan terlalu panjang (kemungkinan sudah rusak di Excel). Ubah kolom itu ke format Teks di file sumber.');
      return '';
    }
    return String(v);
  }
  const c = cekNIP(v);
  if (!c.ok) { error.push(label + ': ' + c.error); return ''; }
  if (/^\d{16,}$/.test(c.nip) && /000$/.test(c.nip)) peringatan.push(label + ' berakhiran 000, kemungkinan rusak karena Excel: "' + c.nip + '"');
  return c.nip;
}

function angka_(r, kolom, error) {
  if (r[kolom] === undefined) return 0; // kolom tidak ada di file -> 0
  const n = parseAngka(r[kolom]);
  if (isNaN(n)) { error.push('Kolom ' + kolom + ' bukan angka: "' + r[kolom] + '"'); return 0; }
  return n;
}

// Cari baris header di 10 baris pertama (yang memuat kolom wajib terbanyak)
function cariHeader(values, wajib) {
  let terbaik = 0, skor = -1;
  for (let i = 0; i < Math.min(values.length, 10); i++) {
    const h = values[i].map(normHeader_);
    const n = wajib.filter(function (w) { return h.indexOf(w) >= 0; }).length;
    if (n > skor) { skor = n; terbaik = i; }
  }
  return terbaik;
}

// Kunci tukin dari data normalized (dipakai juga untuk cek bentrok antar upload)
function kunciTukin(n) {
  return [n.nomor_tukin, n.id_pegawai, n.bulan_awal, n.tahun_awal, n.bulan_akhir, n.tahun_akhir, n.kali_pembayaran].map(kn_).join('|');
}

// ===== Validasi satu baris =====
// ctx = { pegawai: {id: {nama, status_pegawai, aktif, kode_satker}}, tukinAda: {kunci: true} }
// opsi = { bulan, tahun, label_batch }
function validasiBarisUpload(kode, r, opsi, ctx) {
  const J = JENIS_DATA[kode];
  const error = [], peringatan = [];
  const id = cekPengenal_(r[J.kId], J.kId === 'nip' ? 'NIP' : 'ID pegawai', error, peringatan);
  const m = id ? ctx.pegawai[id] : null;
  if (id && !m) error.push('NIP/ID "' + id + '" belum ada di Data Pegawai (tambahkan dulu di menu Pegawai)');
  const st = m ? statusMaster_(m.status_pegawai) : '';
  if (m && !m.aktif) peringatan.push('Pegawai ini berstatus nonaktif di Data Pegawai');

  // Bulan & tahun di file. 'ketat': harus sama. 'info': boleh beda (susulan), masuk ke bulan realisasi yang dipilih.
  let bulanCocok = true;
  if (J.cekBulan) {
    const b = parseAngka(r[J.kBulan]), t = parseAngka(r[J.kTahun]);
    if (!(Number.isInteger(b) && b >= 1 && b <= 12)) error.push('Bulan di file tidak valid: "' + r[J.kBulan] + '"');
    else if (!(Number.isInteger(t) && t >= 2000 && t <= 2100)) error.push('Tahun di file tidak valid: "' + r[J.kTahun] + '"');
    else if (b !== opsi.bulan || t !== opsi.tahun) {
      bulanCocok = false;
      const pesan = 'Bulan/tahun di file (' + b + '/' + t + ') berbeda dengan bulan realisasi yang dipilih (' + opsi.bulan + '/' + opsi.tahun + ')';
      if (J.cekBulan === 'ketat') error.push(pesan);
      else peringatan.push(pesan + '; dianggap susulan dan masuk bulan realisasi ini');
    }
  }

  // Angka
  const a = {};
  J.angka.forEach(function (k) { a[k] = angka_(r, k, error); });
  const negatif = J.angka.filter(function (k) { return a[k] < 0; });
  if (negatif.length) peringatan.push('Nominal negatif di kolom: ' + negatif.map(function (k) { return k + '=' + a[k]; }).join(', '));

  // Satker di file vs master
  if (J.kSatker && m && teksSel_(r[J.kSatker]) !== '' && kn_(r[J.kSatker]) !== kn_(m.kode_satker)) {
    peringatan.push('kdsatker di file (' + teksSel_(r[J.kSatker]) + ') berbeda dengan satker pegawai di master (' + m.kode_satker + ')');
  }

  const nama = teksSel_(r[J.kNama]) || (m ? m.nama : '');
  let norm = null, kunci = id;

  if (kode === 'gaji') {
    if (st === 'PPPK' && (a.tjpph !== 0)) peringatan.push('Pegawai PPPK punya tjpph = ' + a.tjpph + ' (PPh PPPK tidak ditanggung pemerintah, harusnya 0)');
    const umum = ['tjupns', 'tjstruk', 'tjfungs'].filter(function (k) { return a[k] !== 0; });
    if (umum.length > 1) peringatan.push('Lebih dari satu tunjangan umum/struktural/fungsional terisi: ' + umum.join(', '));
    norm = Object.assign({ upload_id: '', status_data: 'AKTIF', id_pegawai: id, nama: nama, status_pegawai: st, bulan: opsi.bulan, tahun: opsi.tahun, kdsatker: teksSel_(r.kdsatker), nogaji: teksSel_(r.nogaji), label_batch: opsi.label_batch || '' }, a);
  } else if (kode === 'tukin') {
    const p = { bulan_awal: parseAngka(r.bulan_awal), tahun_awal: parseAngka(r.tahun_awal), bulan_akhir: parseAngka(r.bulan_akhir), tahun_akhir: parseAngka(r.tahun_akhir) };
    const ok = Object.keys(p).every(function (k) { return Number.isInteger(p[k]); });
    if (!ok) error.push('Periode tukin (bulan_awal/tahun_awal/bulan_akhir/tahun_akhir) tidak valid');
    else if (p.tahun_akhir * 12 + p.bulan_akhir < p.tahun_awal * 12 + p.bulan_awal) error.push('Periode tukin terbalik: akhir lebih awal dari awal');
    const hitung = a.kotor - a.potongan - a.pajak + a.tunj_pajak;
    if (Math.abs(a.bersih_2 - hitung) > 1) peringatan.push('bersih_2 (' + a.bersih_2 + ') tidak sama dengan kotor - potongan - pajak + tunj_pajak (' + hitung + ')');
    if (st === 'PPPK' && a.tunj_pajak !== 0) peringatan.push('Pegawai PPPK punya tunj_pajak = ' + a.tunj_pajak + ' (harusnya 0)');
    norm = Object.assign({ upload_id: '', status_data: 'AKTIF', id_pegawai: id, nama: nama, status_pegawai: st, bulan: opsi.bulan, tahun: opsi.tahun, kdsatker: teksSel_(r.kdsatker),
      nomor_tukin: teksSel_(r.nomor_tukin), bulan_awal: p.bulan_awal, tahun_awal: p.tahun_awal, bulan_akhir: p.bulan_akhir, tahun_akhir: p.tahun_akhir,
      kali_pembayaran: teksSel_(r.kali_pembayaran), label_batch: opsi.label_batch || '' }, a);
  } else if (kode === 'makan_pns' || kode === 'makan_pppk') {
    if (m && st !== J.jenisPeg) peringatan.push('Status di master (' + st + ') tidak sesuai jenis file (' + J.jenisPeg + ')');
    norm = Object.assign({ upload_id: '', status_data: 'AKTIF', id_pegawai: id, nama: nama, bulan: opsi.bulan, tahun: opsi.tahun, kdsatker: teksSel_(r.kdsatker), jenis_pegawai: J.jenisPeg, nomor_uang_makan: teksSel_(r[J.kNo]), label_batch: opsi.label_batch || '' }, a);
  } else if (kode === 'pjlp') {
    if (m && st !== 'PJLP') peringatan.push('Status di master (' + st + ') tidak sesuai jenis file (PJLP)');
    norm = Object.assign({ upload_id: '', status_data: 'AKTIF', id_pegawai: id, nama: nama, bulan: opsi.bulan, tahun: opsi.tahun,
      jabatan: teksSel_(r.jabatan), nama_bank: teksSel_(r.nama_bank), rekening: teksSel_(r.rekening) }, a);
  }

  // Kunci data: cegah data yang sama terhitung dua kali, di file ini maupun di upload lain
  if (norm && id) {
    kunci = J.kunciNorm(norm);
    if (ctx.kunciAda && ctx.kunciAda[kunci]) error.push('Data yang sama (' + kunci + ') sudah tersimpan di upload lain');
  }

  // RAW: simpan apa adanya sesuai header asli (kolom yang tidak ada di file dikosongkan)
  const raw = {};
  J.header.forEach(function (h) {
    const v = r[h] === undefined ? '' : r[h];
    raw[h] = KOLOM_TEKS.indexOf(h) >= 0 ? teksSel_(v) : v;
  });
  return { error: error, peringatan: peringatan, norm: norm, raw: raw, id: id, nama: nama, kunci: kunci, bulanCocok: bulanCocok };
}

// ===== Proses seluruh file =====
// values = array 2 dimensi (dari XLSX atau CSV). Tidak menyimpan apa pun.
function prosesUpload(kode, values, opsi, ctx) {
  const J = JENIS_DATA[kode];
  const hasil = { jenis: kode, baris_header: null, kolom_hilang: [], kolom_diabaikan: [], total: 0, valid: [], error: [], peringatan: [], ringkasan: {}, contoh: [], peringatan_file: [] };
  if (!values || !values.length) { hasil.kolom_hilang = J.wajib.slice(); return hasil; }
  const idx = cariHeader(values, J.wajib);
  const header = values[idx].map(normHeader_);
  hasil.baris_header = idx + 1;
  hasil.kolom_hilang = J.wajib.filter(function (w) { return header.indexOf(w) < 0; });
  hasil.kolom_diabaikan = header.filter(function (h) { return h && J.header.indexOf(h) < 0; });
  if (hasil.kolom_hilang.length) return hasil;

  const lihat = {}, pegawaiUnik = {};
  let barisBulanDiFile = 0, barisCocok = 0;
  values.slice(idx + 1).forEach(function (sel, i) {
    if (kosongSemua_(sel)) return;
    hasil.total++;
    const noBaris = idx + 2 + i;
    const r = {};
    header.forEach(function (h, j) { if (h) r[h] = sel[j] === undefined ? '' : sel[j]; });
    const v = validasiBarisUpload(kode, r, opsi, ctx);
    if (J.cekBulan === 'info') { barisBulanDiFile++; if (v.bulanCocok) barisCocok++; }
    if (v.id) {
      if (lihat[v.kunci]) v.error.push('Data ganda dengan baris ' + lihat[v.kunci] + ' di file ini');
      else lihat[v.kunci] = noBaris;
    }
    if (v.error.length) hasil.error.push({ baris: noBaris, id: v.id, nama: v.nama, pesan: v.error.join('; ') });
    else {
      hasil.valid.push({ no: noBaris, raw: v.raw, norm: v.norm });
      pegawaiUnik[v.id] = true;
    }
    v.peringatan.forEach(function (p) { hasil.peringatan.push({ baris: noBaris, id: v.id, pesan: p }); });
  });

  if (barisBulanDiFile > 0 && barisCocok === 0) {
    hasil.peringatan_file.push('Tidak ada satu pun baris berbulan ' + opsi.bulan + '/' + opsi.tahun + ' di file ini. Pastikan bulan realisasi yang dipilih sudah benar.');
  }

  const jumlah = {};
  J.jumlah.forEach(function (k) {
    jumlah[k] = Math.round(hasil.valid.reduce(function (t, x) { return t + (Number(x.norm[k]) || 0); }, 0) * 100) / 100;
  });
  hasil.ringkasan = { pegawai_unik: Object.keys(pegawaiUnik).length, jumlah: jumlah };
  hasil.contoh = hasil.valid.slice(0, 5).map(function (x) {
    const o = {}; J.tampil.forEach(function (k) { o[k] = x.norm[k]; }); return o;
  });
  return hasil;
}

// ===== Rencana jika data bulan yang sama sudah ada =====
// aktifLama: [{_baris, id_pegawai, upload_id}] = baris AKTIF lama pada unit (jenis, bulan, tahun[, label batch]) yang sama
// aksi: 'replace' (semua data lama diganti) | 'revisi' (hanya pegawai yang ada di file baru diganti) | 'batal'
function rencanaDuplikat(aksi, aktifLama, normBaru) {
  if (!aktifLama.length) return { batal: false, tandai: [], upload_lama: [] };
  if (aksi === 'batal') return { batal: true, tandai: [], upload_lama: [] };
  let tandai;
  if (aksi === 'replace') {
    tandai = aktifLama.map(function (x) { return { baris: x._baris, status: 'DIGANTI', upload_id: x.upload_id }; });
  } else if (aksi === 'revisi') {
    const baru = {};
    normBaru.forEach(function (n) { baru[String(n.id_pegawai)] = true; });
    tandai = aktifLama.filter(function (x) { return baru[String(x.id_pegawai)]; })
      .map(function (x) { return { baris: x._baris, status: 'DIREVISI', upload_id: x.upload_id }; });
  } else {
    throw new Error('Aksi duplikat tidak dikenal: ' + aksi);
  }
  const u = {};
  tandai.forEach(function (t) { u[t.upload_id] = true; });
  return { batal: false, tandai: tandai, upload_lama: Object.keys(u) };
}

// Cegah "formula injection": teks dari file yang diawali = atau @ (atau +/- diikuti bukan angka) diberi tanda petik
function amanSel_(v) {
  if (typeof v !== 'string') return v;
  return /^[=@]/.test(v) || /^[+\-][^\d.,\s]/.test(v) ? "'" + v : v;
}