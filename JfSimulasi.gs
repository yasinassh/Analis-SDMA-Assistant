// Penanda versi untuk pemeriksa file di Beranda (Paket 8). Naikkan bila file ini diganti di paket berikutnya.
var VERSI_BERKAS_JFSIMULASI = 8;

/**
 * Modul Knowledge Base, Peta Jabatan, Simulasi Formasi & Proyeksi AK JF.
 * Menggunakan helper eksisting: bacaTabel_, upsert_, bacaKonfig_, denganKunci_, auditLog_, boolSheet_.
 */

const SKEMA_REF_JF = {
  Ref_Formula_Formasi_JF: [
    'kode_formula', 'nama_jf', 'instansi_pembina', 'metode_hitung',
    'satuan_output_atau_objek', 'nilai_skr_atau_norma_waktu',
    'persen_pertama', 'persen_muda', 'persen_madya', 'persen_utama',
    'persen_terampil', 'persen_mahir', 'persen_penyelia',
    'rumus_perhitungan_teks', 'dokumen_bukti_dukung', 'regulasi_acuan'
  ],
  Ref_Koefisien_AK: [
    'kategori_jf', 'jenjang_jf', 'pangkat_golongan', 'koefisien_ak_tahunan',
    'target_ak_naik_pangkat', 'target_ak_naik_jenjang', 'ak_dasar_perpindahan',
    'syarat_pendidikan_min', 'syarat_pengalaman_tahun', 'syarat_diklat_ukom'
  ]
};

const PENGALI_PREDIKAT_SKP = {
  'Sangat Baik': 1.5,
  'Baik': 1.0,
  'Butuh Perbaikan': 0.75,
  'Kurang': 0.5,
  'Sangat Kurang': 0.25
};

const PETA_UNIT_ESELON2 = {
  '1': { kode_unit: 'DJPRD.1', alias: ['setditjen', 'sekretariat direktorat jenderal'] },
  '2': { kode_unit: 'DJPRD.2', alias: ['strajak', 'strategi dan kebijakan'] },
  '3': { kode_unit: 'DJPRD.3', alias: ['pste', 'sertifikasi dan transaksi elektronik'] },
  '4': { kode_unit: 'DJPRD.4', alias: ['dpd', 'penyidikan digital'] },
  '5': { kode_unit: 'DJPRD.5', alias: ['prd', 'pengendalian ruang digital'] }
};

function migrasiReferensiJf_() {
  return denganKunci_('migrasiReferensiJf', function () {
    const ss = getDb_();
    const log = [];

    Object.keys(SKEMA_REF_JF).forEach(function (nama) {
      let sh = ss.getSheetByName(nama);
      const header = SKEMA_REF_JF[nama];
      if (!sh) {
        sh = ss.insertSheet(nama);
        sh.getRange(1, 1, 1, header.length).setValues([header]);
        sh.setFrozenRows(1);
        log.push('Tab dibuat: ' + nama);
      }
    });

    const shPeta = ss.getSheetByName('Master_Peta_Jabatan');
    if (shPeta) {
      const kolomTambah = ['tingkat_keterhubungan_sotk', 'kelompok_peran_unit', 'catatan_kesesuaian_tu'];
      const eksisting = shPeta.getRange(1, 1, 1, shPeta.getLastColumn()).getValues()[0].map(String);
      const kurang = kolomTambah.filter(function (k) { return eksisting.indexOf(k) < 0; });
      if (kurang.length) {
        shPeta.getRange(1, eksisting.length + 1, 1, kurang.length).setValues([kurang]);
        log.push('Kolom ditambahkan ke Master_Peta_Jabatan: ' + kurang.join(', '));
      }
    }

    if (log.length) auditLog_('MIGRASI_REF_JF', 'Schema', log.join('; '));
    return log;
  });
}

function bacaTabelAman_(nama) {
  const ss = getDb_();
  if (!ss.getSheetByName(nama)) return { header: [], rows: [] };
  return bacaTabel_(nama);
}

function resolusiAksesJf_() {
  const ss = getDb_();
  const email = String(Session.getActiveUser().getEmail() || '').trim().toLowerCase();
  const owner = ss.getOwner() ? String(ss.getOwner().getEmail() || '').trim().toLowerCase() : '';
  const konfig = bacaKonfig_();
  const daftarAdmin = [owner, String(konfig.email_pic_sdm || '').trim().toLowerCase()]
    .concat(String(konfig.admin_sdm_emails || '').split(',').map(function (e) { return e.trim().toLowerCase(); }))
    .filter(function (e) { return e !== ''; });

  const satkerRows = bacaTabelAman_('Daftar_Satuan_Kerja').rows.filter(function (s) {
    return boolSheet_(s.aktif !== '' ? s.aktif : true);
  });
  const satkerMap = {};
  satkerRows.forEach(function (s) { satkerMap[String(s.kode_satker)] = s; });

  const isAdmin = email !== '' && daftarAdmin.indexOf(email) >= 0;
  let kodeSatker = '';
  let namaPegawai = '';

  if (email) {
    const peg = bacaTabelAman_('Data_Pegawai').rows.filter(function (p) {
      return String(p.email_dinas || '').trim().toLowerCase() === email && boolSheet_(p.aktif);
    })[0];
    if (peg) {
      kodeSatker = String(peg.kode_satker || '').trim();
      namaPegawai = String(peg.nama || '').trim();
    }
  }

  const role = isAdmin ? 'ADMIN_SDMO' : (kodeSatker ? 'TU_SATKER' : 'GUEST');
  const infoSatker = kodeSatker && satkerMap[kodeSatker] ? satkerMap[kodeSatker] : null;

  return {
    email: email,
    nama_pengguna: namaPegawai || email || 'Pengguna Sesi',
    role: role,
    is_admin: isAdmin,
    kode_satker: isAdmin ? '' : kodeSatker,
    nama_satker: isAdmin ? 'Seluruh Satuan Kerja (Ditjen Wasdig)' : (infoSatker ? infoSatker.nama_satker : 'Akses Referensi Umum'),
    satker_list: isAdmin ? satkerRows : (infoSatker ? [infoSatker] : [])
  };
}

function cocokUnitEselon2_(teksUnit, kodeSatker) {
  const info = PETA_UNIT_ESELON2[String(kodeSatker)];
  if (!info) return false;
  const s = String(teksUnit || '').toLowerCase().trim();
  if (!s) return false;
  if (s === String(kodeSatker) || s.indexOf(info.kode_unit.toLowerCase()) >= 0) return true;
  return info.alias.some(function (a) { return s.indexOf(a) >= 0; });
}

function normTeksJabatan_(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/\bahli\s+(pertama|muda|madya|utama)\b/g, '')
    .replace(/\b(pemula|terampil|mahir|penyelia|pertama|muda|madya|utama)\b/g, '')
    .replace(/[^a-z0-9]/g, '');
}

function getKonteksModulJf_() {
  migrasiReferensiJf_();
  return resolusiAksesJf_();
}

function getDataKbDanRegulasi_() {
  const akses = resolusiAksesJf_();
  const sopRows = bacaTabelAman_('KB_Prosedur_SDM').rows.map(function (r) {
    const alur = String(r.alur_tahapan_tu || '');
    const bagian = alur.split(/\[Tim SDMO Setditjen\]/i);
    const langkahTu = bagian[0].replace(/\[Subbagian TU Direktorat\]/i, '').trim();
    const langkahSdmo = bagian.length > 1 ? bagian[1].trim() : '';
    return {
      kode_sop: r.kode_sop || '',
      klaster_layanan: r.klaster_layanan || '',
      judul_prosedur: r.judul_prosedur || '',
      subjek_berlaku: r.subjek_berlaku || '',
      dasar_hukum_aktif: r.dasar_hukum_aktif || '',
      ringkasan_syarat: r.ringkasan_syarat || r.ringkasan_syarat_wajib || '',
      langkah_tu: langkahTu,
      langkah_sdmo: langkahSdmo,
      alur_tahapan_tu: alur,
      estimasi_sla: r.estimasi_sla || '',
      ceklis_berkas_pdf: r.ceklis_berkas_pdf || '',
      link_templat_nota: r.link_templat_nota || r.link_templat_nota_dinas || '',
      pic_sdmo_unit: r.pic_sdmo_unit || ''
    };
  });

  const regRows = bacaTabelAman_('Database_Peraturan').rows.map(function (r) {
    return {
      id_peraturan: r.id_peraturan || '',
      instansi: r.instansi || '',
      jenis_peraturan: r.jenis_peraturan || '',
      nomor_peraturan: r.nomor_peraturan || '',
      tahun: r.tahun || '',
      tentang: r.tentang || '',
      kategori: r.kategori || '',
      status_berlaku: r.status_berlaku || 'Berlaku',
      link_dokumen: r.link_dokumen || '',
      catatan: r.catatan || '',
      jabatan_terkait: r.jabatan_terkait || ''
    };
  });

  // Paket 7: daftar JF untuk pencarian peraturan menurut jabatan (nama JF + instansi pembina).
  const jf = {};
  bacaTabelAman_('Ref_Formula_Formasi_JF').rows.forEach(function (f) {
    const nama = String(f.nama_jf || '').replace(/\s*\([^)]*\)\s*/g, ' ').trim();
    const k = normTeksJabatan_(nama);
    if (k && !jf[k]) jf[k] = { nama: nama, instansi: String(f.instansi_pembina || '').trim() };
  });
  bacaTabelAman_('Master_Peta_Jabatan').rows.forEach(function (j) {
    if (!/fungsional/i.test(String(j.rumpun_jabatan || ''))) return;
    const nama = String(j.nama_jabatan || '').trim(), k = normTeksJabatan_(nama);
    if (k && !jf[k]) jf[k] = { nama: nama, instansi: '' };
  });

  return {
    is_admin: akses.is_admin,
    sop: sopRows,
    peraturan: regRows,
    jf_list: Object.keys(jf).map(function (k) { return jf[k]; }).sort(function (a, b) { return a.nama < b.nama ? -1 : 1; })
  };
}

function getMatriksJabatanSatker_(filterKodeSatker) {
  const akses = resolusiAksesJf_();
  const targetSatker = akses.is_admin ? String(filterKodeSatker || '').trim() : akses.kode_satker;

  if (!akses.is_admin && !targetSatker) {
    return { items: [], pjlp_ringkas: [], terkunci: true };
  }

  const petaRows = bacaTabelAman_('Master_Peta_Jabatan').rows;
  const pegAktif = bacaTabelAman_('Data_Pegawai').rows.filter(function (p) {
    return boolSheet_(p.aktif);
  });

  const asnAktif = pegAktif.filter(function (p) {
    const st = String(p.status_pegawai || '').toUpperCase();
    return st !== 'PJLP' && st !== 'NON_ASN' && st !== 'TENAGA KONTRAK';
  });

  const items = [];
  petaRows.forEach(function (j) {
    let kodeUnit = '';
    Object.keys(PETA_UNIT_ESELON2).forEach(function (k) {
      if (cocokUnitEselon2_(j.unit_eselon_2, k)) kodeUnit = k;
    });
    if (targetSatker && kodeUnit !== targetSatker) return;

    const kunciJab = normTeksJabatan_(j.nama_jabatan);
    const pemangku = asnAktif.filter(function (p) {
      if (kodeUnit && String(p.kode_satker || '') !== kodeUnit) return false;
      return normTeksJabatan_(p.jabatan) === kunciJab;
    });

    const formasi = Number(j.formasi_sk_menteri) || 0;
    const abk = Number(j.rekomendasi_abk !== undefined ? j.rekomendasi_abk : j.rekomendasi_abk_konsultan) || 0;
    const bezetting = pemangku.length;

    items.push({
      kode_jabatan: j.kode_jabatan || '',
      kode_satker: kodeUnit,
      unit_eselon_2: j.unit_eselon_2 || '',
      tim_kerja: j.tim_kerja || '',
      rumpun_jabatan: j.rumpun_jabatan || '',
      nama_jabatan: j.nama_jabatan || '',
      jenjang_atau_kelas: j.jenjang_atau_kelas || '',
      formasi_sk_menteri: formasi,
      rekomendasi_abk: abk,
      bezetting: bezetting,
      selisih: formasi - bezetting,
      jam_kerja_efektif: Number(j.jam_kerja_efektif) || 1250,
      ikhtisar_infojab: j.ikhtisar_infojab || '',
      kualifikasi_pendidikan: j.kualifikasi_pendidikan || '',
      tugas_pokok_rincian: j.tugas_pokok_rincian || j.tugas_pokok_ringkas || '',
      iki_mandatory_jf: j.iki_mandatory_jf || '',
      regulasi_jf_acuan: j.regulasi_jf_acuan || '',
      tingkat_keterhubungan_sotk: j.tingkat_keterhubungan_sotk || 'Terhubung',
      kelompok_peran_unit: j.kelompok_peran_unit || 'Corporate Support',
      catatan_kesesuaian_tu: j.catatan_kesesuaian_tu || '',
      daftar_pemangku: pemangku.map(function (p) {
        return { nama: p.nama, jenjang: p.jenjang_jf || p.jabatan, pangkat: p.pangkat_gol || '-' };
      })
    });
  });

  // Zona terpisah kepatuhan UU 20/2023 Ps. 65-66: PJLP tidak masuk bezetting jabatan ASN
  const pjlpFilter = pegAktif.filter(function (p) {
    const st = String(p.status_pegawai || '').toUpperCase();
    const isPjlp = st === 'PJLP' || st === 'NON_ASN' || st === 'TENAGA KONTRAK';
    if (!isPjlp) return false;
    return !targetSatker || String(p.kode_satker || '') === targetSatker;
  });

  const grupPjlp = {};
  pjlpFilter.forEach(function (p) {
    const key = String(p.kode_satker || '-') + '|' + String(p.jabatan || 'Jasa Penunjang');
    if (!grupPjlp[key]) grupPjlp[key] = { kode_satker: String(p.kode_satker || '-'), layanan: p.jabatan || 'Jasa Penunjang', jumlah: 0 };
    grupPjlp[key].jumlah++;
  });

  return {
    items: items,
    pjlp_ringkas: Object.keys(grupPjlp).map(function (k) { return grupPjlp[k]; }),
    terkunci: false
  };
}

function getReferensiFormasiJf_(filterKodeSatker) {
  const akses = resolusiAksesJf_();
  const targetSatker = akses.is_admin ? String(filterKodeSatker || '').trim() : akses.kode_satker;
  const formulaRows = bacaTabelAman_('Ref_Formula_Formasi_JF').rows;
  const pegAsn = bacaTabelAman_('Data_Pegawai').rows.filter(function (p) {
    const st = String(p.status_pegawai || '').toUpperCase();
    return boolSheet_(p.aktif) && st !== 'PJLP' && st !== 'NON_ASN';
  });

  const formulas = formulaRows.map(function (f) {
    const namaBersih = String(f.nama_jf || '').replace(/\s*\([^)]*\)\s*/g, '').trim();
    const kunciJf = normTeksJabatan_(namaBersih);
    const eksisting = pegAsn.filter(function (p) {
      if (targetSatker && String(p.kode_satker || '') !== targetSatker) return false;
      return normTeksJabatan_(p.jabatan) === kunciJf;
    });

    const perJenjang = {};
    eksisting.forEach(function (p) {
      const j = String(p.jenjang_jf || 'Belum Terpetakan').trim();
      perJenjang[j] = (perJenjang[j] || 0) + 1;
    });

    return {
      kode_formula: f.kode_formula || '',
      nama_jf: f.nama_jf || '',
      instansi_pembina: f.instansi_pembina || '',
      metode_hitung: f.metode_hitung || '',
      satuan_output_atau_objek: f.satuan_output_atau_objek || '',
      nilai_skr_atau_norma_waktu: String(f.nilai_skr_atau_norma_waktu || ''),
      persen_pertama: String(f.persen_pertama || '0'),
      persen_muda: String(f.persen_muda || '0'),
      persen_madya: String(f.persen_madya || '0'),
      persen_utama: String(f.persen_utama || '0'),
      persen_terampil: String(f.persen_terampil || '0'),
      persen_mahir: String(f.persen_mahir || '0'),
      persen_penyelia: String(f.persen_penyelia || '0'),
      rumus_perhitungan_teks: f.rumus_perhitungan_teks || '',
      dokumen_bukti_dukung: f.dokumen_bukti_dukung || '',
      regulasi_acuan: f.regulasi_acuan || '',
      bezetting_total: eksisting.length,
      bezetting_jenjang: perJenjang
    };
  });

  return {
    is_admin: akses.is_admin,
    kode_satker: targetSatker,
    formulas: formulas
  };
}

function getReferensiKoefisienAk_() {
  return {
    koefisien: bacaTabelAman_('Ref_Koefisien_AK').rows,
    pengali_skp: PENGALI_PREDIKAT_SKP
  };
}

function getDaftarPegawaiJfSatker_(filterKodeSatker) {
  const akses = resolusiAksesJf_();
  const targetSatker = akses.is_admin ? String(filterKodeSatker || '').trim() : akses.kode_satker;

  if (!akses.is_admin && !targetSatker) return [];

  const pegRows = bacaTabelAman_('Data_Pegawai').rows;
  return pegRows
    .filter(function (p) {
      if (!boolSheet_(p.aktif)) return false;
      const st = String(p.status_pegawai || '').toUpperCase();
      if (st === 'PJLP' || st === 'NON_ASN' || st === 'TENAGA KONTRAK') return false;
      if (targetSatker && String(p.kode_satker || '') !== targetSatker) return false;
      const gab = String(p.jenjang_jf || '') + ' ' + String(p.jabatan || '');
      return /(ahli\s+(pertama|muda|madya|utama)|pemula|terampil|mahir|penyelia)/i.test(gab);
    })
    .map(function (p) {
      // Masking sebagian NIP untuk non-admin sesuai prinsip minimisasi data UU PDP
      const nipAsli = String(p.nip_atau_id || '');
      return {
        nip_atau_id: nipAsli,
        nip_tampil: akses.is_admin ? nipAsli : (nipAsli.slice(0, 8) + '******' + nipAsli.slice(-4)),
        nama: p.nama || '',
        kode_satker: String(p.kode_satker || ''),
        unit_kerja: p.unit_kerja || '',
        jabatan: p.jabatan || '',
        jenjang_jf: p.jenjang_jf || '',
        pangkat_gol: p.pangkat_gol || '',
        angka_kredit_terakhir: Number(String(p.angka_kredit_terakhir || '0').replace(',', '.')) || 0,
        tanggal_cut_off_pak: String(p.tanggal_cut_off_pak || '').slice(0, 10),
        status_ukom: p.status_ukom || 'Belum Lulus'
      };
    });
}

function hitungPeriodeKpTerdekat_(bulanDibutuhkan) {
  const now = new Date();
  const targetDate = new Date(now.getFullYear(), now.getMonth() + Math.max(0, Math.ceil(bulanDibutuhkan)), 1);
  if (targetDate <= now) targetDate.setMonth(targetDate.getMonth() + 1);
  const namaBulan = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  return '1 ' + namaBulan[targetDate.getMonth()] + ' ' + targetDate.getFullYear();
}

function proyeksiAkPegawaiSatker_(payload) {
  const akses = resolusiAksesJf_();
  const nip = String(payload && payload.nip_atau_id || '').trim();
  if (!nip) throw new Error('Pilih pegawai JF terlebih dahulu.');

  const daftar = getDaftarPegawaiJfSatker_(akses.is_admin ? '' : akses.kode_satker);
  const peg = daftar.filter(function (x) { return x.nip_atau_id === nip; })[0];
  if (!peg) throw new Error('Data pegawai JF tidak ditemukan atau di luar kewenangan satuan kerja Anda.');

  const refRows = bacaTabelAman_('Ref_Koefisien_AK').rows;
  const jenjangNorm = String(peg.jenjang_jf || '').trim().toLowerCase();
  const ref = refRows.filter(function (r) {
    return String(r.jenjang_jf || '').trim().toLowerCase() === jenjangNorm;
  })[0];
  if (!ref) throw new Error('Referensi koefisien untuk jenjang "' + peg.jenjang_jf + '" belum tersedia di Ref_Koefisien_AK.');

  const predikat = String(payload.predikat_skp || 'Baik');
  const pengali = PENGALI_PREDIKAT_SKP[predikat] || 1.0;
  const koefDasar = Number(String(ref.koefisien_ak_tahunan || '0').replace(/[^0-9.,]/g, '').replace(',', '.')) || 12.5;
  const akPerTahun = Number((koefDasar * pengali).toFixed(4));
  const akPerBulan = akPerTahun / 12;

  const targetKp = Number(String(ref.target_ak_naik_pangkat || '0').replace(/[^0-9.,]/g, '').replace(',', '.')) || 50;
  const targetJenjang = Number(String(ref.target_ak_naik_jenjang || '0').replace(/[^0-9.,]/g, '').replace(',', '.')) || 0;
  const bonusIjazah = payload.klaim_ijazah ? Number((0.25 * targetKp).toFixed(3)) : 0;
  const akSaatIni = Number((peg.angka_kredit_terakhir + bonusIjazah).toFixed(3));

  const kurangKp = Math.max(0, Number((targetKp - akSaatIni).toFixed(3)));
  const bulanKp = akPerBulan > 0 ? Math.ceil(kurangKp / akPerBulan) : 0;
  const tmtKp = hitungPeriodeKpTerdekat_(bulanKp);

  const kurangJenjang = targetJenjang > 0 ? Math.max(0, Number((targetJenjang - akSaatIni).toFixed(3))) : 0;
  const bulanJenjang = targetJenjang > 0 && akPerBulan > 0 ? Math.ceil(kurangJenjang / akPerBulan) : 0;
  const tmtJenjang = targetJenjang > 0 ? hitungPeriodeKpTerdekat_(bulanJenjang) : 'Jenjang Puncak';

  auditLog_(
    'PROYEKSI_AK_JF',
    akses.is_admin ? nip : peg.nip_tampil,
    'Satker=' + peg.kode_satker + ', Predikat=' + predikat + ', AK_Proyeksi=' + akSaatIni + ', Est_KP=' + tmtKp
  );

  return {
    pegawai: peg,
    predikat_skp: predikat,
    pengali_persen: Math.round(pengali * 100),
    koefisien_dasar: koefDasar,
    ak_per_tahun: akPerTahun,
    ak_per_bulan: Number(akPerBulan.toFixed(4)),
    bonus_ijazah: bonusIjazah,
    ak_total_simulasi: akSaatIni,
    target_kp: targetKp,
    kurang_kp: kurangKp,
    bulan_kp: bulanKp,
    estimasi_tmt_kp: tmtKp,
    target_jenjang: targetJenjang,
    kurang_jenjang: kurangJenjang,
    bulan_jenjang: bulanJenjang,
    estimasi_tmt_jenjang: tmtJenjang,
    syarat_diklat_ukom: ref.syarat_diklat_ukom || ''
  };
}

function simpanReferensiJfAdmin_(payload) {
  const akses = resolusiAksesJf_();
  if (!akses.is_admin) throw new Error('Akses ditolak: hanya Admin SDMO Pusat yang dapat mengubah tabel referensi.');

  const target = String(payload && payload.tab || '').trim();
  const data = payload && payload.row ? payload.row : {};
  const petaKunci = {
    KB_Prosedur_SDM: 'kode_sop',
    Database_Peraturan: 'id_peraturan',
    Ref_Formula_Formasi_JF: 'kode_formula',
    Ref_Koefisien_AK: 'jenjang_jf'
  };
  const kolomKunci = petaKunci[target];
  if (!kolomKunci) throw new Error('Target tabel referensi tidak valid.');
  if (!String(data[kolomKunci] || '').trim()) throw new Error('Kolom kunci "' + kolomKunci + '" wajib diisi.');

  return denganKunci_('simpanRefJf_' + target, function () {
    const status = upsert_(target, kolomKunci, data);
    auditLog_('UBAH_REF_JF', target + ':' + data[kolomKunci], status);
    return { pesan: 'Data pada ' + target + ' berhasil ' + status + '.' };
  });
}
// ===== Paket 8: formulir peraturan sederhana (Peta regulasi) =====
// Wajib: jenis, nomor, tahun, tentang. Sisanya boleh kosong:
// - id_peraturan dibuat otomatis (REG-nnn); peraturan dengan jenis+nomor+tahun yang sama diperbarui, bukan diduplikasi.
// - kolom jabatan_terkait ditambahkan ke sheet bila belum ada.
function normKunciPeraturan_(jenis, nomor, tahun) {
  return [jenis, nomor, tahun].map(function (x) { return String(x || '').toLowerCase().replace(/[^a-z0-9]/g, ''); }).join('|');
}
function simpanPeraturan_(row) {
  const akses = resolusiAksesJf_();
  if (!akses.is_admin) throw new GalatPengguna_('Hanya Admin SDMO Pusat yang dapat menambah atau mengubah peraturan.');
  const r = row || {};
  const ambil = function (k) { return String(r[k] == null ? '' : r[k]).replace(/\s+/g, ' ').trim(); };
  const o = {
    id_peraturan: ambil('id_peraturan'), jenis_peraturan: ambil('jenis_peraturan'), nomor_peraturan: ambil('nomor_peraturan'),
    tahun: ambil('tahun'), tentang: ambil('tentang'), instansi: ambil('instansi'), kategori: ambil('kategori'),
    status_berlaku: ambil('status_berlaku') || 'Berlaku', link_dokumen: ambil('link_dokumen'), catatan: ambil('catatan'),
    jabatan_terkait: ambil('jabatan_terkait')
  };
  const kurang = [['jenis_peraturan', 'Jenis peraturan'], ['nomor_peraturan', 'Nomor'], ['tahun', 'Tahun'], ['tentang', 'Tentang']]
    .filter(function (x) { return !o[x[0]]; }).map(function (x) { return x[1]; });
  if (kurang.length) throw new GalatPengguna_('Belum diisi: ' + kurang.join(', ') + '.');
  if (!/^(19|20)\d\d$/.test(o.tahun)) throw new GalatPengguna_('Tahun harus 4 angka, mis. 2023.');
  if (o.link_dokumen && !/^https?:\/\//i.test(o.link_dokumen)) throw new GalatPengguna_('Tautan naskah harus diawali https:// (atau kosongkan).');

  return denganKunci_('simpanPeraturan', function () {
    const sh = sheet_('Database_Peraturan');
    let header = sh.getRange(1, 1, 1, Math.max(1, sh.getLastColumn())).getValues()[0].map(function (h) { return String(h || '').trim(); });
    // Kolom yang belum ada (mis. jabatan_terkait) ditambahkan di ujung kanan.
    const kurangKolom = Object.keys(o).filter(function (k) { return header.indexOf(k) < 0; });
    if (kurangKolom.length) {
      const awal = header.filter(Boolean).length;
      sh.getRange(1, awal + 1, 1, kurangKolom.length).setValues([kurangKolom]).setFontWeight('bold');
      header = header.filter(Boolean).concat(kurangKolom);
    }
    const t = bacaTabel_('Database_Peraturan');
    const kunci = normKunciPeraturan_(o.jenis_peraturan, o.nomor_peraturan, o.tahun);
    let ada = o.id_peraturan ? t.rows.filter(function (x) { return String(x.id_peraturan) === o.id_peraturan; })[0] : null;
    if (!ada) ada = t.rows.filter(function (x) { return normKunciPeraturan_(x.jenis_peraturan, x.nomor_peraturan, x.tahun) === kunci; })[0] || null;
    if (ada) o.id_peraturan = String(ada.id_peraturan);
    // Dari tombol Ubah (ganti_semua) isian kosong berarti dikosongkan. Dari Tambah yang ternyata sudah ada,
    // isian kosong dibiarkan seperti di sheet supaya tautan/catatan lama tidak terhapus.
    if (ada && !r.ganti_semua) Object.keys(o).forEach(function (k) { if (o[k] === '') delete o[k]; });
    if (!o.id_peraturan) {
      let maks = 0;
      t.rows.forEach(function (x) { const m = String(x.id_peraturan || '').match(/(\d+)\s*$/); if (m) maks = Math.max(maks, Number(m[1])); });
      o.id_peraturan = 'REG-' + String(maks + 1).padStart(3, '0');
    }
    const status = upsert_('Database_Peraturan', 'id_peraturan', o);
    auditLog_('UBAH_REF_JF', 'Database_Peraturan:' + o.id_peraturan, status);
    return { id_peraturan: o.id_peraturan, status: status,
      pesan: o.jenis_peraturan + ' ' + o.nomor_peraturan + '/' + o.tahun + (status === 'ditambah' ? ' ditambahkan' : ' diperbarui') + ' (' + o.id_peraturan + ').' };
  });
}
