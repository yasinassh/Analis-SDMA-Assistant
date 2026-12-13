/**
 * SDMA Assistant - Modul Monitoring Siklus Karier (Early-Warning) dan Pelacakan JP Pengembangan Kompetensi.
 * Fungsi murni (tanpa akses Sheets/Drive/Mail) supaya bisa dites. Penulisan ke Sheets ada di KarierData.gs.
 * Butuh: Mapping.gs (parseAngka), Util.gs (parseTanggal).
 *
 * Dasar aturan (diperiksa 25 Nov 2026, lihat LOG_PROGRES.md bagian Verifikasi Peraturan):
 *  - Periode kenaikan pangkat PNS 12 kali setahun, tiap tanggal 1: Peraturan BKN 4/2025 (berlaku 1 Okt 2025).
 *  - Mutasi paling singkat 2 tahun, paling lama 5 tahun: Peraturan BKN 5/2019 pasal 2 ayat 3 (khusus PNS).
 *  - JP: PNS 20 JP/tahun (PP 11/2017 pasal 203 jo. PP 17/2020); PPPK paling lama 24 JP/tahun.
 *  - PPPK Paruh Waktu: PermenPANRB 9/2026 (masa perjanjian kerja 1 tahun).
 *  - Aturan KGB 24 bulan, KP reguler 48 bulan, BUP default 58 tahun, TMT pensiun tanggal 1 bulan berikutnya:
 *    belum dicek ulang di sesi ini; angka-angkanya ada di konstanta di bawah supaya mudah diubah.
 */

const MASA_KGB_BULAN = 24;
const MASA_KP_REGULER_BULAN = 48;
const MASA_PANGKAT_JF_BULAN = 24;     // jabatan fungsional: cek angka kredit setelah 24 bulan di pangkat
const HARI_ALERT_BUP = 365;
const ROTASI_EVALUASI_BULAN = 24;     // 2 tahun
const ROTASI_WAJIB_BULAN = 60;        // lebih dari 5 tahun
const BUP_CADANGAN = 58;

// ===== Tanggal (semua dalam bentuk teks yyyy-mm-dd, dihitung dengan UTC supaya tidak terpengaruh zona waktu) =====
// '' = kosong, null = tidak valid
function isoKarier_(s) {
  let t = String(s === null || s === undefined ? '' : s).trim();
  if (!t) return '';
  if (/^\d{4}-\d{2}-\d{2}[ T]/.test(t)) t = t.slice(0, 10);
  const r = parseTanggal(t);
  return r === null ? null : r;
}
function pecah_(iso) { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso); return { y: +m[1], m: +m[2], d: +m[3] }; }
function utcMs_(iso) { const p = pecah_(iso); return Date.UTC(p.y, p.m - 1, p.d); }
function isoDariMs_(ms) { const d = new Date(ms); return d.getUTCFullYear() + '-' + ('0' + (d.getUTCMonth() + 1)).slice(-2) + '-' + ('0' + d.getUTCDate()).slice(-2); }
function hariAntara_(dariIso, keIso) { return Math.round((utcMs_(keIso) - utcMs_(dariIso)) / 86400000); }
// Tambah bulan; tanggal 31 + 1 bulan = akhir bulan berikutnya (tidak melompat)
function tambahBulan_(iso, n) {
  const p = pecah_(iso);
  let mo = p.m - 1 + n, y = p.y + Math.floor(mo / 12);
  mo = ((mo % 12) + 12) % 12;
  const maks = new Date(Date.UTC(y, mo + 1, 0)).getUTCDate();
  return isoDariMs_(Date.UTC(y, mo, Math.min(p.d, maks)));
}
function awalBulanBerikut_(iso) { const p = pecah_(iso); return isoDariMs_(Date.UTC(p.y, p.m, 1)); }
function awalBulanAtauBerikut_(iso) { return pecah_(iso).d === 1 ? iso : awalBulanBerikut_(iso); }
// Selisih bulan penuh (negatif jika ke lebih awal)
function selisihBulan_(dariIso, keIso) {
  const a = pecah_(dariIso), b = pecah_(keIso);
  let n = (b.y - a.y) * 12 + (b.m - a.m);
  if (b.d < a.d) n--;
  return n;
}

// Jabatan Fungsional (JF) = punya jenjang resmi: Keterampilan (Pemula, Terampil, Mahir, Penyelia) atau Keahlian (Ahli Pertama/Muda/Madya/Utama).
// Jabatan Pelaksana (fungsional umum, PermenPANRB 45/2022) BUKAN JF: tidak punya jenjang & angka kredit, kenaikan pangkat reguler.
// Kolom jenjang_jf yang berisi "Pelaksana", "Non-JF", "-", dll. dianggap BUKAN JF.
const POLA_JENJANG_JF_ = /\b(pemula|terampil|mahir|penyelia|ahli\s+(pertama|muda|madya|utama))\b/i;
const POLA_AKHIR_JABATAN_JF_ = /\b(ahli\s+(pertama|muda|madya|utama)|pemula|terampil|mahir|penyelia)\s*$/i;
function adalahJf_(pg) {
  const j = String(pg.jenjang_jf === null || pg.jenjang_jf === undefined ? '' : pg.jenjang_jf).trim();
  if (j) return POLA_JENJANG_JF_.test(j);
  // jenjang kosong: terima hanya bila nama jabatan jelas berakhiran jenjang (mis. "Pranata Komputer Ahli Muda")
  return POLA_AKHIR_JABATAN_JF_.test(String(pg.jabatan || '').trim());
}
// Isi jenjang_jf terisi tetapi bukan jenjang JF resmi (mis. "Pelaksana"): perlu dibersihkan.
function jenjangTakDikenal_(pg) {
  const j = String(pg.jenjang_jf === null || pg.jenjang_jf === undefined ? '' : pg.jenjang_jf).trim();
  if (/^(-|--|n\/a|non[\s-]?jf|tidak ada|bukan jf)$/i.test(j)) return false; // penanda "bukan JF" yang wajar
  return j !== '' && !POLA_JENJANG_JF_.test(j);
}

function statusKarier_(s) {
  const v = String(s === null || s === undefined ? '' : s).trim().toUpperCase().replace(/[\s_-]+/g, ' ');
  if (v === 'PNS') return 'PNS';
  if (v === 'PPPK') return 'PPPK';
  if (v === 'PPPK PARUH WAKTU' || v === 'PPPK PW' || v === 'P3K PW') return 'PPPK Paruh Waktu';
  if (v === 'PJLP' || v === 'NON ASN' || v === 'NONASN') return 'PJLP';
  return '';
}

function tingkat_(sisa, alert, label) {
  if (sisa < 0) return 'TERLAMBAT';
  if (sisa <= alert) return 'H-' + alert + ' ' + label;
  return 'AMAN';
}

// Status yang harus dikabari lewat email
function statusMendesak_(s) { return /^(TERLAMBAT|H-\d+ SIAP USUL|H-\d+ EVALUASI KONTRAK|H-\d+ PERSIAPAN PENSIUN)/.test(String(s || '')); }
function adaStatusMendesak(b) { return ['status_kgb', 'status_kp', 'status_bup', 'status_kontrak'].some(function (k) { return statusMendesak_(b[k]); }); }

// ===== Early-warning satu pegawai =====
// pg: baris Data_Pegawai. opsi: { hariIni:'yyyy-mm-dd', hariAlert:60, bupDefault:58 }
function hitungKarierPegawai(pg, opsi) {
  const st = statusKarier_(pg.status_pegawai), hi = opsi.hariIni, alert = Number(opsi.hariAlert) || 60;
  const o = {
    nip_atau_id: pg.nip_atau_id, nama: pg.nama, status_pegawai: pg.status_pegawai, unit_kerja: pg.unit_kerja, jabatan: pg.jabatan, pangkat_gol: pg.pangkat_gol,
    proyeksi_kgb_berikutnya: '', sisa_hari_kgb: '', status_kgb: '', proyeksi_kp_berikutnya: '', periode_kp_terdekat: '', sisa_hari_kp: '', status_kp: '',
    proyeksi_bup: '', sisa_hari_bup: '', status_bup: '', akhir_kontrak: '', sisa_hari_kontrak: '', status_kontrak: '', lama_di_unit_tahun: '', status_mutasi_rotasi: ''
  };

  // KGB: PNS wajib punya tmt_kgb_terakhir; PPPK hanya dihitung bila datanya diisi; PJLP tidak berlaku
  const kgb = isoKarier_(pg.tmt_kgb_terakhir);
  if (st === '' || st === 'PJLP') o.status_kgb = 'TIDAK BERLAKU';
  else if (kgb === null) o.status_kgb = 'TANGGAL TIDAK VALID';
  else if (kgb === '') o.status_kgb = st === 'PNS' ? 'DATA KOSONG' : 'TIDAK BERLAKU';
  else {
    const p = tambahBulan_(kgb, MASA_KGB_BULAN), sisa = hariAntara_(hi, p);
    o.proyeksi_kgb_berikutnya = p; o.sisa_hari_kgb = sisa; o.status_kgb = tingkat_(sisa, alert, 'SIAP USUL');
  }

  // Kenaikan pangkat: PNS saja. Periode TMT = tanggal 1 (Peraturan BKN 4/2025), jadi jatuh tempo digeser ke tanggal 1 terdekat
  if (st !== 'PNS') o.status_kp = 'TIDAK BERLAKU';
  else {
    const tp = isoKarier_(pg.tmt_pangkat_terakhir);
    if (tp === null) o.status_kp = 'TANGGAL TIDAK VALID';
    else if (tp === '') o.status_kp = 'DATA KOSONG';
    else {
      const reg = tambahBulan_(tp, MASA_KP_REGULER_BULAN), periode = awalBulanAtauBerikut_(reg), sisa = hariAntara_(hi, periode);
      const dasar = tingkat_(sisa, alert, 'SIAP USUL');
      const jf = adalahJf_(pg) && selisihBulan_(tp, hi) >= MASA_PANGKAT_JF_BULAN;
      o.proyeksi_kp_berikutnya = reg; o.periode_kp_terdekat = periode; o.sisa_hari_kp = sisa;
      o.status_kp = jf ? (dasar === 'AMAN' ? 'CEK AK JF / KP 12 PERIODE' : dasar + ' | CEK AK JF') : dasar;
    }
  }

  // BUP: TMT pensiun = tanggal 1 bulan berikutnya setelah mencapai usia BUP. PJLP tidak berlaku.
  if (st === '' || st === 'PJLP') o.status_bup = 'TIDAK BERLAKU';
  else {
    const lahir = isoKarier_(pg.tanggal_lahir);
    if (lahir === null) o.status_bup = 'TANGGAL TIDAK VALID';
    else if (lahir === '') o.status_bup = 'DATA KOSONG';
    else {
      let usia = parseInt(pg.bup_usia, 10);
      if (!(usia >= 40 && usia <= 75)) usia = Number(opsi.bupDefault) || BUP_CADANGAN;
      const tmt = awalBulanBerikut_(tambahBulan_(lahir, usia * 12)), sisa = hariAntara_(hi, tmt);
      o.proyeksi_bup = tmt; o.sisa_hari_bup = sisa;
      o.status_bup = sisa < 0 ? 'TERLAMBAT' : (sisa <= HARI_ALERT_BUP ? 'H-' + HARI_ALERT_BUP + ' PERSIAPAN PENSIUN' : 'AMAN');
    }
  }

  // Kontrak: PPPK, PPPK Paruh Waktu, PJLP
  if (st === 'PNS' || st === '') o.status_kontrak = 'TIDAK BERLAKU';
  else {
    const ak = isoKarier_(pg.akhir_kontrak_pppk_pjlp);
    if (ak === null) o.status_kontrak = 'TANGGAL TIDAK VALID';
    else if (ak === '') o.status_kontrak = 'DATA KOSONG';
    else { const sisa = hariAntara_(hi, ak); o.akhir_kontrak = ak; o.sisa_hari_kontrak = sisa; o.status_kontrak = tingkat_(sisa, alert, 'EVALUASI KONTRAK'); }
  }

  // Mutasi/rotasi: Peraturan BKN 5/2019 berlaku untuk PNS
  if (st !== 'PNS') o.status_mutasi_rotasi = 'TIDAK BERLAKU';
  else {
    const tu = isoKarier_(pg.tmt_masuk_unit);
    if (tu === null) o.status_mutasi_rotasi = 'TANGGAL TIDAK VALID';
    else if (tu === '') o.status_mutasi_rotasi = 'DATA KOSONG';
    else {
      const bln = selisihBulan_(tu, hi);
      if (bln < 0) o.status_mutasi_rotasi = 'TANGGAL TIDAK VALID';
      else {
        o.lama_di_unit_tahun = Math.round(bln / 12 * 10) / 10;
        o.status_mutasi_rotasi = bln > ROTASI_WAJIB_BULAN ? 'WAJIB ROTASI (>5 THN)' : (bln >= ROTASI_EVALUASI_BULAN ? 'EVALUASI ROTASI (2-5 THN)' : 'AMAN');
      }
    }
  }
  return o;
}

// ===== Rekap JP tahunan =====
// pegawai: [{nip_atau_id,nama,status_pegawai,unit_kerja}] (sudah disaring aktif). laporan: baris Riwayat_Bangkom_JP.
function hitungRekapJP(pegawai, laporan, opsi) {
  const tahun = Number(opsi.tahun), per = {};
  let abaikan = 0;
  (laporan || []).forEach(function (r) {
    if (Number(r.tahun_anggaran) !== tahun) return;
    const sv = String(r.status_verifikasi || '').trim().toLowerCase();
    if (sv !== 'valid' && sv !== 'menunggu verifikasi') return; // "Ditolak" dan lainnya tidak dihitung
    const n = parseAngka(r.jumlah_jp);
    if (isNaN(n) || n < 0) { abaikan++; return; }
    const k = String(r.nip_atau_id), a = per[k] || (per[k] = { valid: 0, menunggu: 0 });
    if (sv === 'valid') a.valid += n; else a.menunggu += n;
  });
  const baris = [];
  pegawai.forEach(function (p) {
    const st = statusKarier_(p.status_pegawai);
    if (st !== 'PNS' && st !== 'PPPK' && st !== 'PPPK Paruh Waktu') return; // PJLP tidak masuk rekap JP
    const target = st === 'PNS' ? Number(opsi.targetPns) : Number(opsi.targetPppk);
    const a = per[String(p.nip_atau_id)] || { valid: 0, menunggu: 0 };
    const total = a.valid + a.menunggu;
    const pct = target > 0 ? Math.round(total / target * 1000) / 10 : 0;
    let status;
    if (total === 0) status = '0 JP - BELUM LAPOR';
    else if (pct >= 100) status = 'TERPENUHI (>=100%)';
    else if (pct < 50) status = 'PERLU AKSELERASI (<50%)';
    else status = 'DALAM PROSES (50-99%)';
    baris.push({ nip_atau_id: p.nip_atau_id, nama: p.nama, status_pegawai: p.status_pegawai, unit_kerja: p.unit_kerja, tahun: tahun, target_jp: target,
      jp_terverifikasi: Math.round(a.valid * 100) / 100, jp_menunggu_verifikasi: Math.round(a.menunggu * 100) / 100,
      kekurangan_jp: Math.round(Math.max(0, target - total) * 100) / 100, persentase_capaian: pct, status_pemenuhan_jp: status });
  });
  return { baris: baris, abaikan: abaikan };
}

// ===== Email peringatan =====
const LAYANAN_KARIER = [
  { nama: 'Kenaikan Gaji Berkala (KGB)', status: 'status_kgb', tgl: 'proyeksi_kgb_berikutnya', sisa: 'sisa_hari_kgb' },
  { nama: 'Kenaikan Pangkat (KP)', status: 'status_kp', tgl: 'periode_kp_terdekat', sisa: 'sisa_hari_kp' },
  { nama: 'Pensiun (BUP)', status: 'status_bup', tgl: 'proyeksi_bup', sisa: 'sisa_hari_bup' },
  { nama: 'Kontrak PPPK / PJLP', status: 'status_kontrak', tgl: 'akhir_kontrak', sisa: 'sisa_hari_kontrak' }
];
function escHtml_(s) { return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

function susunPeringatan(rows, hariIni) {
  const butir = [], pegawai = {};
  rows.forEach(function (r) {
    LAYANAN_KARIER.forEach(function (l) {
      if (statusMendesak_(r[l.status])) {
        butir.push({ nama: r.nama, id: r.nip_atau_id, unit: r.unit_kerja, layanan: l.nama, status: r[l.status], tgl: r[l.tgl], sisa: r[l.sisa] === '' ? 99999 : Number(r[l.sisa]) });
        pegawai[String(r.nip_atau_id)] = true;
      }
    });
  });
  butir.sort(function (a, b) { return a.sisa - b.sisa; });
  const th = 'style="border:1px solid #ccc;padding:6px;background:#f0f4f8;text-align:left"', td = 'style="border:1px solid #ccc;padding:6px"';
  const tabel = '<table style="border-collapse:collapse;font-family:Arial,sans-serif;font-size:13px"><tr><th ' + th + '>Nama</th><th ' + th + '>NIP/ID</th><th ' + th + '>Unit</th><th ' + th + '>Layanan</th><th ' + th + '>Status</th><th ' + th + '>Jatuh tempo</th><th ' + th + '>Sisa hari</th></tr>' +
    butir.map(function (b) {
      return '<tr><td ' + td + '>' + escHtml_(b.nama) + '</td><td ' + td + '>' + escHtml_(b.id) + '</td><td ' + td + '>' + escHtml_(b.unit) + '</td><td ' + td + '>' + escHtml_(b.layanan) + '</td><td ' + td + '>' + escHtml_(b.status) + '</td><td ' + td + '>' + escHtml_(b.tgl) + '</td><td ' + td + ' align="right">' + (b.sisa === 99999 ? '-' : b.sisa) + '</td></tr>';
    }).join('') + '</table>';
  const html = '<div style="font-family:Arial,sans-serif;font-size:13px"><p>Peringatan dini layanan kepegawaian per <b>' + escHtml_(hariIni) + '</b>: <b>' + butir.length + '</b> butir untuk <b>' + Object.keys(pegawai).length + '</b> pegawai.</p>' + tabel +
    '<p style="color:#666">Email otomatis dari SDMA Assistant. Berisi data pegawai (nama, NIP): jangan diteruskan ke pihak yang tidak berkepentingan.</p></div>';
  return { html: html, jumlah: butir.length, pegawai: Object.keys(pegawai).length, butir: butir };
}

// ===== Memetakan jawaban Google Form ke kolom Riwayat_Bangkom_JP (mencocokkan judul pertanyaan dengan kata kunci) =====
function petakanJawabanForm(jawab) {
  const aturan = [
    ['nip_atau_id', [/\bnip\b/, /id pegawai/]], ['tanggal_mulai', [/tanggal mulai/, /tgl mulai/, /^mulai/]], ['tanggal_selesai', [/tanggal selesai/, /tgl selesai/, /^selesai/]],
    ['jumlah_jp', [/jumlah jp/, /jam pelajaran/, /\bjp\b/]], ['sudah_upload_simpatik', [/simpatik/]], ['link_sertifikat_gdrive', [/link/, /sertifikat/, /\burl\b/]],
    ['jalur_bangkom', [/jalur/, /jenis bangkom/, /bentuk/]], ['penyelenggara', [/penyelenggara/]], ['nama_kegiatan', [/nama kegiatan/, /nama pelatihan/, /nama diklat/, /judul/, /kegiatan/]]
  ];
  const judul = Object.keys(jawab), terpakai = {}, hasil = {};
  aturan.forEach(function (a) {
    for (let i = 0; i < judul.length; i++) {
      const t = String(judul[i]).trim().toLowerCase();
      if (terpakai[judul[i]] || t === 'timestamp') continue;
      if (a[1].some(function (re) { return re.test(t); })) { hasil[a[0]] = jawab[judul[i]]; terpakai[judul[i]] = true; break; }
    }
  });
  return hasil;
}