# spmbsmpn19

Sistem Pendaftaran Murid Baru (SPMB) UPT SPF SMP Negeri 19 Makassar.

## Susunan sistem

| Bagian | Layanan | Isi |
|---|---|---|
| Kode | GitHub (`SMPN-19/spmbsmpn19`) | Seluruh kode aplikasi dan skema database |
| Hosting & domain | Vercel | Website publik dan dashboard panitia, otomatis terbit setiap ada push ke `main` |
| Database | Supabase (proyek "SPMB SMPN 19", Singapura) | Data pendaftar, kelas, pengaturan, akun panitia, log aktivitas |
| Dokumen siswa | Google Drive bersama "SMP Negeri 19 Makassar" | Foto, KK, akta, ijazah, foto rumah |

## Menjalankan di komputer

```bash
npm install
cp .env.example .env.local   # isi alamat & kunci publik Supabase
npm run dev                  # buka http://localhost:3000
```

Aplikasi memakai Next.js 16 (App Router, Cache Components) dan Tailwind CSS 4.
Panduan tampilan ada di `DESIGN.md`.

## Database

Skema ada di `supabase/migrations/`. Setiap perubahan struktur database dibuat sebagai file migrasi baru, jangan mengubah file yang sudah diterapkan.

Tabel utama:

- `pendaftar` — data lengkap calon murid, status verifikasi, dan penempatan kelas
- `dokumen` — daftar file yang diunggah (file aslinya di Google Drive)
- `kelas` — daftar rombongan belajar per tahun ajaran
- `pengguna` — akun panitia beserta perannya (`operator`, `verifikator`, `kepsek`)
- `pengaturan` — identitas sekolah, jadwal, kuota jalur, template WA, format nomor pendaftaran
- `nomor_urut` — penghitung nomor pendaftaran, otomatis mulai dari 1 setiap tahun
- `log_aktivitas` — catatan siapa melakukan apa dan kapan

### Hak akses

- Publik tidak bisa membaca tabel apa pun secara langsung. Pendaftaran, cek hasil, dan unduh bukti dilayani lewat server.
- `operator` — akses penuh.
- `verifikator` — melihat data, mengubah status, catatan, dan checklist dokumen saja.
- `kepsek` — melihat data dan log aktivitas saja.

## Keamanan

Repo ini publik. Jangan pernah menyimpan kunci rahasia (kunci `service_role` Supabase, kredensial Google, password) atau data siswa di dalam repo. Semua kunci disimpan di pengaturan Environment Variables di Vercel.
