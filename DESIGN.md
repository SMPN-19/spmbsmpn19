# DESIGN.md — SPMB SMPN 19 Makassar

Panduan tampilan untuk seluruh halaman SPMB (publik dan dashboard panitia).
Arah visual mengikuti layanan resmi Kemendikdasmen — **portal.simpkb.id** dan
**raporpendidikan.kemendikdasmen.go.id** — supaya terasa resmi, bersih, dan
mudah dipercaya orang tua: latar putih lapang, satu warna biru yang tegas,
tipografi Inter, sudut tidak terlalu bulat, garis tipis alih-alih bayangan tebal.

## Prinsip

1. **Resmi dulu, baru menarik.** Ini layanan pemerintah untuk orang tua dari
   berbagai latar belakang. Jelas lebih penting daripada gaya.
2. **Satu aksi utama per layar.** Tombol hijau hanya untuk "Daftar", tombol biru
   untuk aksi utama lain; sisanya tombol garis.
3. **Data nyata, bukan hiasan.** Bagian visual utama halaman depan adalah panel
   kuota & jumlah pendaftar yang hidup dari database, bukan ilustrasi stok.
4. **Ponsel adalah layar utama.** Sebagian besar orang tua membuka dari HP Android.
   Semua halaman dirancang mulai dari lebar 360 px.
5. **Galat harus terlihat.** Isian salah ditandai merah tegas, lengkap dengan pesan.

## Warna

| Token | Nilai | Peran |
|---|---|---|
| `primary` | `#0B5FEF` | Tombol & tautan utama, tab aktif, fokus |
| `primary-hover` | `#0A4FCC` | Hover tombol biru |
| `primary-soft` | `#EAF1FE` | Latar ikon layanan, sorotan lembut |
| `success` | `#16A34A` | Tombol "Daftar Sekarang", status Diterima |
| `success-hover` | `#15803D` | Hover tombol hijau |
| `success-soft` | `#EAF7EF` | Latar badge Diterima |
| `accent` | `#F2B705` | Emas sekolah — lambang & aksen kecil saja |
| `warning-soft` | `#FDF0C4` | Banner pengumuman, badge Menunggu |
| `warning-ink` | `#7A5800` | Teks di atas `warning-soft` |
| `danger` | `#D92D20` | Galat, status Ditolak |
| `danger-soft` | `#FEF0EF` | Latar isian bergalat |
| `ink` | `#2F3031` | Teks utama & judul |
| `ink-2` | `#65696C` | Teks pendukung, paragraf pembuka |
| `ink-3` | `#8A8F93` | Keterangan kecil, placeholder |
| `line` | `#E5E7EB` | Garis kartu, pemisah, border isian |
| `canvas` | `#F6F7F9` | Latar bagian selang-seling & footer |
| `surface` | `#FFFFFF` | Latar halaman & kartu |

Hanya mode terang. Layanan rujukan juga hanya terang, dan formulir panjang paling
mudah dibaca di latar putih.

## Tipografi

Font: **Inter** (variable), dimuat lewat `next/font`.

| Gaya | Ukuran / tinggi baris | Tebal |
|---|---|---|
| Display (hero) | 40/48 desktop · 30/38 ponsel | 600 |
| H2 bagian | 30/36 · 24/32 | 600 |
| H3 kartu | 20/28 · 18/26 | 600 |
| Lead | 18/28 | 400, `ink-2` |
| Body | 16/24 | 400 |
| Small | 14/20 | 400–500 |
| Caption | 12/16 | 500 |

Judul memakai `letter-spacing: -0.01em`. Angka statistik memakai `tabular-nums`.

## Ruang & tata letak

- Satuan dasar 4 px. Jarak antar-bagian 80 px desktop, 56 px ponsel.
- Kontainer maks **1152 px**, gutter 24 px (16 px di ponsel).
- Grid kartu: 4 kolom ≥1024 px, 2 kolom ≥640 px, 1 kolom di ponsel.

## Bentuk

- Radius: **6 px** tombol & isian, **8 px** kartu, **999 px** badge.
- Kartu: latar putih, garis 1 px `line`, tanpa bayangan. Saat hover: garis
  `primary` 40% dan bayangan halus `0 4px 16px rgba(16,24,40,.06)`.
- Fokus: cincin 3 px `primary` 25%.

## Komponen

**Tombol** — tinggi 44 px (40 px versi kecil), padding 12×20, tebal 600.
`primary` (biru penuh), `success` (hijau penuh, hanya untuk Daftar),
`outline` (putih, garis `line`, teks `ink`), `ghost` (tanpa garis).

**Banner pengumuman** — pita penuh di atas header, latar `warning-soft`, ikon info,
teks `warning-ink` 14 px. Merah (`danger-soft`) saat pendaftaran ditutup.

**Header** — putih, garis bawah `line`, tinggi 64 px. Kiri: lambang sekolah +
"SPMB SMPN 19 Makassar". Tengah/kanan: navigasi teks 15 px. Kanan: tombol
outline "Masuk Panitia". Ponsel: menu lipat.

**Kartu layanan** — ikon dalam kotak 44 px `primary-soft`, judul H3, deskripsi
`ink-2`, tombol outline kecil di bawah. Meniru kartu aplikasi di SIMPKB.

**Badge status** — Menunggu Verifikasi (`warning-soft`/`warning-ink`),
Diterima (`success-soft`/`success`), Ditolak (`danger-soft`/`danger`).

**Panel kuota** — kartu dengan daftar jalur; tiap baris: nama jalur, angka
`diterima / kuota`, bilah progres 6 px (`primary` di atas `primary-soft`),
dan jumlah pendaftar di bawahnya.

**Alur (stepper)** — lingkaran bernomor 32 px dengan garis penghubung;
horizontal di desktop, vertikal di ponsel.

**Akordeon FAQ** — baris berbingkai `line` radius 8 px, pertanyaan 16 px tebal 600,
chevron di kanan. Dikelompokkan dengan tab bergaris bawah biru.

**Isian formulir** — tinggi 44 px, garis `line`, fokus biru. Galat: garis
`danger`, latar `danger-soft`, pesan 13 px merah dengan ikon ⚠ di bawahnya.
Label 14 px tebal 500, tanda wajib `*` merah.

## Latar dekoratif

Pola titik halus (seperti peta titik di Rapor Pendidikan) di belakang panel hero,
dibuat dengan `radial-gradient`, warna `primary` 12%. Tidak ada foto stok.

## Ikon

Lucide (garis 1.75 px), ukuran 20–24 px.
