// Penanda versi untuk pemeriksa file di Beranda (Paket 8). Naikkan bila file ini diganti di paket berikutnya.
var VERSI_BERKAS_BERANDA = 8;

/**
 * SDMA Assistant - Beranda (jadwal layanan 12 bulan) + Antrian layanan + Linimasa per pegawai.
 * Dihitung langsung dari Data_Pegawai memakai hitungKarierPegawai (Karir.gs), logika yang sama dengan
 * Early_Warning_Karier, jadi tidak perlu menunggu menu Sinkronisasi.
 * Butuh: Karir.gs, KarirData.gs (konfigKarier_, hariIniIso_), Data.gs (bacaTabel_, boolSheet_), Fondasi.gs,
 *        DashboardHitung.gs (plafonPegawai_, opsional: tanda "Tinjau plafon" pada KP).
 */

// Beranda memuat jadwal layanan 12 bulan (grafik + Antrian layanan). Batas aman ukuran respons google.script.run.
const HARI_JADWAL_BERANDA_ = 365;
const MAKS_BUTIR_BERANDA_ = 8000;

const NAMA_BULAN_ID_ = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

// Satu entri per layanan: kolom hasil hitungKarierPegawai + kalimat tugas.
const LAYANAN_BERANDA_ = [
  { jenis: 'KGB', label: 'Kenaikan Gaji Berkala', status: 'status_kgb', tgl: 'proyeksi_kgb_berikutnya', sisa: 'sisa_hari_kgb',
    langkah: 'Siapkan usul KGB (SK pangkat/KGB terakhir, SKP 2 tahun terakhir).' },
  { jenis: 'KP', label: 'Kenaikan Pangkat', status: 'status_kp', tgl: 'periode_kp_terdekat', sisa: 'sisa_hari_kp',
    langkah: 'Siapkan usul kenaikan pangkat untuk periode ini.' },
  { jenis: 'BUP', label: 'Pensiun (BUP)', status: 'status_bup', tgl: 'proyeksi_bup', sisa: 'sisa_hari_bup',
    langkah: 'Kumpulkan berkas pensiun; usulan paling lambat 12 bulan sebelum TMT.' },
  { jenis: 'KONTRAK', label: 'Akhir Kontrak', status: 'status_kontrak', tgl: 'akhir_kontrak', sisa: 'sisa_hari_kontrak',
    langkah: 'Evaluasi kinerja dan putuskan perpanjangan kontrak.' }
];

// Kolom sumber per layanan, untuk hitungan "data belum lengkap".
const SUMBER_DATA_BERANDA_ = { status_kgb: 'tmt_kgb_terakhir', status_kp: 'tmt_pangkat_terakhir', status_bup: 'tanggal_lahir', status_kontrak: 'akhir_kontrak_pppk_pjlp', status_mutasi_rotasi: 'tmt_masuk_unit' };

function wajibAdminBeranda_() {
  // Sementara memakai cek admin lama. F2 akan menggantinya dengan peran + saringWilayah_.
  if (!cekPeranPengguna_().is_admin) throw new GalatPengguna_('Kamu tidak punya akses ke fitur ini.');
}

function akhirBulanIso_(iso) {
  const p = pecah_(iso);
  return isoDariMs_(Date.UTC(p.y, p.m, 0));
}

function kelompokTanggal_(tgl, sisa, akhirBulan) {
  if (sisa < 0) return 'TERLAMBAT';
  if (tgl <= akhirBulan) return 'BULAN_INI';
  return 'MENDATANG';
}

function selesaiTimeline_(status) {
  // Selesai, Ditolak, Batal = tertutup (statusLayanan_ di DashboardHitung.gs).
  if (typeof statusLayanan_ === 'function') return statusLayanan_(status) !== 'PROSES';
  return /^(selesai|done|batal|dibatalkan|tuntas|ditolak)$/i.test(String(status || '').trim());
}

function beranda_() {
  wajibAdminBeranda_();
  const kf = konfigKarier_(), hi = hariIniIso_(), akhirBulan = akhirBulanIso_(hi);
  const satkerNama = {};
  bacaTabel_('Daftar_Satuan_Kerja').rows.forEach(function (s) { satkerNama[String(s.kode_satker)] = s.nama_satker || s.kode_satker; });
  const peg = bacaTabel_('Data_Pegawai').rows.filter(function (r) { return boolSheet_(r.aktif); });

  const butir = [];
  const kosong = {}; // field -> jumlah
  const tidakValid = {};
  let tinjau = 0;
  const jenjangAneh = []; // jenjang_jf terisi tapi bukan jenjang JF resmi

  peg.forEach(function (pg) {
    const h = hitungKarierPegawai(pg, { hariIni: hi, hariAlert: kf.hariAlert, bupDefault: kf.bupDefault });
    const dasar = {
      nip: String(pg.nip_atau_id), nama: pg.nama, status_pegawai: statusKarier_(pg.status_pegawai) || String(pg.status_pegawai || ''),
      satker: satkerNama[String(pg.kode_satker)] || String(pg.kode_satker || ''), kode_satker: String(pg.kode_satker || ''), unit: pg.unit_kerja || ''
    };
    if (jenjangTakDikenal_(pg)) jenjangAneh.push({ nip: dasar.nip, nama: dasar.nama, jabatan: String(pg.jabatan || ''), jenjang_jf: String(pg.jenjang_jf) });
    LAYANAN_BERANDA_.forEach(function (l) {
      const st = String(h[l.status] || '');
      if (st === 'DATA KOSONG') { kosong[SUMBER_DATA_BERANDA_[l.status]] = (kosong[SUMBER_DATA_BERANDA_[l.status]] || 0) + 1; return; }
      if (st === 'TANGGAL TIDAK VALID') { tidakValid[SUMBER_DATA_BERANDA_[l.status]] = (tidakValid[SUMBER_DATA_BERANDA_[l.status]] || 0) + 1; return; }
      const tgl = String(h[l.tgl] || ''), sisa = Number(h[l.sisa]);
      // JF: kenaikan pangkat ditentukan angka kredit (min. 2 tahun di pangkat), bukan 4 tahun reguler.
      // Hanya yang sudah masuk H-alert/terlambat jadi tinjauan; "CEK AK JF / KP 12 PERIODE" (masih jauh) dilewati.
      if (/CEK AK/.test(st)) {
        if (!/^(TERLAMBAT|H-)/.test(st)) return;
        tinjau++;
        butir.push(Object.assign({}, dasar, {
          jenis: l.jenis, layanan: l.label, tanggal: '', sisa: null, status: st, kelompok: 'TINJAU',
          langkah: 'Jabatan Fungsional: cek angka kredit. Bila AK terpenuhi dan sudah 2 tahun di pangkat, siapkan usul KP.'
        }));
        return;
      }
      // Jadwal 12 bulan: semua yang terlambat + yang jatuh tempo dalam 365 hari (status AMAN ikut, untuk grafik).
      if (!tgl || isNaN(sisa) || sisa > HARI_JADWAL_BERANDA_) return;
      let langkah = l.langkah, plafon = false;
      if (l.jenis === 'KP' && typeof plafonPegawai_ === 'function') {
        const pl = plafonPegawai_(pg);
        if (pl.status === 'DI_BATAS') {
          plafon = true;
          langkah = 'Sudah di batas pangkat ' + (pl.sebab === 'JENJANG_JF' ? 'jenjang JF (' + pl.batas + ')' : 'ijazah ' + pl.pendidikan_label + ' (' + pl.batas + ')') +
            '. KP reguler tertutup: cek penyesuaian ijazah, tugas belajar, atau naik jenjang.';
        }
      }
      butir.push(Object.assign({}, dasar, {
        jenis: l.jenis, layanan: l.label, tanggal: tgl, sisa: sisa, status: st, langkah: langkah, tinjau_plafon: plafon,
        kelompok: kelompokTanggal_(tgl, sisa, akhirBulan)
      }));
    });
    const rot = String(h.status_mutasi_rotasi || '');
    if (rot === 'DATA KOSONG') kosong.tmt_masuk_unit = (kosong.tmt_masuk_unit || 0) + 1;
    else if (/^WAJIB ROTASI/.test(rot)) {
      tinjau++;
      butir.push(Object.assign({}, dasar, {
        jenis: 'ROTASI', layanan: 'Rotasi / Mutasi', tanggal: '', sisa: null, status: rot,
        langkah: 'Sudah ' + h.lama_di_unit_tahun + ' tahun di unit. Tinjau usulan rotasi.', kelompok: 'TINJAU'
      }));
    }
  });

  // Timeline_Tracker: target yang belum selesai, sampai akhir bulan depan.
  const pAkhir = pecah_(akhirBulan);
  const batasTimeline = isoDariMs_(Date.UTC(pAkhir.y, pAkhir.m + 1, 0));
  const shTl = getDb_().getSheetByName('Timeline_Tracker');
  if (shTl && shTl.getLastRow() > 1) {
    bacaTabel_('Timeline_Tracker').rows.forEach(function (t) {
      if (selesaiTimeline_(t.status)) return;
      const tgl = isoKarier_(t.tanggal_target);
      if (!tgl || tgl > batasTimeline) return;
      const sisa = hariAntara_(hi, tgl);
      butir.push({
        nip: String(t.nip_atau_id || ''), nama: t.nama || '', status_pegawai: '', satker: satkerNama[String(t.kode_satker || '')] || String(t.kode_satker || ''),
        kode_satker: String(t.kode_satker || ''), unit: t.pic ? 'PIC: ' + t.pic : '',
        jenis: 'TIMELINE', layanan: String(t.jenis_layanan || 'Target layanan'), tanggal: tgl, sisa: sisa, status: String(t.status || ''),
        langkah: String(t.catatan || 'Selesaikan target layanan ini.'), kelompok: kelompokTanggal_(tgl, sisa, akhirBulan)
      });
    });
  }

  const urutKel = { TERLAMBAT: 0, BULAN_INI: 1, MENDATANG: 2, TINJAU: 3 };
  butir.sort(function (a, b) {
    return (urutKel[a.kelompok] - urutKel[b.kelompok]) || ((a.sisa === null ? 1e9 : a.sisa) - (b.sisa === null ? 1e9 : b.sisa)) || String(a.nama).localeCompare(String(b.nama));
  });

  const ringkas = { TERLAMBAT: 0, BULAN_INI: 0, MENDATANG: 0, TINJAU: 0, PLAFON: 0 };
  butir.forEach(function (b) { ringkas[b.kelompok]++; if (b.tinjau_plafon) ringkas.PLAFON++; });

  // JP tahun berjalan (live, sama dengan Rekap_JP_Tahunan).
  let jp = null;
  try {
    const tahun = Number(hi.slice(0, 4));
    const lap = getDb_().getSheetByName('Riwayat_Bangkom_JP') ? bacaTabel_('Riwayat_Bangkom_JP').rows : [];
    const r = hitungRekapJP(peg.map(function (p) { return { nip_atau_id: String(p.nip_atau_id), nama: p.nama, status_pegawai: p.status_pegawai, unit_kerja: p.unit_kerja }; }), lap,
      { tahun: tahun, targetPns: kf.targetPns, targetPppk: kf.targetPppk });
    jp = { tahun: tahun, wajib: r.baris.length, belum_lapor: 0, akselerasi: 0, terpenuhi: 0 };
    r.baris.forEach(function (b) {
      if (/BELUM LAPOR/.test(b.status_pemenuhan_jp)) jp.belum_lapor++;
      else if (/AKSELERASI/.test(b.status_pemenuhan_jp)) jp.akselerasi++;
      else if (/TERPENUHI/.test(b.status_pemenuhan_jp)) jp.terpenuhi++;
    });
  } catch (e) { jp = null; }

  const p = pecah_(hi);
  return {
    per: hi,
    bulan_label: NAMA_BULAN_ID_[p.m - 1] + ' ' + p.y,
    hari_alert: kf.hariAlert,
    total_aktif: peg.length,
    ringkas: ringkas,
    hari_jadwal: HARI_JADWAL_BERANDA_,
    butir: butir.slice(0, MAKS_BUTIR_BERANDA_),
    terpotong: butir.length > MAKS_BUTIR_BERANDA_,
    butir_total: butir.length,
    data_kosong: kosong,
    data_tidak_valid: tidakValid,
    jenjang_aneh: jenjangAneh.slice(0, 30),
    jenjang_aneh_total: jenjangAneh.length,
    jp: jp
  };
}

// ---------- Linimasa per pegawai ----------
function linimasaPegawai_(nip) {
  wajibAdminBeranda_();
  const id = String(nip || '').trim();
  if (!id) throw new GalatPengguna_('NIP/ID pegawai kosong.');
  const pg = bacaTabel_('Data_Pegawai').rows.filter(function (r) { return String(r.nip_atau_id).trim() === id; })[0];
  if (!pg) throw new GalatPengguna_('Pegawai dengan NIP/ID ' + id + ' tidak ditemukan.');
  const kf = konfigKarier_(), hi = hariIniIso_();
  const h = hitungKarierPegawai(pg, { hariIni: hi, hariAlert: kf.hariAlert, bupDefault: kf.bupDefault });
  const ev = [];
  const tambah = function (tgl, jenis, judul, ket, sumber) {
    const t = isoKarier_(tgl);
    if (!t) return;
    ev.push({ tanggal: t, jenis: jenis, judul: judul, ket: ket || '', sumber: sumber || 'Data_Pegawai', mendatang: t > hi });
  };

  // Riwayat dari Data_Pegawai
  tambah(pg.tmt_cpns_atau_awal, 'MULAI', 'Mulai bekerja', 'TMT CPNS / awal kerja');
  tambah(pg.tmt_pangkat_terakhir, 'KP', 'Pangkat terakhir' + (pg.pangkat_gol ? ': ' + pg.pangkat_gol : ''), 'TMT pangkat terakhir');
  tambah(pg.tmt_kgb_terakhir, 'KGB', 'KGB terakhir', 'TMT KGB terakhir');
  tambah(pg.tmt_jenjang_jf, 'JF', 'Jenjang JF' + (pg.jenjang_jf ? ': ' + pg.jenjang_jf : ''), 'TMT jenjang JF');
  tambah(pg.tmt_masuk_unit, 'UNIT', 'Masuk unit' + (pg.unit_kerja ? ' ' + pg.unit_kerja : ''), 'TMT masuk unit');

  // Proyeksi (logika Early_Warning_Karier)
  tambah(h.proyeksi_kgb_berikutnya, 'KGB', 'KGB berikutnya', h.status_kgb, 'Proyeksi');
  tambah(h.periode_kp_terdekat, 'KP', 'Periode kenaikan pangkat', h.status_kp, 'Proyeksi');
  tambah(h.proyeksi_bup, 'BUP', 'TMT pensiun (BUP)', h.status_bup, 'Proyeksi');
  tambah(h.akhir_kontrak, 'KONTRAK', 'Akhir kontrak', h.status_kontrak, 'Proyeksi');

  // Diklat / JP
  const db = getDb_();
  if (db.getSheetByName('Riwayat_Bangkom_JP')) {
    bacaTabel_('Riwayat_Bangkom_JP').rows.forEach(function (r) {
      if (String(r.nip_atau_id).trim() !== id) return;
      tambah(r.tanggal_selesai || r.tanggal_mulai || r.timestamp, 'DIKLAT', String(r.nama_kegiatan || 'Diklat'),
        (r.jumlah_jp !== '' ? r.jumlah_jp + ' JP · ' : '') + String(r.status_verifikasi || ''), 'Riwayat_Bangkom_JP');
    });
  }
  // Surat/dokumen yang dibuat sistem
  if (db.getSheetByName('Riwayat_Generate')) {
    bacaTabel_('Riwayat_Generate').rows.forEach(function (r) {
      if (String(r.id_pegawai).trim() !== id) return;
      tambah(r.waktu, 'SURAT', String(r.jenis_dokumen || 'Dokumen'), String(r.nomor_surat || '') + (r.status && r.status !== 'GENERATED' ? ' · ' + r.status : ''), 'Riwayat_Generate');
    });
  }
  // Target layanan manual
  if (db.getSheetByName('Timeline_Tracker')) {
    bacaTabel_('Timeline_Tracker').rows.forEach(function (r) {
      if (String(r.nip_atau_id).trim() !== id) return;
      tambah(r.tanggal_target, 'TIMELINE', String(r.jenis_layanan || 'Target layanan'), String(r.status || '') + (r.catatan ? ' · ' + r.catatan : ''), 'Timeline_Tracker');
    });
  }

  ev.sort(function (a, b) { return a.tanggal < b.tanggal ? -1 : (a.tanggal > b.tanggal ? 1 : 0); });
  const kurang = Object.keys(SUMBER_DATA_BERANDA_).filter(function (k) { return h[k] === 'DATA KOSONG'; })
    .map(function (k) { return SUMBER_DATA_BERANDA_[k]; });
  return { nip: id, nama: pg.nama, per: hi, peristiwa: ev, data_kosong: kurang };
}
