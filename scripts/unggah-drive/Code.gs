/**
 * Penerima unggahan dokumen SPMB SMPN 19 Makassar.
 *
 * Skrip ini dipasang sebagai Aplikasi Web Google Apps Script dengan akun sekolah
 * (ramli515@guru.smp.belajar.id). Situs SPMB (Vercel) mengirim berkas ke sini,
 * lalu skrip menyimpannya di Drive bersama: folder "PPDB SMPN 19 Makassar - Dokumen Siswa",
 * satu subfolder per pendaftar dengan nama "<nomor pendaftaran> - <nama>".
 *
 * Hanya permintaan yang membawa KUNCI yang sama dengan variabel UNGGAH_RAHASIA di Vercel
 * yang diterima. Folder dan berkas TIDAK dibagikan publik; panitia membukanya lewat
 * keanggotaan Drive bersama.
 *
 * Cara pasang: lihat README.md di folder ini.
 */

// Diganti dengan kunci yang diberikan (jangan disimpan di repositori).
const KUNCI = 'ISI_KUNCI_DI_SINI';

// Folder "PPDB SMPN 19 Makassar - Dokumen Siswa" di Drive bersama.
const FOLDER_INDUK = '1LqPglQGMGLMzS-ZRZZ56UQIymSiXT3jM';

const MIME_BOLEH = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
const UKURAN_MAKS = 6 * 1024 * 1024;

function doPost(e) {
  try {
    const d = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (!KUNCI || KUNCI === 'ISI_KUNCI_DI_SINI' || d.kunci !== KUNCI) {
      return jawab({ ok: false, pesan: 'Tidak diizinkan.' });
    }
    if (d.aksi === 'ping') {
      const induk = DriveApp.getFolderById(FOLDER_INDUK);
      return jawab({ ok: true, folder: induk.getName() });
    }

    if (MIME_BOLEH.indexOf(d.mime) < 0) return jawab({ ok: false, pesan: 'Jenis berkas tidak diizinkan.' });
    const isi = Utilities.base64Decode(String(d.isi || ''));
    if (!isi.length || isi.length > UKURAN_MAKS) return jawab({ ok: false, pesan: 'Ukuran berkas tidak sesuai.' });

    const folder = folderPendaftar(String(d.folder || 'Tanpa Nama'));
    const berkas = folder.createFile(Utilities.newBlob(isi, d.mime, String(d.namaFile || 'dokumen')));
    berkas.setDescription('Diunggah lewat SPMB online · ' + (d.jenis || '') + ' · ' + new Date().toISOString());

    return jawab({ ok: true, id: berkas.getId(), ukuran: berkas.getSize(), folderUrl: folder.getUrl() });
  } catch (err) {
    console.error(err);
    return jawab({ ok: false, pesan: 'Gagal menyimpan ke Drive: ' + err.message });
  }
}

/** Ambil atau buat subfolder pendaftar. Dikunci supaya tidak terbuat dua folder bernama sama. */
function folderPendaftar(nama) {
  const bersih = nama.replace(/[\\/:*?"<>|]/g, '').substring(0, 80).trim() || 'Tanpa Nama';
  const kunci = LockService.getScriptLock();
  kunci.waitLock(20000);
  try {
    const induk = DriveApp.getFolderById(FOLDER_INDUK);
    const ada = induk.getFoldersByName(bersih);
    return ada.hasNext() ? ada.next() : induk.createFolder(bersih);
  } finally {
    kunci.releaseLock();
  }
}

function jawab(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/** Jalankan sekali dari editor untuk memberi izin akses Drive. */
function uji() {
  const induk = DriveApp.getFolderById(FOLDER_INDUK);
  console.log('Folder induk ditemukan: ' + induk.getName());
}
