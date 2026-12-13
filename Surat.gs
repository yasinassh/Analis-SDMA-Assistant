/**
 * SDMA Assistant - Fase 1B: logika surat keterangan penghasilan (fungsi murni, tanpa akses Sheets/Drive/Docs).
 * Isi: format angka & tanggal, nomor surat, isi placeholder template, dukungan {{TTD_PEJABAT}}, pemeriksaan kelengkapan data.
 * Butuh: Mapping.gs (hitungSurat, parseAngka).
 */

const NAMA_BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

// Placeholder khusus berbasis gambar (diproses oleh sisipkanTtdDocs_ di SuratData.gs sebelum cariSisaPlaceholder dipanggil)
const PLACEHOLDER_GAMBAR = ['TTD_PEJABAT', 'LOGO_KEMENTERIAN'];

// 1234567.5 -> "1.234.567,50" ; negatif diawali "-"
function formatRupiah(n) {
  n = Number(n);
  if (!isFinite(n)) return '';
  const neg = n < 0;
  const sen = Math.round(Math.abs(n) * 100);
  const bulat = Math.floor(sen / 100), sisa = sen % 100;
  let s = String(bulat).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  if (sisa) s += ',' + ('0' + sisa).slice(-2);
  return (neg ? '-' : '') + s;
}

function namaBulan(b) { return NAMA_BULAN[Number(b) - 1] || ''; }

// "2026-11-26" -> "26 November 2026"; tidak valid -> null
function tanggalIndo(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || '').trim());
  if (!m) return null;
  const th = +m[1], bl = +m[2], tg = +m[3];
  const d = new Date(Date.UTC(th, bl - 1, tg));
  if (d.getUTCFullYear() !== th || d.getUTCMonth() !== bl - 1 || d.getUTCDate() !== tg) return null;
  return tg + ' ' + NAMA_BULAN[bl - 1] + ' ' + th;
}

// Susun nomor surat dari format di konfigurasi. Placeholder tidak dikenal / kosong = error (jangan menebak).
function susunNomorSurat(format, v) {
  return String(format).replace(/\{([a-z_0-9]+)\}/g, function (semua, k) {
    if (!(k in v)) throw new Error('Placeholder nomor surat tidak dikenal: {' + k + '}');
    if (v[k] === '' || v[k] === null || v[k] === undefined) throw new Error('Nilai untuk {' + k + '} masih kosong (cek Pengaturan / Satuan Kerja)');
    return String(v[k]);
  });
}

// Nomor urut berikutnya per (jenis surat + satker + tahun). Semua status ikut dihitung (termasuk VOID): nomor tidak dipakai ulang.
function nomorUrutBerikut(rows, jenis, kodeSatker, tahun, mulai) {
  let maks = 0, ada = false;
  rows.forEach(function (r) {
    if (String(r.jenis_surat) === String(jenis) && String(r.kode_satker) === String(kodeSatker) && Number(r.tahun) === Number(tahun)) {
      ada = true;
      maks = Math.max(maks, Number(r.nomor_urut) || 0);
    }
  });
  if (ada) return maks + 1;
  const m = Math.floor(Number(mulai));
  return m >= 1 ? m : 1;
}

// Nilai pengganti untuk String.replace/Docs.replaceText: "$" dan "\" harus di-escape
function escapeReplacement(s) { return String(s).replace(/\\/g, '\\\\').replace(/\$/g, '\\$'); }

// Cari {{PLACEHOLDER}} yang belum terisi dalam sebuah teks.
// Parameter opsional "abaikan" (array nama placeholder, mis. ['TTD_PEJABAT'] atau ['{{TTD_PEJABAT}}'])
// mengecualikan placeholder yang memang diproses oleh tahap lain.
// Jika dipanggil tanpa "abaikan" (setelah sisipkanTtdDocs_ dijalankan), {{TTD_PEJABAT}} yang masih tertinggal tetap terdeteksi.
function cariSisaPlaceholder(teks, abaikan) {
  const kecualikan = {};
  (abaikan || []).forEach(function (k) {
    const bersih = String(k || '').replace(/^\{\{|\}\}$/g, '').trim();
    if (bersih) kecualikan['{{' + bersih + '}}'] = true;
  });
  const hasil = {};
  (String(teks || '').match(/\{\{[A-Z0-9_]+\}\}/g) || []).forEach(function (x) {
    if (!kecualikan[x]) hasil[x] = true;
  });
  return Object.keys(hasil);
}

// Peta {{PLACEHOLDER}} -> teks untuk template Google Docs. Komponen mengikuti urutan & nama di Mapping_Komponen.
// Catatan: {{TTD_PEJABAT}} tidak dimasukkan ke map teks karena ditangani sebagai gambar/ruang kosong oleh sisipkanTtdDocs_ di SuratData.gs.
// p = { nomor_surat, pegawai:{nip,nama,pangkat_gol,jabatan,nama_bank}, hasil (keluaran hitungSurat), konfig:{kota,nama_ditjen,nama_kementerian},
//       satker:{nama_satker}, pejabat:{nama,nip,jabatan}, bulan, tahun, tanggal_surat }
function bangunPlaceholder(p) {
  const peringatan = [];
  const kosong = function (v) { return v === null || v === undefined || String(v).trim() === ''; };
  const ambil = function (v, label) { if (kosong(v)) { peringatan.push(label + ' kosong di Data Pegawai'); return '-'; } return String(v).trim(); };
  const tgl = p.tanggal_surat ? tanggalIndo(p.tanggal_surat) : '';
  const h = p.hasil;
  const peg = p.pegawai, kf = p.konfig || {}, pj = p.pejabat || {};
  const unitSurat = (p.satker && (p.satker.nama_unit_surat || p.satker.nama_satker)) || '';
  const m = {
    NOMOR_SURAT: String(p.nomor_surat || ''),
    NAMA_KEMENTERIAN: String(kf.nama_kementerian || '').toUpperCase(),
    NAMA_DITJEN: String(kf.nama_ditjen || '').toUpperCase(),
    NAMA_SATKER: String((p.satker && p.satker.nama_satker) || ''),
    NAMA_UNIT_SURAT: String(unitSurat).toUpperCase(),
    ALAMAT_KOP: String(kf.alamat_kop || ''),
    NAMA: String(peg.nama || ''),
    NIP: String(peg.nip || ''),
    PANGKAT_GOL: ambil(peg.pangkat_gol, 'Pangkat/Gol'),
    JABATAN: ambil(peg.jabatan, 'Jabatan'),
    NAMA_BANK: ambil(peg.nama_bank, 'Nama bank'),
    GAJI_POKOK: h.penghasilan.length ? formatRupiah(h.penghasilan[0].nilai) : '0',
    BULAN: namaBulan(p.bulan),
    TAHUN: String(p.tahun),
    TANGGAL_SURAT: tgl || '',
    KOTA: String(kf.kota || ''),
    NAMA_PEJABAT: String(pj.nama || ''),
    NIP_PEJABAT: String(pj.nip || ''),
    JABATAN_PEJABAT: String(pj.jabatan || ''),
    JUMLAH_BRUTO: formatRupiah(h.bruto),
    JUMLAH_PENGURANGAN: formatRupiah(h.pengurangan),
    JUMLAH_NETTO: formatRupiah(h.netto)
  };
  for (let i = 1; i <= 10; i++) {
    const x = h.penghasilan[i - 1];
    m['P' + i + '_NAMA'] = x ? x.komponen : '';
    m['P' + i] = x ? formatRupiah(x.nilai) : '';
  }
  for (let i = 1; i <= 6; i++) {
    const x = h.potongan[i - 1];
    m['POT' + i + '_NAMA'] = x ? x.komponen : '';
    m['POT' + i] = x ? formatRupiah(x.nilai) : '';
  }
  return { map: m, peringatan: peringatan, gambar: PLACEHOLDER_GAMBAR.slice() };
}

// Kelengkapan data per pegawai aktif untuk satu bulan realisasi.
// inp = { pegawai:[{nip_atau_id,nama,status_pegawai,kode_satker,aktif}], gaji:[], tukin:[], makan:[], pjlp:[], mapping:[], toleransi }
// Keluaran: { baris:[...], ringkasan:{...} }
function hitungKelengkapan(inp) {
  const per = function (arr) { const o = {}; (arr || []).forEach(function (r) { const k = String(r.id_pegawai); (o[k] = o[k] || []).push(r); }); return o; };
  const G = per(inp.gaji), T = per(inp.tukin), M = per(inp.makan), P = per(inp.pjlp);
  const opsi = { toleransi: Number(inp.toleransi) || 0 };
  const baris = [];
  const rs = { aktif: { PNS: 0, PPPK: 0, PJLP: 0 }, punya_gaji: 0, punya_tukin: 0, punya_makan: 0, punya_pjlp: 0, lengkap: 0, belum_lengkap: 0, selisih: 0, bruto: 0, pengurangan: 0, netto: 0, dikecualikan: 0 };
  inp.pegawai.forEach(function (pg) {
    if (!(pg.aktif === true || String(pg.aktif).toUpperCase() === 'TRUE')) return;
    const id = String(pg.nip_atau_id);
    const st = pg.status_pegawai === 'NON_ASN' ? 'PJLP' : pg.status_pegawai;
    const b = { id: id, nama: pg.nama, status: st, kode_satker: String(pg.kode_satker), kurang: [], eligible: false, hasil: null, error: '', ada: {} };
    let jenis, data;
    if (st === 'PJLP') {
      b.ada.pjlp = !!P[id]; if (!b.ada.pjlp) b.kurang.push('data PJLP');
      jenis = 'NON_ASN'; data = { nonasn: P[id] || [] }; b.eligible = b.ada.pjlp;
    } else if (st === 'PNS' || st === 'PPPK') {
      b.ada.gaji = !!G[id]; b.ada.tukin = !!T[id]; b.ada.makan = !!M[id];
      if (!b.ada.gaji) b.kurang.push('gaji'); if (!b.ada.tukin) b.kurang.push('tukin'); if (!b.ada.makan) b.kurang.push('uang makan');
      jenis = 'ASN'; data = { gaji: G[id] || [], tukin: T[id] || [], makan: M[id] || [] }; b.eligible = b.ada.gaji;
    } else { rs.dikecualikan++; return; } // mis. PPPK Paruh Waktu: belum ada format surat penghasilan
    if (rs.aktif[st] !== undefined) rs.aktif[st]++;
    if (b.ada.gaji) rs.punya_gaji++; if (b.ada.tukin) rs.punya_tukin++; if (b.ada.makan) rs.punya_makan++; if (b.ada.pjlp) rs.punya_pjlp++;
    if (b.kurang.length) rs.belum_lengkap++; else rs.lengkap++;
    if (b.eligible) {
      try {
        b.hasil = hitungSurat(jenis, data, inp.mapping, opsi);
        rs.bruto += b.hasil.bruto; rs.pengurangan += b.hasil.pengurangan; rs.netto += b.hasil.netto;
        if (b.hasil.status === 'SELISIH') rs.selisih++;
      } catch (e) { b.error = e.message; b.eligible = false; }
    }
    baris.push(b);
  });
  ['bruto', 'pengurangan', 'netto'].forEach(function (k) { rs[k] = Math.round(rs[k] * 100) / 100; });
  return { baris: baris, ringkasan: rs };
}