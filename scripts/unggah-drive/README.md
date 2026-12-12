# Penerima unggahan dokumen ke Google Drive

Situs SPMB tidak menyimpan berkas di server sendiri. Berkas dikirim ke Aplikasi Web
Google Apps Script milik akun sekolah, lalu disimpan di Drive bersama
**SMP Negeri 19 Makassar → PPDB SMPN 19 Makassar - Dokumen Siswa**.

Alur: browser → `/api/unggah` (Vercel) → Apps Script (Code.gs) → Drive → catatan di Supabase (`catat_dokumen`).

## Pemasangan (sekali saja)

1. Masuk ke <https://script.google.com> dengan akun **ramli515@guru.smp.belajar.id**.
2. **Proyek baru** → beri nama `SPMB SMPN 19 - Unggah Dokumen`.
3. Hapus isi `Code.gs`, tempel isi berkas Code.gs yang sudah berisi kunci (dikirim terpisah, bukan yang ada di repositori).
4. Simpan, pilih fungsi `uji`, tekan **Jalankan**, lalu berikan izin akses Drive.
5. **Terapkan → Penerapan baru → Aplikasi web**
   - Jalankan sebagai: **Saya**
   - Yang memiliki akses: **Siapa saja**
6. Salin **URL aplikasi web** (berakhiran `/exec`) dan berikan ke pengembang untuk diisi di
   variabel Vercel `UNGGAH_GAS_URL`.

## Variabel lingkungan di Vercel

| Nama | Isi |
| --- | --- |
| `UNGGAH_GAS_URL` | URL aplikasi web Apps Script |
| `UNGGAH_RAHASIA` | Kunci yang sama dengan `KUNCI` di Code.gs |

Sidik SHA-256 kunci yang sama disimpan di tabel `private.kunci_server` (nama `unggah`).
Bila kunci diganti, ketiganya harus diperbarui bersamaan.

## Bila mengubah Code.gs

Setelah mengubah kode: **Terapkan → Kelola penerapan → Edit → Versi baru**. URL tetap sama.
