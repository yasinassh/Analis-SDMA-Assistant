// Penanda versi untuk pemeriksa file di Beranda (Paket 8). Naikkan bila file ini diganti di paket berikutnya.
var VERSI_BERKAS_DATA = 8;

/**
 * SDMA Assistant - Akses data (Sheets/Drive) untuk Pengaturan, Master Pegawai, Aset, dan Mapping.
 * Semua fungsi di sini PRIVAT (akhiran _). Endpoint Web App ada di Web.gs.
 * Setiap penulisan memakai LockService + Audit_Log. Tidak ada penghapusan permanen (hanya nonaktifkan).
 */

const TZ = 'Asia/Jakarta';
const KONFIG_EDITABLE = [
  'nama_kementerian', 'nama_ditjen', 'kota_surat', 'alamat_kop', 'kode_klasifikasi_default',
  'format_nomor_asn', 'format_nomor_nonasn', 'format_nomor_tnd', 'toleransi_selisih', 'akhiran_kode_unit_ppk',
  'email_pic_sdm', 'admin_sdm_emails', 'url_ekinerja_bkn', 'url_penilaian_internal',
  'target_jp_pns', 'target_jp_pppk', 'hari_alert_h_minus', 'bup_usia_default'
];
const JENIS_ASET = {
  LOGO_KEMENTERIAN: 'Logo Kementerian',
  LAMBANG_GARUDA: 'Lambang Garuda',
  TTD_PPABP: 'Tanda tangan PPABP',
  TTD_PPK: 'Tanda tangan PPK'
};
const JENIS_TEMPLATE = {
  ASN: { kunci: 'template_asn_id', dokumen: 'SURAT_PENGHASILAN_ASN' },
  NON_ASN: { kunci: 'template_nonasn_id', dokumen: 'SURAT_PENGHASILAN_NON_ASN' }
};
const JENIS_PEJABAT = ['PPABP', 'PPK', 'PIMPINAN_UNIT', 'LAINNYA'];
const BATAS_ASET_BYTE = 2 * 1024 * 1024;

function sheet_(nama) {
  const sh = getDb_().getSheetByName(nama);
  if (!sh) throw new Error('Sheet "' + nama + '" belum ada. Jalankan menu SDMA Assistant > Setup awal sistem dulu.');
  return sh;
}

function boolSheet_(v) { return v === true || String(v).toUpperCase() === 'TRUE'; }

function bacaTabel_(nama) {
  const v = sheet_(nama).getDataRange().getValues();
  const header = v.shift();
  const rows = [];
  v.forEach(function (r, i) {
    if (r.every(function (c) { return c === ''; })) return;
    const o = { _baris: i + 2 };
    header.forEach(function (h, j) {
      o[h] = r[j] instanceof Date ? Utilities.formatDate(r[j], TZ, 'yyyy-MM-dd HH:mm') : r[j];
    });
    rows.push(o);
  });
  return { header: header, rows: rows };
}

function upsert_(nama, kolomKunci, obj) {
  const sh = sheet_(nama);
  const t = bacaTabel_(nama);
  const ada = t.rows.filter(function (r) { return String(r[kolomKunci]) === String(obj[kolomKunci]); })[0];
  const nilai = t.header.map(function (h) { return obj[h] !== undefined ? obj[h] : (ada ? ada[h] : ''); });
  if (ada) { sh.getRange(ada._baris, 1, 1, nilai.length).setValues([nilai]); return 'diperbarui'; }
  sh.getRange(sh.getLastRow() + 1, 1, 1, nilai.length).setValues([nilai]);
  return 'ditambah';
}

function perbaruiBanyak_(nama, kolomKunci, daftar) {
  const rng = sheet_(nama).getDataRange();
  const v = rng.getValues();
  const header = v[0], k = header.indexOf(kolomKunci), idx = {};
  for (let i = 1; i < v.length; i++) idx[String(v[i][k])] = i;
  let n = 0;
  daftar.forEach(function (d) {
    const i = idx[String(d[kolomKunci])];
    if (i === undefined) return;
    header.forEach(function (h, j) { if (d[h] !== undefined) v[i][j] = d[h]; });
    n++;
  });
  rng.setValues(v);
  return n;
}

function bacaKonfig_() {
  const m = {};
  bacaTabel_('Konfigurasi_Umum').rows.forEach(function (r) { m[r.kunci] = String(r.nilai); });
  return m;
}

function setKonfig_(kunci, nilai) {
  const sh = sheet_('Konfigurasi_Umum');
  const r = bacaTabel_('Konfigurasi_Umum').rows.filter(function (x) { return x.kunci === kunci; })[0];
  if (r) sh.getRange(r._baris, 2).setValue(String(nilai));
  else sh.getRange(sh.getLastRow() + 1, 1, 1, 3).setValues([[kunci, String(nilai), '']]);
}

function simpanKonfig_(o) {
  return denganKunci_('simpanKonfig', function () {
    const diubah = [];
    KONFIG_EDITABLE.forEach(function (k) {
      if (o[k] === undefined) return;
      let v = String(o[k]).trim();
      if (k === 'toleransi_selisih') {
        const n = Number(v === '' ? '0' : v);
        if (isNaN(n) || n < 0) throw new Error('toleransi_selisih harus angka 0 atau lebih');
        v = String(n);
      }
      if ((k === 'format_nomor_asn' || k === 'format_nomor_nonasn' || k === 'format_nomor_tnd') && v !== '' && v.indexOf('{nomor_urut}') < 0) {
        throw new Error(k + ' harus memuat {nomor_urut}');
      }
      if (k === 'email_pic_sdm' && v !== '' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) {
        throw new Error('email_pic_sdm bukan alamat email yang valid');
      }
      if (k === 'target_jp_pns' || k === 'target_jp_pppk') {
        const n = Number(v);
        if (!(n > 0 && n <= 1000)) throw new Error(k + ' harus angka lebih dari 0');
        v = String(n);
      }
      if (k === 'hari_alert_h_minus') {
        const n = Number(v);
        if (!(Number.isInteger(n) && n >= 1 && n <= 365)) throw new Error('hari_alert_h_minus harus bilangan bulat 1-365');
        v = String(n);
      }
      if (k === 'bup_usia_default') {
        const n = Number(v);
        if (!(Number.isInteger(n) && n >= 50 && n <= 70)) throw new Error('bup_usia_default harus bilangan bulat 50-70');
        v = String(n);
      }
      setKonfig_(k, v);
      diubah.push(k);
    });
    auditLog_('UBAH_KONFIG', 'Konfigurasi_Umum', diubah.join(', '));
    return { diubah: diubah };
  });
}

function muatAwal_() {
  const ss = getDb_();
  const hilang = Object.keys(DEFINISI_SHEET).filter(function (n) { return !ss.getSheetByName(n); });
  if (hilang.length) return { sheet_hilang: hilang };
  const konfig = bacaKonfig_();
  const satker = bacaTabel_('Daftar_Satuan_Kerja').rows.filter(function (r) { return boolSheet_(r.aktif); });
  const pejabat = { PPABP: 0, PPK: 0 };
  bacaTabel_('Daftar_Pejabat').rows.forEach(function (r) {
    if (boolSheet_(r.aktif) && pejabat[r.jenis_penandatangan] !== undefined) pejabat[r.jenis_penandatangan]++;
  });
  const aset = {};
  Object.keys(JENIS_ASET).forEach(function (k) { aset[k] = false; });
  bacaTabel_('Aset_Visual').rows.forEach(function (r) {
    if (boolSheet_(r.aktif) && aset[r.jenis_aset] !== undefined) aset[r.jenis_aset] = true;
  });
  const peg = bacaTabel_('Data_Pegawai').rows;
  const perStatus = {};
  peg.forEach(function (r) {
    if (!boolSheet_(r.aktif)) return;
    const s = r.status_pegawai === 'NON_ASN' ? 'PJLP' : r.status_pegawai;
    perStatus[s] = (perStatus[s] || 0) + 1;
  });
  return {
    sheet_hilang: [],
    konfig: konfig,
    ringkas: {
      satker_aktif: satker.length,
      pejabat: pejabat,
      aset: aset,
      pegawai_total: peg.length,
      pegawai_per_status: perStatus,
      template_asn: !!konfig.template_asn_id,
      template_nonasn: !!konfig.template_nonasn_id,
      folder_output: !!konfig.folder_output_id,
      folder_aset: !!konfig.folder_aset_id
    }
  };
}

function simpanSatker_(o, mode) {
  return denganKunci_('simpanSatker', function () {
    const kode = String(o.kode_satker || '').trim();
    if (!kode) throw new Error('kode_satker wajib diisi');
    if (!String(o.nama_satker || '').trim()) throw new Error('nama_satker wajib diisi');
    const ada = bacaTabel_('Daftar_Satuan_Kerja').rows.some(function (r) { return String(r.kode_satker) === kode; });
    if (mode === 'tambah' && ada) throw new Error('kode_satker "' + kode + '" sudah ada. Gunakan Edit.');
    if (mode === 'edit' && !ada) throw new Error('kode_satker "' + kode + '" tidak ditemukan.');
    const d = {};
    DEFINISI_SHEET.Daftar_Satuan_Kerja.forEach(function (f) {
      if (o[f] !== undefined) d[f] = typeof o[f] === 'boolean' ? o[f] : String(o[f]).trim();
    });
    d.kode_satker = kode;
    d.aktif = d.aktif === undefined ? true : (d.aktif === true || String(d.aktif).toLowerCase() === 'true');
    const hasil = upsert_('Daftar_Satuan_Kerja', 'kode_satker', d);
    auditLog_('SIMPAN_SATKER', kode, hasil);
    const peringatan = [];
    if (!d.kode_unit_surat) peringatan.push('kode_unit_surat masih kosong (dibutuhkan untuk nomor surat).');
    return { pesan: 'Satuan kerja ' + hasil + '.', peringatan: peringatan };
  });
}

function simpanPejabat_(o) {
  return denganKunci_('simpanPejabat', function () {
    const jenis = String(o.jenis_penandatangan || '').toUpperCase();
    if (JENIS_PEJABAT.indexOf(jenis) < 0) throw new Error('jenis_penandatangan harus: ' + JENIS_PEJABAT.join(', '));
    const nama = String(o.nama || '').trim();
    if (!nama) throw new Error('Nama wajib diisi');
    const n = cekNIP(o.nip);
    if (!n.ok) throw new Error('NIP: ' + n.error);
    const kode = String(o.kode_satker || '').trim();
    if (kode && !bacaTabel_('Daftar_Satuan_Kerja').rows.some(function (r) { return String(r.kode_satker) === kode; })) {
      throw new Error('kode_satker "' + kode + '" belum ada di Satuan Kerja');
    }
    const aktif = o.aktif === true || String(o.aktif).toLowerCase() === 'true';
    const t = bacaTabel_('Daftar_Pejabat');
    let id = String(o.id_pejabat || '').trim();
    if (!id) {
      let maks = 0;
      t.rows.forEach(function (r) { const m = /^P-(\d+)$/.exec(String(r.id_pejabat)); if (m) maks = Math.max(maks, Number(m[1])); });
      id = 'P-' + ('0000' + (maks + 1)).slice(-4);
    }
    const dinonaktifkan = [];
    if (aktif && jenis !== 'LAINNYA' && jenis !== 'PIMPINAN_UNIT') {
      const kolomAktif = t.header.indexOf('aktif') + 1;
      t.rows.forEach(function (r) {
        if (String(r.id_pejabat) !== id && boolSheet_(r.aktif) && String(r.jenis_penandatangan) === jenis && String(r.kode_satker) === kode) {
          sheet_('Daftar_Pejabat').getRange(r._baris, kolomAktif).setValue(false);
          dinonaktifkan.push(r.nama);
        }
      });
    }
    upsert_('Daftar_Pejabat', 'id_pejabat', {
      id_pejabat: id, jenis_penandatangan: jenis, nama: nama, nip: n.nip,
      jabatan: String(o.jabatan || '').trim(), kode_satker: kode, aktif: aktif
    });
    auditLog_('SIMPAN_PEJABAT', id, jenis + ' ' + nama + (dinonaktifkan.length ? ' | dinonaktifkan: ' + dinonaktifkan.join(', ') : ''));
    return { pesan: 'Pejabat disimpan.' + (dinonaktifkan.length ? ' Pejabat ' + jenis + ' sebelumnya dinonaktifkan: ' + dinonaktifkan.join(', ') + '.' : '') };
  });
}

function ctxPegawai_() {
  const satker = {}, nip = {};
  bacaTabel_('Daftar_Satuan_Kerja').rows.forEach(function (r) { satker[String(r.kode_satker)] = true; });
  bacaTabel_('Data_Pegawai').rows.forEach(function (r) { nip[String(r.nip_atau_id)] = r._baris; });
  return { satkerAda: satker, nipAda: nip };
}

function simpanPegawai_(o, mode) {
  return denganKunci_('simpanPegawai', function () {
    const ctx = ctxPegawai_();
    const v = validasiPegawai(o, ctx);
    if (v.error.length) throw new Error(v.error.join('; '));
    const ada = !!ctx.nipAda[v.data.nip_atau_id];
    if (mode === 'tambah' && ada) throw new Error('NIP/ID sudah ada. Gunakan Edit.');
    if (mode === 'edit' && !ada) throw new Error('NIP/ID tidak ditemukan.');
    if (v.data.aktif === undefined) v.data.aktif = true;
    // Pertahankan kolom portal AB-AC jika ada pada form
    if (o.tanggal_cut_off_pak !== undefined) v.data.tanggal_cut_off_pak = String(o.tanggal_cut_off_pak || '').trim();
    if (o.status_ukom !== undefined) v.data.status_ukom = String(o.status_ukom || '').trim();
    const hasil = upsert_('Data_Pegawai', 'nip_atau_id', v.data);
    auditLog_('SIMPAN_PEGAWAI', v.data.nip_atau_id, hasil);
    return { pesan: 'Pegawai ' + hasil + '.', peringatan: v.peringatan };
  });
}

function setAktifPegawai_(nip, aktif) {
  return denganKunci_('setAktifPegawai', function () {
    const n = perbaruiBanyak_('Data_Pegawai', 'nip_atau_id', [{ nip_atau_id: String(nip), aktif: !!aktif }]);
    if (!n) throw new Error('NIP/ID tidak ditemukan.');
    auditLog_(aktif ? 'AKTIFKAN_PEGAWAI' : 'NONAKTIFKAN_PEGAWAI', nip, '');
    return { pesan: aktif ? 'Pegawai diaktifkan.' : 'Pegawai dinonaktifkan.' };
  });
}

function previewImportPegawai_(teks, jenis) {
  const h = prosesImportPegawai(teks, ctxPegawai_(), jenis);
  h.valid = h.valid.length;
  h.error = h.error.slice(0, 500);
  h.peringatan = h.peringatan.slice(0, 100);
  return h;
}

function simpanImportPegawai_(teks, mode, jenis) {
  return denganKunci_('importPegawai', function () {
    const ctx = ctxPegawai_();
    const h = prosesImportPegawai(teks, ctx, jenis);
    if (h.kolom_hilang.length) throw new Error('Kolom wajib hilang: ' + h.kolom_hilang.join(', '));
    if (!h.valid.length) throw new Error('Tidak ada baris valid untuk disimpan.');
    const r = rencanaImport(h.valid, ctx, mode);
    const shPeg = sheet_('Data_Pegawai');
    const header = shPeg.getRange(1, 1, 1, shPeg.getLastColumn()).getValues()[0].map(String).filter(function (x) { return x; });
    if (r.tambah.length) {
      const nilai = r.tambah.map(function (d) {
        if (d.aktif === undefined) d.aktif = true;
        return header.map(function (k) { return d[k] === undefined ? '' : d[k]; });
      });
      shPeg.getRange(shPeg.getLastRow() + 1, 1, nilai.length, header.length).setValues(nilai);
    }
    const diperbarui = r.perbarui.length ? perbaruiBanyak_('Data_Pegawai', 'nip_atau_id', r.perbarui) : 0;
    auditLog_('IMPORT_PEGAWAI', 'Data_Pegawai', 'tambah=' + r.tambah.length + ', perbarui=' + diperbarui + ', lewati=' + r.lewati.length + ', error=' + h.error.length + ', beda_jenis=' + h.beda_jenis + ', mode=' + mode + ', jenis=' + (h.jenis || 'SEMUA'));
    return { tambah: r.tambah.length, perbarui: diperbarui, lewati: r.lewati.length, error: h.error.length, beda_jenis: h.beda_jenis, jenis: h.jenis };
  });
}

function pastikanFolder_(kunciKonfig, namaDefault) {
  const id = bacaKonfig_()[kunciKonfig];
  if (id) return DriveApp.getFolderById(id);
  const f = DriveApp.createFolder(namaDefault);
  setKonfig_(kunciKonfig, f.getId());
  auditLog_('BUAT_FOLDER', kunciKonfig, f.getId());
  return f;
}

function setFolder_(jenis, idAtauUrl) {
  return denganKunci_('setFolder', function () {
    const peta = { output: ['folder_output_id', 'SDMA Assistant - Output'], aset: ['folder_aset_id', 'SDMA Assistant - Aset'] };
    if (!peta[jenis]) throw new Error('Jenis folder tidak dikenal');
    if (!String(idAtauUrl || '').trim()) {
      const f = pastikanFolder_(peta[jenis][0], peta[jenis][1]);
      return { pesan: 'Folder siap: ' + f.getName(), id: f.getId() };
    }
    const id = ekstrakIdDrive(idAtauUrl);
    if (!id) throw new Error('ID/URL folder tidak valid');
    const f = DriveApp.getFolderById(id);
    setKonfig_(peta[jenis][0], id);
    auditLog_('SET_FOLDER', peta[jenis][0], id);
    return { pesan: 'Folder diatur: ' + f.getName(), id: id };
  });
}

function simpanTemplate_(jenis, idAtauUrl) {
  return denganKunci_('simpanTemplate', function () {
    const j = JENIS_TEMPLATE[jenis];
    if (!j) throw new Error('Jenis template harus ASN atau NON_ASN');
    const id = ekstrakIdDrive(idAtauUrl);
    if (!id) throw new Error('ID/URL Google Docs tidak valid');
    const f = DriveApp.getFileById(id);
    if (f.getMimeType() !== MimeType.GOOGLE_DOCS) throw new Error('File itu bukan Google Docs.');
    const sh = sheet_('Template_Dokumen');
    const t = bacaTabel_('Template_Dokumen');
    let versi = 0;
    t.rows.forEach(function (r) {
      if (r.jenis_dokumen === j.dokumen) {
        versi = Math.max(versi, Number(r.versi) || 0);
        sh.getRange(r._baris, t.header.indexOf('aktif') + 1).setValue(false);
      }
    });
    sh.getRange(sh.getLastRow() + 1, 1, 1, t.header.length).setValues([[j.dokumen, f.getName(), id, versi + 1, true]]);
    setKonfig_(j.kunci, id);
    auditLog_('SIMPAN_TEMPLATE', j.dokumen, 'versi ' + (versi + 1) + ' ' + id);
    return { pesan: 'Template "' + f.getName() + '" disimpan sebagai versi ' + (versi + 1) + '.' };
  });
}

function unggahAset_(jenis, namaFile, mime, b64) {
  return denganKunci_('unggahAset', function () {
    if (!JENIS_ASET[jenis]) throw new Error('Jenis aset tidak dikenal');
    if (['image/png', 'image/jpeg'].indexOf(mime) < 0) throw new Error('Hanya PNG atau JPG.');
    if (!b64) throw new Error('File kosong');
    if (b64.length * 0.75 > BATAS_ASET_BYTE) throw new Error('File terlalu besar (maksimal 2 MB).');
    const folder = pastikanFolder_('folder_aset_id', 'SDMA Assistant - Aset');
    const ekstensi = mime === 'image/png' ? '.png' : '.jpg';
    const blob = Utilities.newBlob(Utilities.base64Decode(b64), mime, jenis + '_' + Utilities.formatDate(new Date(), TZ, 'yyyyMMdd_HHmmss') + ekstensi);
    const f = folder.createFile(blob);
    const sh = sheet_('Aset_Visual');
    const t = bacaTabel_('Aset_Visual');
    t.rows.forEach(function (r) {
      if (r.jenis_aset === jenis && boolSheet_(r.aktif)) sh.getRange(r._baris, t.header.indexOf('aktif') + 1).setValue(false);
    });
    sh.getRange(sh.getLastRow() + 1, 1, 1, t.header.length).setValues([[jenis, String(namaFile || ''), f.getId(), new Date(), true]]);
    auditLog_('UNGGAH_ASET', jenis, f.getId());
    return { pesan: JENIS_ASET[jenis] + ' tersimpan.' };
  });
}

function previewAset_(jenis) {
  const r = bacaTabel_('Aset_Visual').rows.filter(function (x) { return x.jenis_aset === jenis && boolSheet_(x.aktif); }).pop();
  if (!r) return null;
  const blob = DriveApp.getFileById(r.file_id).getBlob();
  return { nama: r.nama, waktu: r.waktu_upload, src: 'data:' + blob.getContentType() + ';base64,' + Utilities.base64Encode(blob.getBytes()) };
}

function daftarMapping_() {
  return {
    rows: bacaMapping_(),
    kolom_tersedia: KOLOM_ANGKA
  };
}

function simpanMapping_(daftar) {
  return denganKunci_('simpanMapping', function () {
    if (!Array.isArray(daftar) || !daftar.length) throw new Error('Daftar mapping kosong.');
    const jenisValid = ['ASN', 'NON_ASN'];
    const bagianValid = ['PENGHASILAN', 'POTONGAN', 'REKON'];
    const bersih = daftar.map(function (r, idx) {
      const jenis = String(r.jenis || '').trim().toUpperCase();
      const bagian = String(r.bagian || '').trim().toUpperCase();
      const urutan = Number(r.urutan);
      const komponen = String(r.komponen || '').trim();
      const sumber = String(r.sumber || '').trim();
      const aktif = r.aktif === true || String(r.aktif).toUpperCase() === 'TRUE';
      const catatan = String(r.catatan || '').trim();
      if (jenisValid.indexOf(jenis) < 0) throw new Error('Baris ' + (idx + 1) + ': jenis harus ASN atau NON_ASN');
      if (bagianValid.indexOf(bagian) < 0) throw new Error('Baris ' + (idx + 1) + ': bagian harus PENGHASILAN, POTONGAN, atau REKON');
      if (!(urutan >= 1 && urutan <= 99)) throw new Error('Baris ' + (idx + 1) + ': urutan harus angka 1-99');
      if (!komponen) throw new Error('Baris ' + (idx + 1) + ': nama komponen wajib diisi');
      if (sumber) {
        const p = sumber.split('.');
        if (p.length !== 2 || !KOLOM_ANGKA[p[0]] || KOLOM_ANGKA[p[0]].indexOf(p[1]) < 0) {
          throw new Error('Baris ' + (idx + 1) + ': sumber "' + sumber + '" tidak dikenal. Format harus tabel.kolom yang valid.');
        }
      }
      return [jenis, bagian, urutan, komponen, sumber, aktif, catatan];
    });
    const sh = sheet_('Mapping_Komponen');
    if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, 7).clearContent();
    sh.getRange(2, 1, bersih.length, 7).setValues(bersih);
    auditLog_('UBAH_MAPPING', 'Mapping_Komponen', bersih.length + ' baris mapping disimpan');
    return { pesan: bersih.length + ' baris mapping komponen berhasil disimpan.' };
  });
}

function resetMappingDefault_() {
  return simpanMapping_(DEFAULT_MAPPING);
}

function ambilBlobAset_(jenis) {
  const r = bacaTabel_('Aset_Visual').rows.filter(function (x) {
    return x.jenis_aset === jenis && boolSheet_(x.aktif);
  }).pop();
  if (!r) return null;
  return DriveApp.getFileById(r.file_id).getBlob();
}