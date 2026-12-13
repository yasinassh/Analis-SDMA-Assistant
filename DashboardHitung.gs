/**
 * SDMA Assistant - Dashboard kepegawaian: fungsi hitung MURNI (tanpa akses Sheets).
 * Diuji di Node: node uji/dashboard.test.js
 * Butuh: Mapping.gs (parseAngka).
 */

// ===== Golongan & batas pangkat =====
const GOL_RUANG_ = { I: ['a', 'b', 'c', 'd'], II: ['a', 'b', 'c', 'd'], III: ['a', 'b', 'c', 'd'], IV: ['a', 'b', 'c', 'd', 'e'] };
const AWAL_GOL_ = { I: 0, II: 4, III: 8, IV: 12 };

// "III/d", "Penata Tk I (III/d)", "IV-a" -> 1..17 (I/a = 1, IV/e = 17). Tak terbaca = 0.
function golKeAngka_(s) {
  const m = /(?:^|[^A-Za-z])(IV|III|II|I)\s*[\/\-]?\s*([a-e])(?![A-Za-z])/i.exec(String(s || ''));
  if (!m) return 0;
  const g = m[1].toUpperCase(), r = m[2].toLowerCase(), i = GOL_RUANG_[g].indexOf(r);
  return i < 0 ? 0 : AWAL_GOL_[g] + i + 1;
}

function angkaKeGol_(n) {
  const g = n > 12 ? 'IV' : n > 8 ? 'III' : n > 4 ? 'II' : 'I';
  return g + '/' + GOL_RUANG_[g][n - AWAL_GOL_[g] - 1];
}

// PP 99/2000 jo. PP 12/2002 Pasal 8: pangkat tertinggi kenaikan pangkat reguler menurut ijazah.
const BATAS_IJAZAH_ = { SD: 'II/a', SLTP: 'II/c', SLTP_KEJURUAN: 'II/d', SLTA: 'III/b', D1: 'III/b', D2: 'III/b', D3: 'III/c', D4: 'III/d', S1: 'III/d', S2: 'IV/a', PROFESI: 'IV/a', S3: 'IV/b' };
// Pangkat tertinggi per jenjang JF (PermenPANRB 1/2023).
const BATAS_JENJANG_JF_ = [
  [/ahli\s+utama/i, 'IV/e'], [/ahli\s+madya/i, 'IV/c'], [/ahli\s+muda/i, 'III/d'], [/ahli\s+pertama/i, 'III/b'],
  [/penyelia/i, 'III/d'], [/mahir/i, 'III/b'], [/terampil/i, 'II/d'], [/pemula/i, 'II/a']
];
const LABEL_PENDIDIKAN_ = { SD: 'SD', SLTP: 'SLTP', SLTP_KEJURUAN: 'SLTP kejuruan', SLTA: 'SLTA', D1: 'D-I', D2: 'D-II', D3: 'D-III', D4: 'D-IV', S1: 'S1', S2: 'S2', PROFESI: 'Dokter/Apoteker', S3: 'S3' };

function normPendidikan_(s) {
  const t = String(s || '').trim().toLowerCase().replace(/\s+/g, ' ');
  if (!t) return '';
  // S1 Kedokteran = S1; "Dokter"/"Dokter Spesialis"/"Apoteker"/"Profesi" = setara IV/a.
  if (/^(dokter|apoteker|profesi|spesialis)\b|^(pendidikan )?profesi/.test(t)) return 'PROFESI';
  if (/^(s\s*[-.]?\s*3|strata\s*(3|iii))\b|^doktor$|^doktor\b(?!andus)/.test(t)) return 'S3';
  if (/^(s\s*[-.]?\s*2|strata\s*(2|ii))\b|magister|master/.test(t)) return 'S2';
  if (/sarjana muda|akademi|^(d|diploma)\s*[-.]?\s*(3|iii)\b/.test(t)) return 'D3';
  if (/^(d|diploma)\s*[-.]?\s*(4|iv)\b/.test(t)) return 'D4';
  if (/^(s\s*[-.]?\s*1|strata\s*(1|i))\b|sarjana|doktorandus|^drs\b/.test(t)) return 'S1';
  if (/^(d|diploma)\s*[-.]?\s*(2|ii)\b/.test(t)) return 'D2';
  if (/^(d|diploma)\s*[-.]?\s*(1|i)\b/.test(t)) return 'D1';
  if (/(sltp|smp|mts|sekolah menengah pertama).*kejuruan/.test(t)) return 'SLTP_KEJURUAN';
  if (/slta|sma|smk|stm|smea|^ma\b|aliyah|sekolah menengah (atas|kejuruan)/.test(t)) return 'SLTA';
  if (/sltp|smp|mts|tsanawiyah|sekolah menengah pertama/.test(t)) return 'SLTP';
  if (/^sd\b|^mi\b|sekolah dasar|ibtidaiyah/.test(t)) return 'SD';
  return '';
}

// Batas efektif = yang lebih rendah antara batas ijazah dan batas jenjang JF.
function batasPangkat_(pendidikan, jenjangJf) {
  const kode = BATAS_IJAZAH_[pendidikan] ? pendidikan : normPendidikan_(pendidikan);
  const ij = kode ? BATAS_IJAZAH_[kode] : '';
  let jf = '';
  BATAS_JENJANG_JF_.some(function (b) { if (b[0].test(String(jenjangJf || ''))) { jf = b[1]; return true; } return false; });
  const a = ij ? golKeAngka_(ij) : 0, b = jf ? golKeAngka_(jf) : 0;
  if (!a && !b) return null;
  if (b && (!a || b < a)) return { batas: jf, angka: b, sebab: 'JENJANG_JF' };
  return { batas: ij, angka: a, sebab: 'IJAZAH' };
}

function statusDashboard_(s) {
  const v = String(s || '').trim().toUpperCase();
  if (v === 'PNS') return 'PNS';
  if (/^(PPPK|P3K)/.test(v)) return 'PPPK';
  if (v === 'PJLP' || v === 'NON_ASN' || v === 'NON ASN' || v === 'NONASN') return 'PJLP';
  return '';
}

// Hanya PNS (PPPK tidak punya kenaikan pangkat).
function plafonPegawai_(pg) {
  if (statusDashboard_(pg.status_pegawai) !== 'PNS') return { status: 'TIDAK_BERLAKU' };
  const pend = normPendidikan_(pg.pendidikan_terakhir), gol = golKeAngka_(pg.pangkat_gol);
  if (!pend || !gol) return { status: 'DATA_KOSONG', kurang: !pend ? 'pendidikan_terakhir' : 'pangkat_gol' };
  const b = batasPangkat_(pend, pg.jenjang_jf);
  return { status: gol >= b.angka ? 'DI_BATAS' : 'BELUM', batas: b.batas, sebab: b.sebab, gol: angkaKeGol_(gol), pendidikan: pend, pendidikan_label: LABEL_PENDIDIKAN_[pend] };
}

// ===== Realisasi per MAK =====
// Kolom bruto yang dihitung sebagai realisasi, per tabel sumber.
const KOLOM_REALISASI_ = {
  gaji: ['gjpokok', 'tjistri', 'tjanak', 'tjupns', 'tjstruk', 'tjfungs', 'tjdaerah', 'tjpencil', 'tjlain', 'tjkompen', 'pembul', 'tjberas', 'tjpph'],
  tukin: ['kotor', 'tunj_pajak'],
  makan: ['kotor'],
  nonasn: ['gaji_pokok']
};

function aktifBaris_(v) { return v === true || v === 1 || /^(true|1|ya)$/i.test(String(v).trim()); }
function angkaAman_(v) { const n = parseAngka(v); return isNaN(n) ? 0 : n; }
function nol12_() { return [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]; }

/**
 * sumber  : { gaji:[], tukin:[], makan:[], nonasn:[] } baris *_Normalized / NonASN_Bulanan
 * pemetaan: [{ status_pegawai:'PNS'|'PPPK'|'PJLP'|'SEMUA', sumber:'gaji.gjpokok', kode_mak, aktif }]
 * pagu    : [{ tahun, kode_mak, uraian, kelompok, pagu, aktif }]
 */
function rekapRealisasi_(sumber, pemetaan, pagu, tahun) {
  const peta = {};
  (pemetaan || []).forEach(function (p) {
    if (!aktifBaris_(p.aktif) || !String(p.kode_mak || '').trim()) return;
    const st = String(p.status_pegawai || 'SEMUA').trim().toUpperCase() || 'SEMUA';
    peta[(st === 'SEMUA' ? 'SEMUA' : statusDashboard_(st) || st) + '|' + String(p.sumber).trim()] = String(p.kode_mak).trim();
  });
  const mak = {}, urut = [], belum = {}, bulanAda = [false, false, false, false, false, false, false, false, false, false, false, false];
  const dapat = function (kode) {
    if (!mak[kode]) { mak[kode] = { kode: kode, uraian: '', kelompok: kode.slice(0, 2), pagu: 0, bulan: nol12_() }; urut.push(kode); }
    return mak[kode];
  };
  (pagu || []).forEach(function (p) {
    if (Number(p.tahun) !== Number(tahun) || !aktifBaris_(p.aktif)) return;
    const kode = String(p.kode_mak || '').trim();
    if (!kode) return;
    const m = dapat(kode);
    m.uraian = String(p.uraian || m.uraian);
    const kel = /^0*(\d{2})/.exec(String(p.kelompok || '').trim());
    if (kel) m.kelompok = kel[1];
    m.pagu += angkaAman_(p.pagu);
  });
  Object.keys(KOLOM_REALISASI_).forEach(function (tabel) {
    (sumber[tabel] || []).forEach(function (r) {
      if (r.status_data !== undefined && r.status_data !== 'AKTIF') return;
      if (Number(r.tahun) !== Number(tahun)) return;
      const b = Number(r.bulan);
      if (!(b >= 1 && b <= 12)) return;
      bulanAda[b - 1] = true;
      const st = tabel === 'nonasn' ? 'PJLP' : statusDashboard_(tabel === 'makan' ? r.jenis_pegawai : r.status_pegawai);
      KOLOM_REALISASI_[tabel].forEach(function (k) {
        const n = angkaAman_(r[k]);
        if (!n) return;
        const src = tabel + '.' + k, kode = peta[st + '|' + src] || peta['SEMUA|' + src];
        if (kode) { dapat(kode).bulan[b - 1] += n; return; }
        const kb = st + '|' + src;
        if (!belum[kb]) belum[kb] = { status: st, sumber: src, bulan: nol12_() };
        belum[kb].bulan[b - 1] += n;
      });
    });
  });
  urut.sort();
  // Ringkasan akun 51: persen serapan hanya dari MAK yang berpagu; MAK tanpa pagu disebut terpisah.
  const r51 = { pagu: 0, bulan_berpagu: nol12_(), bulan_semua: nol12_(), tanpa_pagu: [] };
  urut.forEach(function (k) {
    const m = mak[k];
    if (m.kelompok !== '51') return;
    r51.pagu += m.pagu;
    m.bulan.forEach(function (v, i) { r51.bulan_semua[i] += v; if (m.pagu > 0) r51.bulan_berpagu[i] += v; });
    if (!(m.pagu > 0) && m.bulan.some(function (v) { return v; })) r51.tanpa_pagu.push(k);
  });
  return { bulan_ada: bulanAda, mak: urut.map(function (k) { return mak[k]; }), belum_dipetakan: Object.keys(belum).map(function (k) { return belum[k]; }), ringkas51: r51 };
}

// ===== Pegawai masuk & keluar =====
function tahunDari_(v) {
  if (Object.prototype.toString.call(v) === '[object Date]') return isNaN(v.getTime()) ? 0 : v.getFullYear();
  const t = String(v || '').trim();
  let m = /^(\d{4})-\d{1,2}-\d{1,2}/.exec(t);
  if (m) return +m[1];
  m = /^\d{1,2}[\/\-.]\d{1,2}[\/\-.](\d{4})/.exec(t);
  return m ? +m[1] : 0;
}

function alasanKeluar_(s) {
  const t = String(s || '').toLowerCase();
  if (/resign|undur|permintaan sendiri/.test(t)) return 'MENGUNDURKAN_DIRI';
  if (/meninggal|wafat|tewas/.test(t)) return 'MENINGGAL';
  if (/mutasi|pindah/.test(t)) return 'MUTASI_KELUAR';
  if (/pensiun|bup/.test(t)) return 'PENSIUN';
  return 'LAINNYA';
}

// ASN saja (PJLP mengikuti masa kontrak). Hasil per alasan per kode_satker.
function rekapMutasi_(pegawai, tahun) {
  const o = { masuk: { BARU: {}, MUTASI_MASUK: {} }, keluar: { MENGUNDURKAN_DIRI: {}, MENINGGAL: {}, MUTASI_KELUAR: {}, PENSIUN: {}, LAINNYA: {} }, tanpa_tanggal: 0 };
  const tambah = function (grup, k, satker) { grup[k][satker] = (grup[k][satker] || 0) + 1; };
  (pegawai || []).forEach(function (p) {
    const st = statusDashboard_(p.status_pegawai);
    if (st !== 'PNS' && st !== 'PPPK') return;
    const satker = String(p.kode_satker || '');
    const tm = String(p.tmt_masuk_ditjen || '').trim() ? p.tmt_masuk_ditjen : p.tmt_cpns_atau_awal;
    if (tahunDari_(tm) === Number(tahun)) tambah(o.masuk, /mutasi|pindah/i.test(String(p.jenis_masuk || '')) ? 'MUTASI_MASUK' : 'BARU', satker);
    const tk = tahunDari_(p.tanggal_keluar);
    if (tk === Number(tahun)) tambah(o.keluar, alasanKeluar_(p.alasan_keluar), satker);
    else if (!tk && !aktifBaris_(p.aktif)) o.tanpa_tanggal++;
  });
  return o;
}

// ===== Susun payload dashboard =====
const URUT_PLAFON_ = ['SD', 'SLTP', 'SLTP_KEJURUAN', 'SLTA', 'D1', 'D2', 'D3', 'D4', 'S1', 'S2', 'PROFESI', 'S3'];
const NAMA_BULAN_PENDEK_ = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

function tglPendek_(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ''));
  return m ? (+m[3]) + ' ' + NAMA_BULAN_PENDEK_[+m[2] - 1] + ' ' + m[1] : '';
}

/**
 * t: { hariIni:'yyyy-MM-dd', satker:[Daftar_Satuan_Kerja], pegawai:[Data_Pegawai], laporanJp:[Riwayat_Bangkom_JP],
 *      sumber, pemetaan, pagu, konfig:{hariAlert,bupDefault,targetPns,targetPppk}, prediksiAk:function(pg)->hasil hitungPrediksiAkPegawai_ }
 * Butuh: Karir.gs (hitungKarierPegawai, hitungRekapJP, adalahJf_).
 */
function susunDashboard_(t) {
  const hi = t.hariIni, tahun = Number(hi.slice(0, 4)), kf = t.konfig, bulanIni = hi.slice(0, 7);
  const aktif = (t.pegawai || []).filter(function (p) { return aktifBaris_(p.aktif); });

  // Satker: urutan Daftar_Satuan_Kerja (aktif), lalu kode yang hanya ada di Data_Pegawai.
  const satker = [], idx = {};
  (t.satker || []).forEach(function (s) {
    if (!aktifBaris_(s.aktif)) return;
    const k = String(s.kode_satker);
    idx[k] = satker.length; satker.push({ kode: k, nama: String(s.nama_satker || k), pns: 0, pppk: 0, pjlp: 0 });
  });
  aktif.forEach(function (p) {
    const k = String(p.kode_satker || '');
    if (idx[k] === undefined) { idx[k] = satker.length; satker.push({ kode: k, nama: k || '(tanpa satker)', pns: 0, pppk: 0, pjlp: 0 }); }
    const st = statusDashboard_(p.status_pegawai);
    if (st) satker[idx[k]][st.toLowerCase()]++;
  });

  const baris = function (p, ket, status, ok) { return { nip: String(p.nip_atau_id), nama: String(p.nama || ''), kode_satker: String(p.kode_satker || ''), ket: ket, status: status, ok: ok }; };
  const kp = [], kgb = [], plafon = [], jf = [], plafonKosong = {}, ringkas = {};
  let jfSiap = 0;
  aktif.forEach(function (p) {
    const st = statusDashboard_(p.status_pegawai);
    const h = hitungKarierPegawai(p, { hariIni: hi, hariAlert: kf.hariAlert, bupDefault: kf.bupDefault });
    if (/^(TERLAMBAT|H-)/.test(h.status_kp) && !/CEK AK/.test(h.status_kp)) {
      const telat = h.sisa_hari_kp < 0;
      kp.push(Object.assign(baris(p, 'Periode ' + tglPendek_(h.periode_kp_terdekat) + (p.pangkat_gol ? ', sekarang ' + p.pangkat_gol : ''), telat ? 'Terlambat' : 'Siap usul', !telat), { sisa: h.sisa_hari_kp }));
    }
    if (/^(TERLAMBAT|H-)/.test(h.status_kgb)) {
      const telat = h.sisa_hari_kgb < 0, ini = String(h.proyeksi_kgb_berikutnya).slice(0, 7) === bulanIni;
      kgb.push(Object.assign(baris(p, 'KGB ' + tglPendek_(h.proyeksi_kgb_berikutnya), telat ? 'Terlambat' : (ini ? 'Bulan ini' : 'Siapkan'), telat ? false : (ini ? false : null)), { sisa: h.sisa_hari_kgb }));
    }
    const pl = plafonPegawai_(p);
    if (pl.status === 'DATA_KOSONG') plafonKosong[String(p.kode_satker || '')] = (plafonKosong[String(p.kode_satker || '')] || 0) + 1;
    if (pl.status === 'DI_BATAS') {
      plafon.push(baris(p, pl.pendidikan_label + ', ' + pl.gol + (pl.sebab === 'JENJANG_JF' ? ' (batas jenjang JF ' + pl.batas + ')' : ''),
        pl.sebab === 'JENJANG_JF' ? 'Naik jenjang dulu' : (pl.pendidikan === 'S3' ? 'Batas tertinggi ijazah' : 'Penyesuaian ijazah / tugas belajar'), null));
      ringkas[pl.pendidikan] = (ringkas[pl.pendidikan] || 0) + 1;
    }
    if (st === 'PNS' && String(p.jenjang_jf || '').trim() && t.prediksiAk) {
      const s = t.prediksiAk(p);
      const ok = s.status_kelayakan === 'SIAP NAIK JENJANG' || s.status_kelayakan === 'SIAP USUL KP JF';
      if (s.status_kelayakan === 'SIAP NAIK JENJANG') jfSiap++;
      jf.push(Object.assign(baris(p, String(p.jenjang_jf) + ', AK ' + s.ak_terakhir + ' (proyeksi ' + s.proyeksi_ak + ')', String(s.status_kelayakan || '').toLowerCase().replace(/^./, function (c) { return c.toUpperCase(); }), ok ? true : (s.badge_kelas === 'wr' ? false : null)), { urut: ok ? 0 : (s.badge_kelas === 'wr' ? 1 : 2) }));
    }
  });
  kp.sort(function (a, b) { return a.sisa - b.sisa; });
  kgb.sort(function (a, b) { return a.sisa - b.sisa; });
  jf.sort(function (a, b) { return a.urut - b.urut || a.nama.localeCompare(b.nama); });

  // JP: memenuhi bila JP terverifikasi >= target.
  const satkerNip = {};
  aktif.forEach(function (p) { satkerNip[String(p.nip_atau_id)] = String(p.kode_satker || ''); });
  const rj = hitungRekapJP(aktif.map(function (p) { return { nip_atau_id: String(p.nip_atau_id), nama: p.nama, status_pegawai: p.status_pegawai, unit_kerja: p.unit_kerja }; }),
    t.laporanJp || [], { tahun: tahun, targetPns: kf.targetPns, targetPppk: kf.targetPppk });
  const jpPer = {};
  rj.baris.forEach(function (b) {
    const k = satkerNip[String(b.nip_atau_id)], a = jpPer[k] || (jpPer[k] = { kode: k, wajib: 0, memenuhi: 0 });
    a.wajib++;
    if (b.jp_terverifikasi >= b.target_jp) a.memenuhi++;
  });

  return {
    per: hi, tahun: tahun, hari_alert: kf.hariAlert, target_jp: { pns: kf.targetPns, pppk: kf.targetPppk },
    satker: satker,
    realisasi: rekapRealisasi_(t.sumber || {}, t.pemetaan || [], t.pagu || [], tahun),
    karier: {
      kp: kp, kgb: kgb, plafon: plafon, jf: jf.slice(0, 300), jf_total: jf.length, jf_siap: jfSiap, plafon_kosong: plafonKosong,
      plafon_ringkas: URUT_PLAFON_.map(function (k) { return { kode: k, label: LABEL_PENDIDIKAN_[k], batas: BATAS_IJAZAH_[k], n: ringkas[k] || 0 }; })
    },
    jp: satker.map(function (s) { return jpPer[s.kode] || { kode: s.kode, wajib: 0, memenuhi: 0 }; }),
    mutasi: rekapMutasi_(t.pegawai || [], tahun)
  };
}
