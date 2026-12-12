# Migrasi data spreadsheet lama

Skrip `bersihkan.py` mengubah ekspor spreadsheet "PPDB SMPN 19 Makassar - Database" (format .xlsx)
menjadi data bersih untuk tabel `pendaftar`, `kelas`, dan `log_aktivitas`. Dijalankan sekali
pada 12 Desember 2026 (333 pendaftar, 6 kelas, 99 log).

Perbaikan yang dilakukan:

- NISN yang kehilangan angka nol di depan dikembalikan menjadi 10 digit.
- Waktu daftar yang hari dan bulannya tertukar oleh Google Sheets ditukar kembali.
- Nomor HP yang kehilangan angka 0 di depan dikembalikan.
- Isian jarak bebas ("300 meter", "500 Km", "2 kilo") diubah ke kilometer.
- Nilai yang tidak masuk akal dikosongkan dan dicatat di `laporan.csv` untuk dicek panitia.

Data siswa dan laporan **tidak** disimpan di repo ini.
