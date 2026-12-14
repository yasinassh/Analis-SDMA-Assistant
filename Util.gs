// Penanda versi untuk pemeriksa file di Beranda (Paket 8). Naikkan bila file ini diganti di paket berikutnya.
var VERSI_BERKAS_UTIL = 8;

/**
 * SDMA Assistant - Utilitas Umum (fungsi murni tanpa akses Sheets/Drive)
 * Isi: parsing CSV (koma/titik koma), parsing tanggal, ekstrak ID Drive, validasi & import Master Pegawai.
 */

// Parsing CSV mendukung pemisah koma (,) atau titik koma (;), BOM UTF-8, dan nilai bertanda kutip
function parseCSV(teks) {
  let s = String(teks === null || teks === undefined ? '' : teks).replace(/^\uFEFF/, '');
  if (!s.trim()) return [];
  const barisPertama = s.split(/\r?\n/)[0] || '';
  const jmlKoma = (barisPertama.match(/,/g) || []).length;
  const jmlTitikKoma = (barisPertama.match(/;/g) || []).length;
  const delim = jmlTitikKoma > jmlKoma ? ';' : ',';

  const hasil = [];
  let baris = [], sel = '', dalamKutip = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i], lanjut = s[i + 1];
    if (dalamKutip) {
      if (c === '"' && lanjut === '"') { sel += '"'; i++; }
      else if (c === '"') dalamKutip = false;
      else sel += c;
    } else {
      if (c === '"') dalamKutip = true;
      else if (c === delim) { baris.push(sel); sel = ''; }
      else if (c === '\r' && lanjut === '\n') { baris.push(sel); hasil.push(baris); baris = []; sel = ''; i++; }
      else if (c === '\n' || c === '\r') { baris.push(sel); hasil.push(baris); baris = []; sel = ''; }
      else sel += c;
    }
  }
  if (sel.length || baris.length) { baris.push(sel); hasil.push(baris); }
  return hasil.filter(function (r) { return r.some(function (v) { return String(v).trim() !== ''; }); });
}

// Parse tanggal ke format ISO yyyy-mm-dd. Kosong -> ''. Tidak valid -> null.
function parseTanggal(v) {
  if (v === null || v === undefined || String(v).trim() === '') return '';
  if (v instanceof Date) {
    if (isNaN(v.getTime())) return null;
    return v.getFullYear() + '-' + ('0' + (v.getMonth() + 1)).slice(-2) + '-' + ('0' + v.getDate()).slice(-2);
  }
  const s = String(v).trim();
  let y, m, d;
  let match = /^(\d{4})[-\/](\d{1,2})[-\/](\d{1,2})$/.exec(s);
  if (match) { y = +match[1]; m = +match[2]; d = +match[3]; }
  else {
    match = /^(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})$/.exec(s);
    if (!match) return null;
    d = +match[1]; m = +match[2]; y = +match[3];
  }
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null;
  return y + '-' + ('0' + m).slice(-2) + '-' + ('0' + d).slice(-2);
}

// Ekstrak ID file/folder dari URL Google Drive/Docs atau langsung ID mentah
function ekstrakIdDrive(input) {
  const s = String(input || '').trim();
  if (!s) return '';
  const pola = [
    /\/d\/([a-zA-Z0-9_-]{20,})/,
    /\/folders\/([a-zA-Z0-9_-]{20,})/,
    /[?&]id=([a-zA-Z0-9_-]{20,})/,
    /^([a-zA-Z0-9_-]{20,})$/
  ];
  for (let i = 0; i < pola.length; i++) {
    const m = pola[i].exec(s);
    if (m) return m[1];
  }
  return '';
}

function normStatusPegawai_(s) {
  const v = String(s || '').trim().toUpperCase().replace(/[\s_-]+/g, ' ');
  if (v === 'PNS') return 'PNS';
  if (v === 'PPPK') return 'PPPK';
  if (v === 'PPPK PARUH WAKTU' || v === 'PPPK PW' || v === 'P3K PW') return 'PPPK Paruh Waktu';
  if (v === 'PJLP' || v === 'NON ASN' || v === 'NONASN') return 'PJLP';
  return '';
}

const KOLOM_TGL_PEGAWAI = [
  'tanggal_lahir', 'tmt_cpns_atau_awal', 'tmt_pangkat_terakhir',
  'tmt_kgb_terakhir', 'tmt_jenjang_jf', 'tmt_masuk_unit', 'akhir_kontrak_pppk_pjlp',
  'tmt_masuk_ditjen', 'tanggal_keluar'
];

// Kolom Data_Pegawai yang dikenali impor/form: definisi + kolom dashboard (Paket 3).
function kolomPegawaiDikenal_() {
  return DEFINISI_SHEET.Data_Pegawai.concat(typeof KOLOM_PEGAWAI_DASHBOARD !== 'undefined' ? KOLOM_PEGAWAI_DASHBOARD : []);
}

// Validasi satu baris Master Pegawai
function validasiPegawai(o, ctx) {
  const error = [], peringatan = [], data = {};
  const n = cekNIP(o.nip_atau_id);
  if (!n.ok) error.push(n.error);
  else data.nip_atau_id = n.nip;

  const nama = String(o.nama || '').trim();
  if (!nama) error.push('Nama wajib diisi');
  else data.nama = nama;

  const st = normStatusPegawai_(o.status_pegawai);
  if (!st) error.push('status_pegawai tidak valid (gunakan: PNS, PPPK, PPPK Paruh Waktu, atau PJLP)');
  else data.status_pegawai = st;

  const satker = String(o.kode_satker || '').trim();
  if (!satker) error.push('kode_satker wajib diisi');
  else if (ctx && ctx.satkerAda && !ctx.satkerAda[satker]) error.push('kode_satker "' + satker + '" belum terdaftar di Daftar Satuan Kerja');
  else data.kode_satker = satker;

  // Salin kolom lain yang ada
  const kolomLain = kolomPegawaiDikenal_().filter(function (k) {
    return ['nip_atau_id', 'nama', 'status_pegawai', 'kode_satker'].indexOf(k) < 0;
  });
  kolomLain.forEach(function (k) {
    if (o[k] === undefined) return;
    if (k === 'aktif') {
      const s = String(o[k]).trim().toLowerCase();
      data.aktif = (o[k] === true || s === 'true' || s === '1' || s === 'ya' || s === 'aktif' || s === '');
    } else if (KOLOM_TGL_PEGAWAI.indexOf(k) >= 0) {
      const tgl = parseTanggal(o[k]);
      if (tgl === null) peringatan.push(k + ' tidak valid ("' + o[k] + '"), dikosongkan');
      else data[k] = tgl;
    } else {
      data[k] = String(o[k] === null ? '' : o[k]).trim();
    }
  });

  return { data: data, error: error, peringatan: peringatan };
}

// Kelompok impor: 'ASN' = PNS, PPPK, PPPK Paruh Waktu; 'PJLP' = PJLP (bukan ASN). Kosong = semua.
function kelompokImportPegawai_(status) {
  return String(status || '').toUpperCase() === 'PJLP' ? 'PJLP' : 'ASN';
}

// Proses CSV Import Master Pegawai. jenis: '' | 'ASN' | 'PJLP'. Baris di luar jenis yang dipilih dilewati, bukan error.
function prosesImportPegawai(teks, ctx, jenis) {
  jenis = jenis === 'ASN' || jenis === 'PJLP' ? jenis : '';
  const wajib = ['nip_atau_id', 'nama', 'status_pegawai', 'kode_satker'];
  const dikenal = kolomPegawaiDikenal_();
  const rows = parseCSV(teks);
  const res = {
    kolom_hilang: [], kolom_diabaikan: [], total: 0,
    valid: [], error: [], peringatan: [], baru: 0, sudah_ada: 0,
    jenis: jenis, per_status: {}, beda_jenis: 0, contoh_beda_jenis: []
  };
  if (!rows.length) { res.kolom_hilang = wajib.slice(); return res; }
  const header = rows[0].map(function (h) { return String(h || '').trim().toLowerCase().replace(/\s+/g, '_'); });
  res.kolom_hilang = wajib.filter(function (w) { return header.indexOf(w) < 0; });
  res.kolom_diabaikan = header.filter(function (h) { return h && dikenal.indexOf(h) < 0; });
  if (res.kolom_hilang.length) return res;

  const lihat = {};
  rows.slice(1).forEach(function (sel, i) {
    const noBaris = i + 2;
    res.total++;
    const obj = {};
    header.forEach(function (h, j) { if (h && dikenal.indexOf(h) >= 0) obj[h] = sel[j] === undefined ? '' : sel[j]; });
    const v = validasiPegawai(obj, ctx);
    if (v.data.nip_atau_id) {
      if (lihat[v.data.nip_atau_id]) v.error.push('Duplikat NIP/ID di baris ' + lihat[v.data.nip_atau_id]);
      else lihat[v.data.nip_atau_id] = noBaris;
    }
    if (!v.error.length && jenis && kelompokImportPegawai_(v.data.status_pegawai) !== jenis) {
      res.beda_jenis++;
      if (res.contoh_beda_jenis.length < 5) res.contoh_beda_jenis.push({ baris: noBaris, nama: v.data.nama, status_pegawai: v.data.status_pegawai });
      return;
    }
    if (!v.error.length) res.per_status[v.data.status_pegawai] = (res.per_status[v.data.status_pegawai] || 0) + 1;
    if (v.error.length) {
      res.error.push({ baris: noBaris, nip_atau_id: obj.nip_atau_id || '', nama: obj.nama || '', pesan: v.error.join('; ') });
    } else {
      res.valid.push(v.data);
      if (ctx.nipAda[v.data.nip_atau_id]) res.sudah_ada++; else res.baru++;
    }
    v.peringatan.forEach(function (p) { res.peringatan.push({ baris: noBaris, pesan: p }); });
  });
  return res;
}

function rencanaImport(validRows, ctx, mode) {
  const tambah = [], perbarui = [], lewati = [];
  validRows.forEach(function (d) {
    if (ctx.nipAda[d.nip_atau_id]) {
      if (mode === 'perbarui') perbarui.push(d);
      else lewati.push(d);
    } else {
      tambah.push(d);
    }
  });
  return { tambah: tambah, perbarui: perbarui, lewati: lewati };
}