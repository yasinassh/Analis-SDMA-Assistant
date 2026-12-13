/**
 * SDMA Assistant - Fase 2: Engine Dokumen Tata Naskah Dinas (Sheets/Docs/Drive)
 * Mengelola template TND, auto-numbering, generate Google Docs + PDF privat, riwayat & VOID.
 */

// Daftar penandatangan gabungan dari Daftar_Pejabat dan pejabat struktural di Daftar_Satuan_Kerja
function daftarPenandatanganTnd_() {
  const list = [];
  const sudah = {};
  bacaTabel_('Daftar_Pejabat').rows.forEach(function (p) {
    if (!boolSheet_(p.aktif)) return;
    const key = String(p.nama) + '|' + String(p.nip);
    sudah[key] = true;
    list.push({
      id: 'PEJ:' + p.id_pejabat,
      nama: p.nama,
      nip: bersihTeks_(p.nip) || '-',
      jabatan: bersihTeks_(p.jabatan) || p.jenis_penandatangan,
      kode_satker: bersihTeks_(p.kode_satker)
    });
  });
  bacaTabel_('Daftar_Satuan_Kerja').rows.forEach(function (s) {
    if (!boolSheet_(s.aktif)) return;
    const nm = bersihTeks_(s.nama_pejabat);
    if (!nm) return;
    const nip = bersihTeks_(s.nip_pejabat) || '-';
    const key = nm + '|' + nip;
    if (sudah[key]) return;
    list.push({
      id: 'SAT:' + s.kode_satker,
      nama: nm,
      nip: nip,
      jabatan: bersihTeks_(s.jabatan_pejabat) || ('Kepala ' + (s.nama_satker || s.kode_satker)),
      kode_satker: String(s.kode_satker)
    });
  });
  return list;
}

function cariPenandatanganTnd_(id) {
  const semua = daftarPenandatanganTnd_();
  return semua.filter(function (x) { return x.id === String(id); })[0] || null;
}

// Ambil status template TND aktif dari sheet Template_Dokumen
function petaTemplateTnd_() {
  const map = {};
  bacaTabel_('Template_Dokumen').rows.forEach(function (r) {
    if (boolSheet_(r.aktif) && String(r.jenis_dokumen || '').indexOf('TND_') === 0) {
      map[r.jenis_dokumen] = { nama: r.nama_template, file_id: r.file_id, versi: r.versi };
    }
  });
  return map;
}

// ===== Muat Konteks Layar Dokumen TND =====
function muatKonteksTnd_() {
  const k = bacaKonfig_();
  const satker = bacaTabel_('Daftar_Satuan_Kerja').rows.filter(function (r) { return boolSheet_(r.aktif); })
    .map(function (r) {
      return {
        kode: String(r.kode_satker),
        nama: r.nama_satker || r.kode_satker,
        kode_unit: bersihTeks_(r.kode_unit_surat),
        klasifikasi: bersihTeks_(r.kode_klasifikasi) || bersihTeks_(k.kode_klasifikasi_default)
      };
    });
  const pegawai = bacaTabel_('Data_Pegawai').rows.filter(function (r) { return boolSheet_(r.aktif); })
    .map(function (r) {
      return {
        nip: String(r.nip_atau_id),
        nama: r.nama,
        status: r.status_pegawai === 'NON_ASN' ? 'PJLP' : r.status_pegawai,
        pangkat_gol: bersihTeks_(r.pangkat_gol) || '-',
        jabatan: bersihTeks_(r.jabatan) || '-',
        kode_satker: String(r.kode_satker || '')
      };
    });
  const asetAktif = {};
  bacaTabel_('Aset_Visual').rows.forEach(function (r) { if (boolSheet_(r.aktif)) asetAktif[r.jenis_aset] = true; });
  const tplMap = petaTemplateTnd_();

  const jenisList = URUTAN_JENIS_TND.map(function (kode) {
    const sp = SPEC_TND[kode];
    const tpl = tplMap[sp.doc_type] || null;
    return {
      kode: sp.kode,
      doc_type: sp.doc_type,
      nama: sp.nama,
      acuan: sp.acuan,
      kertas: sp.kertas,
      font: sp.font + ' ' + sp.ukuran_font + ' pt',
      cap_dinas: sp.cap_dinas,
      ket_cap: sp.ket_cap,
      kop_default: sp.kop_default,
      template_ada: !!tpl,
      template_nama: tpl ? tpl.nama : '',
      template_versi: tpl ? tpl.versi : 0,
      template_url: tpl ? ('https://docs.google.com/document/d/' + tpl.file_id + '/edit') : ''
    };
  });

  return {
    jenis_list: jenisList,
    satker: satker,
    pejabat: daftarPenandatanganTnd_(),
    pegawai: pegawai,
    konfig: {
      nama_kementerian: k.nama_kementerian || '',
      nama_ditjen: k.nama_ditjen || '',
      kota_surat: k.kota_surat || '',
      alamat_kop: k.alamat_kop || '',
      format_nomor_tnd: k.format_nomor_tnd || '{nomor_urut}/{kode_unit}/{kode_klasifikasi}/{bulan_2_digit}/{tahun}'
    },
    aset: {
      logo: !!asetAktif.LOGO_KEMENTERIAN,
      garuda: !!asetAktif.LAMBANG_GARUDA,
      ttd_ppabp: !!asetAktif.TTD_PPABP,
      ttd_ppk: !!asetAktif.TTD_PPK
    }
  };
}

// ===== Nomor Surat TND =====
function susunNomorTnd_(jenis, satkerRow, tanggalSurat, mulai, rowsNomor) {
  const sp = SPEC_TND[jenis];
  if (!sp) throw new Error('Jenis dokumen TND tidak dikenal');
  const k = bacaKonfig_();
  const format = k.format_nomor_tnd || '{nomor_urut}/{kode_unit}/{kode_klasifikasi}/{bulan_2_digit}/{tahun}';
  const parts = String(tanggalSurat || '').split('-');
  if (parts.length !== 3) throw new Error('Tanggal surat tidak valid');
  const tahun = Number(parts[0]), bulan = Number(parts[1]);
  const kodeUnit = bersihTeks_(satkerRow.kode_unit_surat);
  const klasifikasi = bersihTeks_(satkerRow.kode_klasifikasi) || bersihTeks_(k.kode_klasifikasi_default);

  const adaNomor = rowsNomor.some(function (r) {
    return String(r.jenis_surat) === sp.doc_type && String(r.kode_satker) === String(satkerRow.kode_satker) && Number(r.tahun) === tahun;
  });
  const urut = nomorUrutBerikut(rowsNomor, sp.doc_type, satkerRow.kode_satker, tahun, mulai);
  try {
    const teks = susunNomorSurat(format, {
      nomor_urut: urut,
      kode_unit: kodeUnit,
      kode_unit_ppk: kodeUnit ? kodeUnit + (k.akhiran_kode_unit_ppk || '-PPK') : '',
      kode_klasifikasi: klasifikasi,
      bulan_2_digit: ('0' + bulan).slice(-2),
      tahun: String(tahun)
    });
    return { teks: teks, urut: urut, tahun: tahun, bulan: bulan, ada_nomor: adaNomor, pesan: '' };
  } catch (e) {
    return { teks: '', urut: urut, tahun: tahun, bulan: bulan, ada_nomor: adaNomor, pesan: e.message };
  }
}

function pratinjauNomorTnd_(jenis, kodeSatker, tanggalSurat, mulai) {
  const satkerRow = bacaTabel_('Daftar_Satuan_Kerja').rows.filter(function (s) { return String(s.kode_satker) === String(kodeSatker); })[0];
  if (!satkerRow) throw new Error('Satuan kerja tidak ditemukan.');
  return susunNomorTnd_(jenis, satkerRow, tanggalSurat, mulai, bacaTabel_('Riwayat_Nomor_Surat').rows);
}

// ===== Simpan Template TND (Kustom URL/ID atau Hasil Generator) =====
function simpanTemplateTnd_(jenis, idAtauUrl) {
  return denganKunci_('simpanTemplateTnd', function () {
    const sp = SPEC_TND[jenis];
    if (!sp) throw new Error('Jenis dokumen TND tidak dikenal: ' + jenis);
    const id = ekstrakIdDrive(idAtauUrl);
    if (!id) throw new Error('ID/URL Google Docs tidak valid.');
    const f = DriveApp.getFileById(id);
    if (f.getMimeType() !== MimeType.GOOGLE_DOCS) throw new Error('File tersebut bukan Google Docs.');

    const sh = sheet_('Template_Dokumen');
    const t = bacaTabel_('Template_Dokumen');
    let versi = 0;
    t.rows.forEach(function (r) {
      if (r.jenis_dokumen === sp.doc_type) {
        versi = Math.max(versi, Number(r.versi) || 0);
        if (boolSheet_(r.aktif)) sh.getRange(r._baris, t.header.indexOf('aktif') + 1).setValue(false);
      }
    });
    sh.getRange(sh.getLastRow() + 1, 1, 1, t.header.length).setValues([[sp.doc_type, f.getName(), id, versi + 1, true]]);
    auditLog_('SIMPAN_TEMPLATE_TND', sp.doc_type, 'versi ' + (versi + 1) + ' -> ' + id);
    return { pesan: 'Template "' + f.getName() + '" disimpan sebagai versi ' + (versi + 1) + '.' };
  });
}

// ===== Sisipkan Kop Resmi ke Body Google Docs =====
function bangunKopDocs_(body, jenisKop, lebarKonten) {
  if (!jenisKop || jenisKop === 'TANPA_KOP') return;
  if (jenisKop === 'KOP_GARUDA') {
    const pGaruda = body.appendParagraph('{{LAMBANG_GARUDA}}');
    pGaruda.setAlignment(DocumentApp.HorizontalAlignment.CENTER);
    pGaruda.setSpacingAfter(2);

    const pKem = body.appendParagraph('MENTERI {{NAMA_KEMENTERIAN}}');
    pKem.setAlignment(DocumentApp.HorizontalAlignment.CENTER);
    pKem.setBold(true);
    pKem.setFontSize(14);
    pKem.setSpacingAfter(8);
    return;
  }

  // Default: KOP_UNIT (Logo Kementerian di kiri, Teks Instansi di kanan, Garis pembatas ganda)
  const tbKop = body.appendTable([['{{LOGO_KEMENTERIAN}}', '']]);
  tbKop.setBorderWidth(0);

  const selLogo = tbKop.getCell(0, 0);
  selLogo.setWidth(86);
  selLogo.setPaddingTop(0);
  selLogo.setPaddingBottom(4);
  selLogo.setPaddingLeft(0);
  selLogo.setPaddingRight(6);
  selLogo.getChild(0).asParagraph().setAlignment(DocumentApp.HorizontalAlignment.CENTER);

  const selTeks = tbKop.getCell(0, 1);
  selTeks.setWidth(lebarKonten - 86);
  selTeks.setPaddingTop(0);
  selTeks.setPaddingBottom(4);
  selTeks.setPaddingLeft(4);
  selTeks.setPaddingRight(0);

  const pKem = selTeks.getChild(0).asParagraph();
  pKem.setText('{{NAMA_KEMENTERIAN}} RI');
  pKem.setBold(true);
  pKem.setFontSize(13);
  pKem.setLineSpacing(1.1);
  pKem.setSpacingAfter(1);

  const pDitjen = selTeks.appendParagraph('{{NAMA_DITJEN}}');
  pDitjen.setBold(true);
  pDitjen.setFontSize(11.5);
  pDitjen.setLineSpacing(1.1);
  pDitjen.setSpacingAfter(1);

  const pUnit = selTeks.appendParagraph('{{NAMA_UNIT_SURAT}}');
  pUnit.setBold(false);
  pUnit.setFontSize(10.5);
  pUnit.setLineSpacing(1.1);
  pUnit.setSpacingAfter(3);

  const pAlm = selTeks.appendParagraph('{{ALAMAT_KOP}}');
  pAlm.setBold(false);
  pAlm.setFontSize(8.5);
  pAlm.setLineSpacing(1.1);
  pAlm.setSpacingAfter(0);

  const tbGaris = body.appendTable([['']]);
  tbGaris.setBorderWidth(2.25);
  const selG = tbGaris.getCell(0, 0);
  selG.setWidth(lebarKonten);
  selG.setPaddingTop(0);
  selG.setPaddingBottom(0);
  const pG = selG.getChild(0).asParagraph();
  pG.setFontSize(1);
  pG.setSpacingBefore(0);
  pG.setSpacingAfter(0);
}

// ===== Buat Template Standar Google Docs Sesuai Pedoman Menkominfo 03/2019 =====
function buatTemplateTnd_(jenis, jenisKop) {
  return denganKunci_('buatTemplateTnd', function () {
    const sp = SPEC_TND[jenis];
    if (!sp) throw new Error('Jenis dokumen TND tidak dikenal: ' + jenis);
    const kop = jenisKop || sp.kop_default;
    const dim = dimensiHalamanTnd(sp.kertas, kop);
    const lebarKonten = dim.width - dim.marginLeft - dim.marginRight; // 439 pt pada A4

    const nama = 'Template TND - ' + sp.nama + ' (' + Utilities.formatDate(new Date(), TZ, 'yyyyMMdd_HHmm') + ')';
    const doc = DocumentApp.create(nama);
    const body = doc.getBody();

    body.setPageWidth(dim.width);
    body.setPageHeight(dim.height);
    body.setMarginTop(dim.pakaiKop ? dim.marginTopBodyKop : dim.marginTopTanpaKop);
    body.setMarginBottom(dim.marginBottom);
    body.setMarginLeft(dim.marginLeft);
    body.setMarginRight(dim.marginRight);

    const gaya = {};
    gaya[DocumentApp.Attribute.FONT_FAMILY] = sp.font;
    gaya[DocumentApp.Attribute.FONT_SIZE] = sp.ukuran_font;
    gaya[DocumentApp.Attribute.BOLD] = false;
    gaya[DocumentApp.Attribute.UNDERLINE] = false;
    body.setAttributes(gaya);

    bangunKopDocs_(body, kop, lebarKonten);

    const tambahJudulTengah = function (judul, subNomor) {
      const pJ = body.appendParagraph(judul);
      pJ.setAlignment(DocumentApp.HorizontalAlignment.CENTER);
      pJ.setBold(true);
      pJ.setFontSize(14);
      pJ.setSpacingBefore(14);
      pJ.setSpacingAfter(subNomor ? 2 : 12);
      if (subNomor) {
        const pN = body.appendParagraph(subNomor);
        pN.setAlignment(DocumentApp.HorizontalAlignment.CENTER);
        pN.setBold(false);
        pN.setFontSize(12);
        pN.setSpacingAfter(14);
      }
    };

    const tambahTabelKV = function (rows, w1, w2) {
      const tb = body.appendTable(rows);
      tb.setBorderWidth(0);
      for (let r = 0; r < rows.length; r++) {
        const widths = rows[r].length === 3 ? [w1, 14, w2] : [w1, w2];
        for (let c = 0; c < rows[r].length; c++) {
          const cell = tb.getCell(r, c);
          cell.setWidth(widths[c]);
          cell.setPaddingTop(2);
          cell.setPaddingBottom(2);
          cell.setPaddingLeft(1);
          cell.setPaddingRight(2);
          const p = cell.getChild(0).asParagraph();
          p.setFontSize(12);
          p.setBold(false);
          p.setLineSpacing(1.15);
        }
      }
      return tb;
    };

    const tambahBlokTtd = function (labelJabatan) {
      const baris = [
        ['', '{{KOTA}}, {{TANGGAL_SURAT}}'],
        ['', labelJabatan || '{{JABATAN_PEJABAT}},'],
        ['', '{{TTD_PEJABAT}}'],
        ['', '{{NAMA_PEJABAT}}'],
        ['', 'NIP. {{NIP_PEJABAT}}']
      ];
      const tb = body.appendTable(baris);
      tb.setBorderWidth(0);
      const wKiri = Math.round(lebarKonten * 0.48);
      const wKanan = lebarKonten - wKiri;
      for (let r = 0; r < baris.length; r++) {
        for (let c = 0; c < 2; c++) {
          const isTtd = (r === 2);
          const cell = tb.getCell(r, c);
          cell.setWidth(c === 0 ? wKiri : wKanan);
          cell.setPaddingTop(r === 0 ? 18 : (isTtd ? 18 : 1));
          cell.setPaddingBottom(isTtd ? 18 : 1);
          cell.setPaddingLeft(2);
          cell.setPaddingRight(2);
          const p = cell.getChild(0).asParagraph();
          p.setFontSize(12);
          p.setBold(r === 3);
          p.setLineSpacing(1.15);
        }
      }
    };

    // --- Susunan Khusus Tiap Jenis Dokumen TND ---
    if (jenis === 'SURAT_DINAS') {
      const pTgl = body.appendParagraph('{{KOTA}}, {{TANGGAL_SURAT}}');
      pTgl.setAlignment(DocumentApp.HorizontalAlignment.RIGHT);
      pTgl.setSpacingBefore(10);
      pTgl.setSpacingAfter(6);

      tambahTabelKV([
        ['Nomor', ':', '{{NOMOR_SURAT}}'],
        ['Sifat', ':', '{{SIFAT}}'],
        ['Lampiran', ':', '{{LAMPIRAN}}'],
        ['Hal', ':', '{{HAL}}']
      ], 76, lebarKonten - 90);

      const pYth = body.appendParagraph('\nYth. {{TUJUAN}}\n{{ALAMAT_TUJUAN}}');
      pYth.setBold(false);
      pYth.setSpacingAfter(12);

      const pIsi = body.appendParagraph('{{ISI_SURAT}}');
      pIsi.setAlignment(DocumentApp.HorizontalAlignment.JUSTIFY);
      pIsi.setLineSpacing(1.2);
      pIsi.setSpacingAfter(10);

      tambahBlokTtd('{{JABATAN_PEJABAT}},');
      const pTmb = body.appendParagraph('\n{{TEMBUSAN}}');
      pTmb.setFontSize(10.5);

    } else if (jenis === 'NOTA_DINAS') {
      tambahJudulTengah('NOTA DINAS', '');
      tambahTabelKV([
        ['Yth.', ':', '{{TUJUAN}}'],
        ['Dari', ':', '{{DARI}}'],
        ['Tanggal', ':', '{{TANGGAL_SURAT}}'],
        ['Nomor', ':', '{{NOMOR_SURAT}}'],
        ['Sifat', ':', '{{SIFAT}}'],
        ['Lampiran', ':', '{{LAMPIRAN}}'],
        ['Hal', ':', '{{HAL}}']
      ], 76, lebarKonten - 90);

      const pGarisNd = body.appendParagraph('');
      pGarisNd.setSpacingBefore(4);
      pGarisNd.setSpacingAfter(8);

      const pIsi = body.appendParagraph('{{ISI_SURAT}}');
      pIsi.setAlignment(DocumentApp.HorizontalAlignment.JUSTIFY);
      pIsi.setLineSpacing(1.2);
      pIsi.setSpacingAfter(10);

      tambahBlokTtd('{{JABATAN_PEJABAT}},');
      const pTmb = body.appendParagraph('\n{{TEMBUSAN}}');
      pTmb.setFontSize(10.5);

    } else if (jenis === 'SURAT_TUGAS') {
      tambahJudulTengah('SURAT TUGAS', 'NOMOR {{NOMOR_SURAT}}');
      tambahTabelKV([
        ['Menimbang', ':', '{{MENIMBANG}}'],
        ['Dasar', ':', '{{DASAR}}']
      ], 92, lebarKonten - 106);

      const pMt = body.appendParagraph('Memberi Tugas');
      pMt.setAlignment(DocumentApp.HorizontalAlignment.CENTER);
      pMt.setBold(true);
      pMt.setSpacingBefore(10);
      pMt.setSpacingAfter(8);

      tambahTabelKV([
        ['Kepada', ':', '{{DAFTAR_PEGAWAI}}'],
        ['Untuk', ':', '{{UNTUK}}'],
        ['Waktu', ':', '{{WAKTU_PELAKSANAAN}}'],
        ['Tempat', ':', '{{TEMPAT_PELAKSANAAN}}']
      ], 92, lebarKonten - 106);

      tambahBlokTtd('{{JABATAN_PEJABAT}},');
      const pTmb = body.appendParagraph('\n{{TEMBUSAN}}');
      pTmb.setFontSize(10.5);

    } else if (jenis === 'LAPORAN') {
      tambahJudulTengah('LAPORAN\nTENTANG\n{{TENTANG}}', '');
      const subBab = [
        ['I. PENDAHULUAN', 'A. Umum\n{{LAP_UMUM}}\n\nB. Maksud dan Tujuan\n{{LAP_MAKSUD}}\n\nC. Ruang Lingkup\n{{LAP_RUANG_LINGKUP}}\n\nD. Dasar\n{{LAP_DASAR}}'],
        ['II. KEGIATAN YANG DILAKSANAKAN', '{{LAP_KEGIATAN}}'],
        ['III. HASIL YANG DICAPAI', '{{LAP_HASIL}}'],
        ['IV. SIMPULAN DAN SARAN', '{{LAP_SIMPULAN}}'],
        ['V. PENUTUP', '{{LAP_PENUTUP}}']
      ];
      subBab.forEach(function (b) {
        const pH = body.appendParagraph(b[0]);
        pH.setBold(true);
        pH.setSpacingBefore(10);
        pH.setSpacingAfter(4);
        const pB = body.appendParagraph(b[1]);
        pB.setBold(false);
        pB.setAlignment(DocumentApp.HorizontalAlignment.JUSTIFY);
        pB.setLineSpacing(1.15);
      });
      tambahBlokTtd('Pelapor,\n{{JABATAN_PEJABAT}},');

    } else if (jenis === 'SURAT_PERINTAH_PLT' || jenis === 'SURAT_PERINTAH_PLH') {
      const labelPeran = jenis === 'SURAT_PERINTAH_PLT' ? 'Pelaksana Tugas (Plt.)' : 'Pelaksana Harian (Plh.)';
      tambahJudulTengah(sp.judul_teks, 'NOMOR {{NOMOR_SURAT}}');
      tambahTabelKV([
        ['Menimbang', ':', '{{MENIMBANG}}'],
        ['Dasar', ':', '{{DASAR}}']
      ], 92, lebarKonten - 106);

      const pMp = body.appendParagraph('Memberi Perintah');
      pMp.setAlignment(DocumentApp.HorizontalAlignment.CENTER);
      pMp.setBold(true);
      pMp.setSpacingBefore(10);
      pMp.setSpacingAfter(8);

      const teksKepada = 'Nama : {{NAMA_TARGET}}\nNIP : {{NIP_TARGET}}\nPangkat/Gol. : {{PANGKAT_TARGET}}\nJabatan : {{JABATAN_TARGET}}';
      const teksUntuk = 'Terhitung mulai tanggal {{TANGGAL_MULAI}} sampai dengan {{TANGGAL_SELESAI}}, di samping jabatannya sebagai {{JABATAN_TARGET}}, juga melaksanakan tugas sebagai ' + labelPeran + ' {{JABATAN_PLT}}.\n{{UNTUK}}';
      tambahTabelKV([
        ['Kepada', ':', teksKepada],
        ['Untuk', ':', teksUntuk]
      ], 92, lebarKonten - 106);

      tambahBlokTtd('{{JABATAN_PEJABAT}},');
      const pTmb = body.appendParagraph('\n{{TEMBUSAN}}');
      pTmb.setFontSize(10.5);

    } else if (jenis === 'BERITA_ACARA') {
      tambahJudulTengah('BERITA ACARA\nTENTANG\n{{TENTANG}}', 'NOMOR {{NOMOR_SURAT}}');
      const pPembuka = body.appendParagraph('Pada hari ini, {{HARI_TANGGAL_BA}}, bertempat di {{KOTA}}, kami yang bertanda tangan di bawah ini:');
      pPembuka.setAlignment(DocumentApp.HorizontalAlignment.JUSTIFY);
      pPembuka.setSpacingAfter(8);

      tambahTabelKV([
        ['1. Nama', ':', '{{NAMA_PEJABAT}}'],
        ['    NIP', ':', '{{NIP_PEJABAT}}'],
        ['    Jabatan', ':', '{{JABATAN_PEJABAT}} (Selanjutnya disebut PIHAK PERTAMA)'],
        ['2. Nama', ':', '{{PIHAK_KEDUA_NAMA}}'],
        ['    NIP / ID', ':', '{{PIHAK_KEDUA_NIP}}'],
        ['    Jabatan', ':', '{{PIHAK_KEDUA_JABATAN}} (Selanjutnya disebut PIHAK KEDUA)']
      ], 96, lebarKonten - 110);

      const pIsi = body.appendParagraph('\n{{ISI_SURAT}}\n\nDemikian Berita Acara ini dibuat dengan sesungguhnya untuk dapat dipergunakan sebagaimana mestinya.');
      pIsi.setAlignment(DocumentApp.HorizontalAlignment.JUSTIFY);
      pIsi.setLineSpacing(1.2);
      pIsi.setSpacingAfter(14);

      const wCol = Math.floor(lebarKonten / 2);
      const tbBa = body.appendTable([
        ['PIHAK KEDUA,', 'PIHAK PERTAMA,'],
        ['', '{{TTD_PEJABAT}}'],
        ['{{PIHAK_KEDUA_NAMA}}', '{{NAMA_PEJABAT}}'],
        ['NIP/ID. {{PIHAK_KEDUA_NIP}}', 'NIP. {{NIP_PEJABAT}}']
      ]);
      tbBa.setBorderWidth(0);
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 2; c++) {
          const cell = tbBa.getCell(r, c);
          cell.setWidth(wCol);
          cell.setPaddingTop(r === 1 ? 18 : 2);
          cell.setPaddingBottom(r === 1 ? 18 : 2);
          const p = cell.getChild(0).asParagraph();
          p.setAlignment(DocumentApp.HorizontalAlignment.CENTER);
          p.setBold(r === 2);
        }
      }

    } else if (jenis === 'SURAT_PENGANTAR') {
      const pTgl = body.appendParagraph('{{KOTA}}, {{TANGGAL_SURAT}}');
      pTgl.setAlignment(DocumentApp.HorizontalAlignment.RIGHT);
      pTgl.setSpacingBefore(10);

      const pYth = body.appendParagraph('Yth. {{TUJUAN}}\n{{ALAMAT_TUJUAN}}\n\nSURAT PENGANTAR\nNOMOR {{NOMOR_SURAT}}');
      pYth.setSpacingAfter(10);

      const tbSp = body.appendTable([
        ['No.', 'Naskah Dinas / Barang yang Dikirimkan', 'Banyaknya', 'Keterangan'],
        ['1.', '{{DAFTAR_BARANG}}', '{{BANYAKNYA}}', '{{KETERANGAN_PENGANTAR}}']
      ]);
      tbSp.setBorderWidth(0.75);
      const wSp = [34, 185, 90, lebarKonten - 309];
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 4; c++) {
          const cell = tbSp.getCell(r, c);
          cell.setWidth(wSp[c]);
          cell.setPaddingTop(5);
          cell.setPaddingBottom(5);
          cell.setPaddingLeft(5);
          cell.setPaddingRight(5);
          const p = cell.getChild(0).asParagraph();
          p.setFontSize(11);
          p.setBold(r === 0);
          if (r === 0) p.setAlignment(DocumentApp.HorizontalAlignment.CENTER);
        }
      }

      tambahBlokTtd('Pengirim,\n{{JABATAN_PEJABAT}},');
      const pTerima = body.appendParagraph('\nDiterima tanggal : ........................................\nPenerima            : ........................................\nNama / NIP         : ........................................');
      pTerima.setFontSize(11);

    } else if (jenis === 'SURAT_KETERANGAN') {
      tambahJudulTengah('SURAT KETERANGAN', 'NOMOR {{NOMOR_SURAT}}');
      const pBuka = body.appendParagraph('Yang bertanda tangan di bawah ini:');
      pBuka.setSpacingAfter(6);

      tambahTabelKV([
        ['Nama', ':', '{{NAMA_PEJABAT}}'],
        ['NIP', ':', '{{NIP_PEJABAT}}'],
        ['Jabatan', ':', '{{JABATAN_PEJABAT}}']
      ], 115, lebarKonten - 129);

      const pMenerangkan = body.appendParagraph('\nDengan ini menerangkan bahwa:');
      pMenerangkan.setSpacingAfter(6);

      tambahTabelKV([
        ['Nama', ':', '{{NAMA_TARGET}}'],
        ['NIP / ID', ':', '{{NIP_TARGET}}'],
        ['Pangkat/Gol.', ':', '{{PANGKAT_TARGET}}'],
        ['Jabatan', ':', '{{JABATAN_TARGET}}']
      ], 115, lebarKonten - 129);

      const pIsi = body.appendParagraph('\n{{ISI_SURAT}}\n\nDemikian Surat Keterangan ini dibuat untuk dapat dipergunakan sebagaimana mestinya.');
      pIsi.setAlignment(DocumentApp.HorizontalAlignment.JUSTIFY);
      pIsi.setLineSpacing(1.2);
      pIsi.setSpacingAfter(10);

      tambahBlokTtd('{{JABATAN_PEJABAT}},');
    }

    doc.saveAndClose();

    const file = DriveApp.getFileById(doc.getId());
    const folderAset = pastikanFolder_('folder_aset_id', 'SDMA Assistant - Aset');
    file.moveTo(folderAset);

    const res = simpanTemplateTnd_(jenis, doc.getId());
    return { pesan: res.pesan, url: doc.getUrl(), id: doc.getId() };
  });
}

// ===== Buat Semua Template TND Sekaligus (1 Klik) =====
function buatSemuaTemplateTnd_() {
  return denganKunci_('buatSemuaTemplateTnd', function () {
    const tplMap = petaTemplateTnd_();
    let dibuat = 0, dilewati = 0;
    URUTAN_JENIS_TND.forEach(function (kode) {
      const sp = SPEC_TND[kode];
      if (tplMap[sp.doc_type]) { dilewati++; return; }
      buatTemplateTnd_(kode, sp.kop_default);
      dibuat++;
    });
    return { pesan: 'Selesai: ' + dibuat + ' template TND baru dibuat' + (dilewati ? ', ' + dilewati + ' sudah tersedia.' : '.') };
  });
}

// ===== Generate Dokumen TND (Google Docs + PDF Privat + Auto Numbering) =====
function buatDokumenTnd_(payload) {
  return denganKunci_('buatDokumenTnd', function () {
    const jenis = String(payload.jenis || '');
    const sp = SPEC_TND[jenis];
    if (!sp) throw new Error('Jenis dokumen TND tidak dikenal.');

    const satkerRow = bacaTabel_('Daftar_Satuan_Kerja').rows.filter(function (s) { return String(s.kode_satker) === String(payload.kode_satker); })[0];
    if (!satkerRow) throw new Error('Satuan kerja tidak ditemukan.');

    const pej = cariPenandatanganTnd_(payload.id_pejabat);
    if (!pej) throw new Error('Pejabat penandatangan wajib dipilih.');

    // Kumpulkan data pegawai target (untuk Surat Tugas / Plt / Plh / Keterangan)
    const pegMap = {};
    bacaTabel_('Data_Pegawai').rows.forEach(function (r) {
      pegMap[String(r.nip_atau_id)] = {
        nip: String(r.nip_atau_id),
        nama: r.nama,
        pangkat_gol: bersihTeks_(r.pangkat_gol) || '-',
        jabatan: bersihTeks_(r.jabatan) || '-'
      };
    });
    const pegList = (payload.pegawai_ids || []).map(function (id) { return pegMap[String(id)]; }).filter(Boolean);
    const pegTarget = payload.pegawai_target_id ? (pegMap[String(payload.pegawai_target_id)] || {}) : {};

    const inputValid = Object.assign({}, payload, {
      pejabat: pej,
      pegawai_list: pegList,
      pegawai_target: pegTarget
    });
    validasiInputTnd(jenis, inputValid);

    // Pastikan template tersedia (jika belum ada, buat otomatis template standarnya)
    let tpl = petaTemplateTnd_()[sp.doc_type];
    if (!tpl) {
      buatTemplateTnd_(jenis, payload.jenis_kop || sp.kop_default);
      tpl = petaTemplateTnd_()[sp.doc_type];
    }

    const rowsNomor = bacaTabel_('Riwayat_Nomor_Surat').rows;
    const noInfo = susunNomorTnd_(jenis, satkerRow, payload.tanggal_surat, payload.nomor_mulai, rowsNomor);
    if (!noInfo.teks) throw new Error('Nomor surat gagal disusun: ' + noInfo.pesan);

    const k = bacaKonfig_();
    const mapPh = susunPlaceholderTnd(jenis, Object.assign({}, inputValid, {
      nomor_surat: noInfo.teks,
      konfig: k,
      satker: satkerRow
    }));

    // Siapkan aset gambar (TTD, Logo Kementerian, Lambang Garuda)
    let blobTtd = null;
    if (payload.pakai_ttd) {
      blobTtd = ambilBlobAset_('TTD_PPABP') || ambilBlobAset_('TTD_PPK');
      if (!blobTtd) throw new Error('Opsi TTD gambar dicentang, tetapi belum ada gambar TTD di Pengaturan > Aset Visual.');
    }
    const blobLogo = ambilBlobAset_('LOGO_KEMENTERIAN');
    const blobGaruda = ambilBlobAset_('LAMBANG_GARUDA');

    // Folder tujuan: /Output/[Tahun]/[Bulan]/Dokumen_TND/[Jenis_Dokumen]/[Satuan_Kerja]/
    const root = pastikanFolder_('folder_output_id', 'SDMA Assistant - Output');
    const fThn = pastikanSubfolder_(root, String(noInfo.tahun));
    const fBln = pastikanSubfolder_(fThn, ('0' + noInfo.bulan).slice(-2) + '_' + namaBulan(noInfo.bulan));
    const fTnd = pastikanSubfolder_(fBln, 'Dokumen_TND');
    const fJns = pastikanSubfolder_(fTnd, sp.nama);
    const folderTujuan = pastikanSubfolder_(fJns, satkerRow.nama_satker || satkerRow.kode_satker);

    const ringkasSubjek = String(payload.hal || payload.tentang || payload.untuk || payload.subjek_nama || sp.nama)
      .replace(/[^a-zA-Z0-9_-]/g, '_').replace(/_+/g, '_').slice(0, 42);
    const namaFile = sp.kode + '_' + noInfo.tahun + '-' + ('0' + noInfo.bulan).slice(-2) + '_' + noInfo.urut + '_' + ringkasSubjek;

    const salinan = DriveApp.getFileById(tpl.file_id).makeCopy('TEMP_' + namaFile + '_' + new Date().getTime(), folderTujuan);
    let pdfFile = null;
    try {
      const doc = DocumentApp.openById(salinan.getId());
      const body = doc.getBody();
      const bagian = [body];
      if (doc.getHeader()) bagian.push(doc.getHeader());
      if (doc.getFooter()) bagian.push(doc.getFooter());

      bagian.forEach(function (bg) {
        sisipkanGambarDocs_(bg, 'TTD_PEJABAT', blobTtd, 55);
        sisipkanGambarDocs_(bg, 'LOGO_KEMENTERIAN', blobLogo, 72);
        sisipkanGambarDocs_(bg, 'LAMBANG_GARUDA', blobGaruda, 68);
      });

      Object.keys(mapPh).forEach(function (kunci) {
        const cari = '\\{\\{' + kunci + '\\}\\}';
        const ganti = escapeReplacement(mapPh[kunci]);
        bagian.forEach(function (bg) { bg.replaceText(cari, ganti); });
      });
      doc.saveAndClose();

      const teksCek = DocumentApp.openById(salinan.getId()).getBody().getText();
      const sisaPh = cariSisaPlaceholder(teksCek);
      if (sisaPh.length) throw new Error('Template mengandung placeholder yang belum terisi: ' + sisaPh.join(', '));

      const pdfBlob = salinan.getAs(MimeType.PDF).setName(namaFile + '.pdf');
      pdfFile = folderTujuan.createFile(pdfBlob);
    } finally {
      try { salinan.setTrashed(true); } catch (e) {}
    }

    let user = '';
    try { user = Session.getActiveUser().getEmail(); } catch (e) { user = ''; }
    const waktu = new Date();
    const subjekLog = String(payload.hal || payload.tentang || payload.untuk || payload.subjek_nama || sp.nama).slice(0, 120);
    const idTargetLog = pegList.length ? pegList.map(function (p) { return p.nip; }).join(',') : (pegTarget.nip || '-');

    tulisBaris_('Riwayat_Nomor_Surat', [[noInfo.teks, sp.doc_type, satkerRow.kode_satker, noInfo.tahun, noInfo.urut, waktu, user, 'TERPAKAI', sp.nama + ': ' + subjekLog]]);
    tulisBaris_('Riwayat_Generate', [[waktu, user, sp.doc_type, idTargetLog, subjekLog, noInfo.bulan, noInfo.tahun, noInfo.teks, pdfFile.getId(), 'GENERATED', tpl.versi]]);
    auditLog_('GENERATE_TND', noInfo.teks, sp.doc_type + ' | ' + subjekLog + ' | file=' + pdfFile.getId());

    return {
      pesan: sp.nama + ' berhasil dibuat.',
      nomor_surat: noInfo.teks,
      file_id: pdfFile.getId(),
      nama_file: pdfFile.getName()
    };
  });
}

// ===== Riwayat Dokumen TND =====
function riwayatTnd_() {
  return bacaTabel_('Riwayat_Generate').rows
    .filter(function (r) { return String(r.jenis_dokumen || '').indexOf('TND_') === 0; })
    .reverse().slice(0, 120).map(function (r) {
      const kode = String(r.jenis_dokumen).replace(/^TND_/, '');
      const sp = SPEC_TND[kode];
      return {
        waktu: r.waktu,
        jenis: sp ? sp.nama : kode,
        subjek: r.nama,
        target: r.id_pegawai,
        bulan: r.bulan,
        tahun: r.tahun,
        nomor: r.nomor_surat,
        file_id: r.file_pdf_id,
        status: r.status,
        versi: r.versi_template
      };
    });
}