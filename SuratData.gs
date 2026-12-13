/**
 * SDMA Assistant - Fase 1B: Engine Surat Keterangan Penghasilan (Format Ringkas 1 Halaman)
 */

const BATAS_CHUNK_SURAT = 5;

function kodeJenisDoc_(jenis) {
  return jenis === 'ASN' ? 'SURAT_PENGHASILAN_ASN' : 'SURAT_PENGHASILAN_NON_ASN';
}

function aktifBulan_(namaSheet, bulan, tahun) {
  return bacaTabel_(namaSheet).rows.filter(function (r) {
    return r.status_data === 'AKTIF' && Number(r.bulan) === Number(bulan) && Number(r.tahun) === Number(tahun);
  });
}

function bersihTeks_(v) {
  const s = String(v === null || v === undefined ? '' : v).trim();
  return s === '-' ? '' : s;
}

// ===== Dashboard Kelengkapan Bulanan =====
function kelengkapanBulanan_(bulan, tahun) {
  const b = Number(bulan), t = Number(tahun);
  const k = bacaKonfig_();
  const satkerMap = {};
  bacaTabel_('Daftar_Satuan_Kerja').rows.forEach(function (s) { satkerMap[String(s.kode_satker)] = s.nama_satker || s.kode_satker; });

  const h = hitungKelengkapan({
    pegawai: bacaTabel_('Data_Pegawai').rows,
    gaji: aktifBulan_('Gaji_Normalized', b, t),
    tukin: aktifBulan_('Tukin_Normalized', b, t),
    makan: aktifBulan_('UangMakan_Normalized', b, t),
    pjlp: aktifBulan_('NonASN_Bulanan', b, t),
    mapping: bacaMapping_(),
    toleransi: Number(k.toleransi_selisih) || 0
  });

  const belum = h.baris.filter(function (x) { return x.kurang.length > 0; }).map(function (x) {
    return { nama: x.nama, id: x.id, status: x.status, satker: satkerMap[x.kode_satker] || x.kode_satker, kurang: x.kurang.join(', ') };
  });
  const riwayat = bacaTabel_('Riwayat_Upload').rows.filter(function (r) {
    return Number(r.bulan) === b && Number(r.tahun) === t;
  }).reverse().slice(0, 10).map(function (r) {
    return { waktu: r.waktu, jenis: r.jenis_data, bulan: r.bulan, tahun: r.tahun, label: r.label_batch, valid: r.baris_valid, error: r.baris_error };
  });

  return { ringkasan: h.ringkasan, selisih: h.ringkasan.selisih, belum_lengkap: belum, riwayat_upload: riwayat };
}

// ===== Konteks Layar Surat =====
function muatKonteksSurat_() {
  const k = bacaKonfig_();
  const satker = bacaTabel_('Daftar_Satuan_Kerja').rows.filter(function (r) { return boolSheet_(r.aktif); })
    .map(function (r) { return { kode: String(r.kode_satker), nama: r.nama_satker || r.kode_satker }; });
  return {
    satker: satker,
    konfig: { nama_ditjen: k.nama_ditjen || '', kota_surat: k.kota_surat || '', nama_kementerian: k.nama_kementerian || '' },
    template: { ASN: !!k.template_asn_id, PJLP: !!k.template_nonasn_id }
  };
}

// Referensi arsip internal otomatis (tidak dicetak di dokumen)
function buatRefArsip_(jenis, satkerRow, tahun, bulan, rowsNomor) {
  const jenisDoc = kodeJenisDoc_(jenis);
  const urut = nomorUrutBerikut(rowsNomor, jenisDoc, satkerRow.kode_satker, tahun, 1);
  const kode = bersihTeks_(satkerRow.kode_unit_surat) || String(satkerRow.kode_satker);
  const teks = 'SKP-' + kode + '-' + tahun + ('0' + Number(bulan)).slice(-2) + '-' + ('000' + urut).slice(-4);
  return { teks: teks, urut: urut };
}

// ===== Pratinjau Pegawai & Komponen =====
function pratinjauSurat_(args) {
  const jenis = args.jenis === 'PJLP' ? 'PJLP' : 'ASN';
  const b = Number(args.bulan), t = Number(args.tahun), kodeSatker = String(args.kode_satker || '');
  const satkerRow = bacaTabel_('Daftar_Satuan_Kerja').rows.filter(function (s) { return String(s.kode_satker) === kodeSatker; })[0];
  if (!satkerRow) throw new Error('Satuan kerja tidak ditemukan.');

  const k = bacaKonfig_();
  const pegMap = {};
  const pegSemua = bacaTabel_('Data_Pegawai').rows.filter(function (r) {
    pegMap[String(r.nip_atau_id)] = r;
    if (!boolSheet_(r.aktif) || String(r.kode_satker) !== kodeSatker) return false;
    const st = r.status_pegawai === 'NON_ASN' ? 'PJLP' : r.status_pegawai;
    return jenis === 'ASN' ? (st === 'PNS' || st === 'PPPK') : (st === 'PJLP');
  });

  const h = hitungKelengkapan({
    pegawai: pegSemua,
    gaji: aktifBulan_('Gaji_Normalized', b, t),
    tukin: aktifBulan_('Tukin_Normalized', b, t),
    makan: aktifBulan_('UangMakan_Normalized', b, t),
    pjlp: aktifBulan_('NonASN_Bulanan', b, t),
    mapping: bacaMapping_(),
    toleransi: Number(k.toleransi_selisih) || 0
  });

  const jenisDoc = kodeJenisDoc_(jenis);
  const suratAda = {};
  bacaTabel_('Riwayat_Generate').rows.forEach(function (r) {
    if (r.jenis_dokumen === jenisDoc && Number(r.bulan) === b && Number(r.tahun) === t && r.status === 'GENERATED') {
      suratAda[String(r.id_pegawai)] = r.nomor_surat;
    }
  });

  const eligible = [], tidakEligible = [];
  h.baris.forEach(function (x) {
    if (!x.eligible) {
      tidakEligible.push({ id: x.id, nama: x.nama, alasan: x.error || ('Belum punya ' + x.kurang.join(', ')) });
      return;
    }
    const pg = pegMap[x.id] || {};
    eligible.push({
      id: x.id, nama: x.nama, status: x.status,
      pangkat_gol: pg.pangkat_gol || '-', jabatan: pg.jabatan || '-', nama_bank: pg.nama_bank || '-',
      kurang: x.kurang,
      bruto: x.hasil.bruto, pengurangan: x.hasil.pengurangan, netto: x.hasil.netto,
      rekon: x.hasil.status, selisih: x.hasil.selisih,
      nomor_ada: suratAda[x.id] || '',
      penghasilan: x.hasil.penghasilan.map(function (c) { return { k: c.komponen, n: c.nilai }; }),
      potongan: x.hasil.potongan.map(function (c) { return { k: c.komponen, n: c.nilai }; }),
      catatan: x.hasil.catatan
    });
  });

  return { eligible: eligible, tidak_eligible: tidakEligible };
}

function pastikanSubfolder_(induk, nama) {
  const aman = String(nama || 'Lainnya').replace(/[\/\\:*?"<>|]/g, '_').trim() || 'Lainnya';
  const it = induk.getFoldersByName(aman);
  return it.hasNext() ? it.next() : induk.createFolder(aman);
}

function folderTujuanSurat_(tahun, bulan, jenis, namaSatker) {
  const root = pastikanFolder_('folder_output_id', 'SDMA Assistant - Output');
  const fThn = pastikanSubfolder_(root, String(tahun));
  const fBln = pastikanSubfolder_(fThn, ('0' + Number(bulan)).slice(-2) + '_' + namaBulan(bulan));
  const fJns = pastikanSubfolder_(fBln, jenis === 'ASN' ? 'Surat_Penghasilan_ASN' : 'Surat_Penghasilan_Non_ASN');
  return pastikanSubfolder_(fJns, namaSatker);
}

function sisipkanGambarDocs_(body, placeholder, blob, maksTinggi) {
  const cari = '\\{\\{' + placeholder + '\\}\\}';
  const found = body.findText(cari);
  if (!found) return;
  const el = found.getElement();
  const par = el.getParent();
  if (blob && par.getType() === DocumentApp.ElementType.PARAGRAPH) {
    el.asText().deleteText(found.getStartOffset(), found.getEndOffsetInclusive());
    const img = par.asParagraph().insertInlineImage(0, blob);
    if (img.getHeight() > maksTinggi) {
      const rasio = maksTinggi / img.getHeight();
      img.setHeight(maksTinggi);
      img.setWidth(Math.round(img.getWidth() * rasio));
    }
  } else {
    body.replaceText(cari, '');
  }
}

// ===== Generate Surat Batch =====
function buatSuratBatch_(args, ids) {
  return denganKunci_('buatSuratBatch', function () {
    const jenis = args.jenis === 'PJLP' ? 'PJLP' : 'ASN';
    const jenisDoc = kodeJenisDoc_(jenis);
    const b = Number(args.bulan), t = Number(args.tahun);
    const k = bacaKonfig_();
    const tplId = jenis === 'ASN' ? k.template_asn_id : k.template_nonasn_id;
    if (!tplId) throw new Error('Template ' + jenis + ' belum diatur. Buka Pengaturan > Template & Folder lalu klik Buat Template Contoh.');

    const satkerRow = bacaTabel_('Daftar_Satuan_Kerja').rows.filter(function (s) { return String(s.kode_satker) === String(args.kode_satker); })[0];
    if (!satkerRow) throw new Error('Satuan kerja tidak ditemukan.');

    const tplRow = bacaTabel_('Template_Dokumen').rows.filter(function (r) { return r.jenis_dokumen === jenisDoc && boolSheet_(r.aktif); }).pop();
    const versiTpl = tplRow ? tplRow.versi : 1;

    const daftarId = (ids || []).slice(0, BATAS_CHUNK_SURAT);
    const sisa = (ids || []).slice(BATAS_CHUNK_SURAT);

    const pegMap = {};
    bacaTabel_('Data_Pegawai').rows.forEach(function (r) { pegMap[String(r.nip_atau_id)] = r; });
    const perId = function (arr) { const o = {}; arr.forEach(function (r) { const id = String(r.id_pegawai); (o[id] = o[id] || []).push(r); }); return o; };
    const G = perId(aktifBulan_('Gaji_Normalized', b, t));
    const T = perId(aktifBulan_('Tukin_Normalized', b, t));
    const M = perId(aktifBulan_('UangMakan_Normalized', b, t));
    const P = perId(aktifBulan_('NonASN_Bulanan', b, t));
    const mapping = bacaMapping_();
    const toleransi = Number(k.toleransi_selisih) || 0;

    const folderTujuan = folderTujuanSurat_(t, b, jenis, satkerRow.nama_satker || satkerRow.kode_satker);
    const tplFile = DriveApp.getFileById(tplId);
    const rowsNomor = bacaTabel_('Riwayat_Nomor_Surat').rows;
    const rowsGen = bacaTabel_('Riwayat_Generate').rows;
    const shGen = sheet_('Riwayat_Generate');
    const kolStatusGen = bacaTabel_('Riwayat_Generate').header.indexOf('status') + 1;

    let user = '';
    try { user = Session.getActiveUser().getEmail(); } catch (e) { user = ''; }

    const hasil = [];
    daftarId.forEach(function (id) {
      const pg = pegMap[String(id)];
      if (!pg) { hasil.push({ id: id, nama: id, status: 'GAGAL', nomor: '', pesan: 'Pegawai tidak ditemukan' }); return; }

      try {
        const dataSumber = jenis === 'ASN'
          ? { gaji: G[id] || [], tukin: T[id] || [], makan: M[id] || [] }
          : { nonasn: P[id] || [] };
        if (jenis === 'ASN' && !dataSumber.gaji.length) throw new Error('Data gaji tidak ditemukan');
        if (jenis === 'PJLP' && !dataSumber.nonasn.length) throw new Error('Data PJLP tidak ditemukan');

        const hitung = hitungSurat(jenis === 'ASN' ? 'ASN' : 'NON_ASN', dataSumber, mapping, { toleransi: toleransi });
        if (hitung.status === 'SELISIH' && !args.konfirmasi_selisih) {
          hasil.push({ id: id, nama: pg.nama, status: 'DILEWATI', nomor: '', pesan: 'Rekonsiliasi SELISIH (' + hitung.selisih + '), belum dikonfirmasi' });
          return;
        }

        const lamaGen = rowsGen.filter(function (r) {
          return r.jenis_dokumen === jenisDoc && String(r.id_pegawai) === String(id) && Number(r.bulan) === b && Number(r.tahun) === t && r.status === 'GENERATED';
        });
        if (lamaGen.length && !args.buat_ulang) {
          hasil.push({ id: id, nama: pg.nama, status: 'DILEWATI', nomor: lamaGen[0].nomor_surat, pesan: 'Sudah punya surat bulan ini' });
          return;
        }

        const ref = buatRefArsip_(jenis, satkerRow, t, b, rowsNomor);
        const ph = bangunPlaceholder({
          nomor_surat: ref.teks,
          pegawai: { nip: pg.nip_atau_id, nama: pg.nama, pangkat_gol: pg.pangkat_gol, jabatan: pg.jabatan, nama_bank: pg.nama_bank },
          hasil: hitung,
          konfig: { kota: k.kota_surat, nama_ditjen: k.nama_ditjen, nama_kementerian: k.nama_kementerian, alamat_kop: k.alamat_kop },
          satker: satkerRow,
          pejabat: {},
          bulan: b, tahun: t, tanggal_surat: ''
        });

        const namaDasar = 'SKP_' + jenis + '_' + t + '-' + ('0' + b).slice(-2) + '_' + String(pg.nama).replace(/[^a-zA-Z0-9_-]/g, '_');
        const salinan = tplFile.makeCopy('TEMP_' + namaDasar + '_' + new Date().getTime(), folderTujuan);
        let pdfFile = null;
        try {
          const doc = DocumentApp.openById(salinan.getId());
          const body = doc.getBody();
          const bagian = [body];
          if (doc.getHeader()) bagian.push(doc.getHeader());
          if (doc.getFooter()) bagian.push(doc.getFooter());

          sisipkanGambarDocs_(body, 'TTD_PEJABAT', null, 55);
          sisipkanGambarDocs_(body, 'LOGO_KEMENTERIAN', null, 72);
          Object.keys(ph.map).forEach(function (kunci) {
            const cari = '\\{\\{' + kunci + '\\}\\}';
            const ganti = escapeReplacement(ph.map[kunci]);
            bagian.forEach(function (bg) { bg.replaceText(cari, ganti); });
          });
          doc.saveAndClose();

          const teksCek = DocumentApp.openById(salinan.getId()).getBody().getText();
          const sisaPh = cariSisaPlaceholder(teksCek);
          if (sisaPh.length) throw new Error('Template mengandung placeholder tidak dikenal/kosong: ' + sisaPh.join(', '));

          const pdfBlob = salinan.getAs(MimeType.PDF).setName(namaDasar + '_' + ref.urut + '.pdf');
          pdfFile = folderTujuan.createFile(pdfBlob);
        } finally {
          try { salinan.setTrashed(true); } catch (e) {}
        }

        if (lamaGen.length) {
          lamaGen.forEach(function (r) {
            shGen.getRange(r._baris, kolStatusGen).setValue('REVISED');
            r.status = 'REVISED';
          });
        }

        const waktu = new Date();
        tulisBaris_('Riwayat_Nomor_Surat', [[ref.teks, jenisDoc, satkerRow.kode_satker, t, ref.urut, waktu, user, 'TERPAKAI', pg.nama + ' (' + id + ')']]);
        rowsNomor.push({ nomor_surat: ref.teks, jenis_surat: jenisDoc, kode_satker: satkerRow.kode_satker, tahun: t, nomor_urut: ref.urut, status: 'TERPAKAI' });

        tulisBaris_('Riwayat_Generate', [[waktu, user, jenisDoc, id, pg.nama, b, t, ref.teks, pdfFile.getId(), 'GENERATED', versiTpl]]);
        auditLog_('GENERATE_SURAT', ref.teks, jenisDoc + ' ' + pg.nama + ' (' + id + ') file=' + pdfFile.getId());

        hasil.push({
          id: id, nama: pg.nama, status: 'OK', nomor: ref.teks, file_id: pdfFile.getId(),
          pesan: ph.peringatan.length ? 'Catatan: ' + ph.peringatan.join('; ') : 'Berhasil'
        });
      } catch (e) {
        hasil.push({ id: id, nama: pg.nama, status: 'GAGAL', nomor: '', pesan: e.message });
      }
    });

    return { hasil: hasil, sisa: sisa };
  });
}

function buatZipSurat_(fileIds, labelNama) {
  return denganKunci_('buatZipSurat', function () {
    if (!Array.isArray(fileIds) || !fileIds.length) throw new Error('Tidak ada file PDF untuk di-ZIP.');
    const blobs = fileIds.map(function (id) { return DriveApp.getFileById(id).getBlob(); });
    const nama = 'Surat_Penghasilan_' + String(labelNama || 'Batch').replace(/[^a-zA-Z0-9_-]/g, '_') + '_' + Utilities.formatDate(new Date(), TZ, 'yyyyMMdd_HHmm') + '.zip';
    const zipBlob = Utilities.zip(blobs, nama);
    const folder = pastikanFolder_('folder_output_id', 'SDMA Assistant - Output');
    const f = folder.createFile(zipBlob);
    auditLog_('BUAT_ZIP', f.getId(), blobs.length + ' file -> ' + nama);
    return { file_id: f.getId(), nama: nama };
  });
}

function unduhBerkas_(fileId) {
  const f = DriveApp.getFileById(String(fileId));
  const blob = f.getBlob();
  return {
    nama: f.getName(),
    mime: blob.getContentType(),
    b64: Utilities.base64Encode(blob.getBytes())
  };
}

function voidSurat_(nomorSurat, alasan) {
  return denganKunci_('voidSurat', function () {
    const no = String(nomorSurat || '').trim();
    const al = String(alasan || '').trim();
    if (!no || !al) throw new Error('Nomor arsip dan alasan wajib diisi.');

    const tNo = bacaTabel_('Riwayat_Nomor_Surat');
    const rowNo = tNo.rows.filter(function (r) { return String(r.nomor_surat) === no; })[0];
    if (!rowNo) throw new Error('Data arsip tidak ditemukan.');
    const shNo = sheet_('Riwayat_Nomor_Surat');
    shNo.getRange(rowNo._baris, tNo.header.indexOf('status') + 1).setValue('VOID');
    shNo.getRange(rowNo._baris, tNo.header.indexOf('keterangan') + 1).setValue((rowNo.keterangan ? rowNo.keterangan + ' | ' : '') + 'VOID: ' + al);

    const tGen = bacaTabel_('Riwayat_Generate');
    const shGen = sheet_('Riwayat_Generate');
    const kSt = tGen.header.indexOf('status') + 1;
    tGen.rows.forEach(function (r) {
      if (String(r.nomor_surat) === no) shGen.getRange(r._baris, kSt).setValue('VOID');
    });

    auditLog_('VOID_SURAT', no, al);
    return { pesan: 'Dokumen ' + no + ' ditandai VOID.' };
  });
}

// ===== Buat Template Simpel 1 Halaman (Tanpa Bold, Tanpa Nomor Surat & Tanpa TTD) =====
function buatTemplateContoh_(jenis) {
  return denganKunci_('buatTemplateContoh', function () {
    const isAsn = jenis === 'ASN';
    const nama = 'Template Surat Penghasilan ' + (isAsn ? 'ASN' : 'Non-ASN_PJLP') + ' (' + Utilities.formatDate(new Date(), TZ, 'yyyyMMdd_HHmm') + ')';
    const doc = DocumentApp.create(nama);
    const body = doc.getBody();

    // Kertas A4 (595 x 842 pt), margin seimbang 1 halaman
    body.setPageWidth(595);
    body.setPageHeight(842);
    body.setMarginTop(44);
    body.setMarginBottom(44);
    body.setMarginLeft(48);
    body.setMarginRight(48);

    const gayaDasar = {};
    gayaDasar[DocumentApp.Attribute.FONT_FAMILY] = 'Arial';
    gayaDasar[DocumentApp.Attribute.FONT_SIZE] = 10;
    gayaDasar[DocumentApp.Attribute.BOLD] = false;
    gayaDasar[DocumentApp.Attribute.UNDERLINE] = false;
    body.setAttributes(gayaDasar);

    // --- 1. JUDUL DOKUMEN ---
    const pJudul = body.appendParagraph('SURAT KETERANGAN PENGHASILAN');
    pJudul.setAlignment(DocumentApp.HorizontalAlignment.CENTER);
    pJudul.setBold(false);
    pJudul.setUnderline(true);
    pJudul.setFontSize(13);
    pJudul.setSpacingBefore(0);
    pJudul.setSpacingAfter(14);

    // --- 2. IDENTITAS PEGAWAI ---
    const idRows = isAsn
      ? [['Nama', ': {{NAMA}}'], ['NIP', ': {{NIP}}'], ['Pangkat/Gol./Ruang', ': {{PANGKAT_GOL}}'], ['Gaji Pokok', ': Rp {{GAJI_POKOK}}'], ['Nama Bank', ': {{NAMA_BANK}}']]
      : [['Nama', ': {{NAMA}}'], ['Jabatan', ': {{JABATAN}}'], ['Gaji Pokok', ': Rp {{GAJI_POKOK}}'], ['Nama Bank', ': {{NAMA_BANK}}']];
    const tbId = body.appendTable(idRows);
    tbId.setBorderWidth(0);
    const lebarId = [145, 354];
    for (let r = 0; r < idRows.length; r++) {
      const latar = (r % 2 === 1) ? '#F5F4F0' : '#FFFFFF';
      for (let c = 0; c < 2; c++) {
        const cell = tbId.getCell(r, c);
        cell.setWidth(lebarId[c]);
        cell.setBackgroundColor(latar);
        cell.setPaddingTop(4.5);
        cell.setPaddingBottom(4.5);
        cell.setPaddingLeft(6);
        cell.setPaddingRight(6);
        const par = cell.getChild(0).asParagraph();
        par.setFontSize(10);
        par.setLineSpacing(1.1);
        par.setBold(false);
        par.setUnderline(false);
      }
    }

    // --- 3. RINCIAN PENGHASILAN ---
    const pSub1 = body.appendParagraph('Penghasilan Bulan {{BULAN}} {{TAHUN}}:');
    pSub1.setBold(false);
    pSub1.setUnderline(false);
    pSub1.setFontSize(10.5);
    pSub1.setSpacingBefore(14);
    pSub1.setSpacingAfter(6);

    const rPenghasilan = [];
    const jmlP = isAsn ? 10 : 1;
    for (let i = 1; i <= jmlP; i++) rPenghasilan.push([i + '.', '{{P' + i + '_NAMA}}', 'Rp {{P' + i + '}}']);
    rPenghasilan.push(['', 'Jumlah Penghasilan Bruto', 'Rp {{JUMLAH_BRUTO}}']);

    const tbP = body.appendTable(rPenghasilan);
    tbP.setBorderWidth(0.5);
    tbP.setBorderColor('#E2E0D8');
    const lebarRincian = [28, 341, 130];
    for (let r = 0; r < rPenghasilan.length; r++) {
      const isTotal = (r === rPenghasilan.length - 1);
      const latar = isTotal ? '#EFECE6' : ((r % 2 === 1) ? '#F7F6F2' : '#FFFFFF');
      for (let c = 0; c < 3; c++) {
        const cell = tbP.getCell(r, c);
        cell.setWidth(lebarRincian[c]);
        cell.setBackgroundColor(latar);
        cell.setPaddingTop(4);
        cell.setPaddingBottom(4);
        cell.setPaddingLeft(6);
        cell.setPaddingRight(6);
        const par = cell.getChild(0).asParagraph();
        par.setFontSize(10);
        par.setLineSpacing(1.1);
        par.setBold(false);
        par.setUnderline(false);
        if (c === 2) par.setAlignment(DocumentApp.HorizontalAlignment.RIGHT);
      }
    }

    // --- 4. RINCIAN POTONGAN ---
    const pSub2 = body.appendParagraph('Potongan:');
    pSub2.setBold(false);
    pSub2.setUnderline(false);
    pSub2.setFontSize(10.5);
    pSub2.setSpacingBefore(14);
    pSub2.setSpacingAfter(6);

    const rPot = [];
    for (let i = 1; i <= 4; i++) rPot.push([i + '.', '{{POT' + i + '_NAMA}}', 'Rp {{POT' + i + '}}']);
    rPot.push(['', 'Jumlah Pengurangan', 'Rp {{JUMLAH_PENGURANGAN}}']);
    rPot.push(['', 'Jumlah Penghasilan Netto', 'Rp {{JUMLAH_NETTO}}']);

    const tbPot = body.appendTable(rPot);
    tbPot.setBorderWidth(0.5);
    tbPot.setBorderColor('#E2E0D8');
    for (let r = 0; r < rPot.length; r++) {
      const isTotal = (r >= rPot.length - 2);
      const isNetto = (r === rPot.length - 1);
      const latar = isNetto ? '#EFECE6' : (isTotal ? '#F7F6F2' : ((r % 2 === 1) ? '#F7F6F2' : '#FFFFFF'));
      for (let c = 0; c < 3; c++) {
        const cell = tbPot.getCell(r, c);
        cell.setWidth(lebarRincian[c]);
        cell.setBackgroundColor(latar);
        cell.setPaddingTop(4);
        cell.setPaddingBottom(4);
        cell.setPaddingLeft(6);
        cell.setPaddingRight(6);
        const par = cell.getChild(0).asParagraph();
        par.setFontSize(10);
        par.setLineSpacing(1.1);
        par.setBold(false);
        par.setUnderline(false);
        if (c === 2) par.setAlignment(DocumentApp.HorizontalAlignment.RIGHT);
      }
    }

    doc.saveAndClose();

    const file = DriveApp.getFileById(doc.getId());
    const folderAset = pastikanFolder_('folder_aset_id', 'SDMA Assistant - Aset');
    file.moveTo(folderAset);

    const res = simpanTemplate_(isAsn ? 'ASN' : 'NON_ASN', doc.getId());
    return { pesan: res.pesan, url: doc.getUrl(), id: doc.getId() };
  });
}

// ===== Riwayat =====
function riwayatGenerate_() {
  return bacaTabel_('Riwayat_Generate').rows
    .filter(function (r) { return String(r.jenis_dokumen || '').indexOf('TND_') !== 0; })
    .reverse().slice(0, 100).map(function (r) {
      return {
        waktu: r.waktu, jenis: r.jenis_dokumen === 'SURAT_PENGHASILAN_ASN' ? 'ASN' : 'PJLP',
        id: r.id_pegawai, nama: r.nama, bulan: r.bulan, tahun: r.tahun,
        nomor: r.nomor_surat, file_id: r.file_pdf_id, status: r.status, versi: r.versi_template
      };
    });
}

function riwayatNomor_() {
  return bacaTabel_('Riwayat_Nomor_Surat').rows.reverse().slice(0, 150).map(function (r) {
    return {
      nomor: r.nomor_surat, jenis: r.jenis_surat === 'SURAT_PENGHASILAN_ASN' ? 'ASN' : 'PJLP',
      satker: r.kode_satker, tahun: r.tahun, urut: r.nomor_urut,
      waktu: r.waktu, status: r.status, ket: r.keterangan
    };
  });
}

function riwayatUploadSemua_() {
  return bacaTabel_('Riwayat_Upload').rows.reverse().slice(0, 100).map(function (r) {
    return {
      waktu: r.waktu, jenis: r.jenis_data, label: r.label_batch, file: r.nama_file,
      bulan: r.bulan, tahun: r.tahun, valid: r.baris_valid, error: r.baris_error,
      aksi: r.aksi_duplikat, status: r.status
    };
  });
}