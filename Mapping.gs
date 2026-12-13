/**
 * SDMA Assistant - Mesin mapping & rekonsiliasi (fungsi murni, tanpa akses Sheets).
 * Tidak menghitung pajak/gaji. Hanya: baca angka -> jumlahkan sesuai mapping -> cocokkan.
 */

// Ubah teks/angka dari CSV jadi number. Kosong = 0. Tidak valid = NaN.
// Aturan: "1.234.567,89" dan "1,234,567.89" dikenali; "1.234" dianggap 1234 (ribuan, konteks Rupiah).
function parseAngka(v) {
  if (v === null || v === undefined || v === '') return 0;
  if (typeof v === 'number') return isFinite(v) ? v : NaN;
  let s = String(v).trim().replace(/\s/g, '').replace(/^Rp\.?/i, '');
  if (s === '') return 0;
  let neg = false;
  if (/^\(.*\)$/.test(s)) { neg = true; s = s.slice(1, -1); }
  if (s.charAt(0) === '-') { neg = true; s = s.slice(1); }
  const dot = s.lastIndexOf('.'), com = s.lastIndexOf(',');
  if (dot > -1 && com > -1) {
    s = com > dot ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  } else if (com > -1) {
    const p = s.split(',');
    s = (p.length > 2 || p[p.length - 1].length === 3) ? s.replace(/,/g, '') : s.replace(',', '.');
  } else if (dot > -1) {
    const p = s.split('.');
    if (p.length > 2 || p[p.length - 1].length === 3) s = s.replace(/\./g, '');
  }
  if (!/^\d+(\.\d+)?$/.test(s)) return NaN;
  const n = parseFloat(s);
  return neg ? -n : n;
}

// Cek NIP/ID: harus teks, bukan notasi ilmiah (tanda Excel merusak NIP)
function cekNIP(v) {
  const s = String(v === null || v === undefined ? '' : v).trim().replace(/^'/, '');
  if (s === '') return { ok: false, error: 'NIP/ID kosong' };
  if (/e\+?\d+/i.test(s)) return { ok: false, error: 'NIP rusak (notasi ilmiah): ' + s };
  return { ok: true, nip: s };
}

function aktif_(v) { return v === true || v === 1 || String(v).toUpperCase() === 'TRUE' || String(v) === '1'; }
function bulat2_(x) { return Math.round(x * 100) / 100; }

// Jumlah satu kolom dari semua baris (multi-baris tukin otomatis dijumlah)
function ambilNilai_(data, sumber) {
  const b = String(sumber).split('.');
  if (b.length !== 2) throw new Error('Format sumber salah: "' + sumber + '" (harus tabel.kolom)');
  let total = 0;
  (data[b[0]] || []).forEach(function (r, i) {
    const n = parseAngka(r[b[1]]);
    if (isNaN(n)) throw new Error('Angka tidak valid di ' + sumber + ' baris ' + (i + 1) + ': "' + r[b[1]] + '"');
    total += n;
  });
  return total;
}

/**
 * jenis: 'ASN' / 'NON_ASN'
 * data : { gaji:[baris], tukin:[baris, ...], makan:[baris], nonasn:[baris] }  (boleh banyak baris per tabel)
 */
function hitungSurat(jenis, data, mappingRows, opsi) {
  const toleransi = Number((opsi && opsi.toleransi) || 0);
  const grup = { PENGHASILAN: {}, POTONGAN: {}, REKON: {} };
  const catatan = [];
  const tabelDipakai = {};

  mappingRows.filter(function (m) { return String(m.jenis) === jenis && aktif_(m.aktif); }).forEach(function (m) {
    const g = grup[m.bagian];
    if (!g) return;
    const k = m.urutan + '|' + m.komponen;
    if (!g[k]) g[k] = { urutan: Number(m.urutan), komponen: m.komponen, nilai: 0, sumber: [] };
    if (m.sumber) {
      const n = ambilNilai_(data, m.sumber);
      g[k].nilai += n;
      g[k].sumber.push(m.sumber + '=' + n);
      if (m.bagian !== 'REKON') tabelDipakai[String(m.sumber).split('.')[0]] = true;
    }
  });

  function daftar(g) {
    return Object.keys(g).map(function (k) { g[k].nilai = bulat2_(g[k].nilai); return g[k]; })
      .sort(function (a, b) { return a.urutan - b.urutan; });
  }
  const penghasilan = daftar(grup.PENGHASILAN);
  const potongan = daftar(grup.POTONGAN);
  const rekon = daftar(grup.REKON);
  const jumlah = function (arr) { return bulat2_(arr.reduce(function (t, x) { return t + x.nilai; }, 0)); };

  Object.keys(tabelDipakai).forEach(function (t) {
    const n = (data[t] || []).length;
    if (n === 0) catatan.push('Data "' + t + '" tidak ditemukan untuk pegawai ini (dihitung 0).');
    if (n > 1) catatan.push('Data "' + t + '" ada ' + n + ' baris, dijumlahkan.');
  });

  const bruto = jumlah(penghasilan), pengurangan = jumlah(potongan);
  const netto = bulat2_(bruto - pengurangan);
  let nettoSumber = null, selisih = null, status = 'TIDAK_DICEK';
  if (rekon.length) {
    nettoSumber = jumlah(rekon);
    selisih = bulat2_(netto - nettoSumber);
    status = Math.abs(selisih) <= toleransi ? 'COCOK' : 'SELISIH';
    if (status === 'SELISIH') catatan.push('Netto surat ' + netto + ' berbeda ' + selisih + ' dari data sumber ' + nettoSumber + '. Cek mapping / kolom yang belum dimapping.');
  }
  return { jenis: jenis, penghasilan: penghasilan, potongan: potongan, bruto: bruto, pengurangan: pengurangan,
           netto: netto, netto_sumber: nettoSumber, selisih: selisih, status: status, catatan: catatan };
}

if (typeof module !== 'undefined') { module.exports = { parseAngka: parseAngka, cekNIP: cekNIP, hitungSurat: hitungSurat }; }