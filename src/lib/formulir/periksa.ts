// Aturan pemeriksaan isian formulir. Setiap fungsi mengembalikan pesan galat, atau null bila benar.
// Aturan ini menyalin aturan formulir lama, ditambah beberapa pemeriksaan silang.

import { DAFTAR_KOTA } from "./kota";

export type Galat = string | null;

const hanyaAngka = (s: string) => s.replace(/\D+/g, "");

export function digitPas(panjang: number, nama: string) {
  return (s: string): Galat => {
    if (!/^\d+$/.test(s)) return `${nama} hanya boleh berisi angka.`;
    if (s.length !== panjang) return `${nama} harus ${panjang} digit (sekarang ${s.length} digit).`;
    if (/^(\d)\1+$/.test(s)) return `${nama} tidak valid.`;
    return null;
  };
}

/** "17/08/2014" → Date, atau null bila tidak valid. */
export function bacaTanggal(s: string): Date | null {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(s.trim());
  if (!m) return null;
  const [h, b, t] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const d = new Date(t, b - 1, h);
  if (d.getFullYear() !== t || d.getMonth() !== b - 1 || d.getDate() !== h) return null;
  return d;
}

/** "17/08/2014" → "2014-08-17" */
export function tanggalIso(s: string): string | null {
  const d = bacaTanggal(s);
  if (!d) return null;
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** "2014-08-17" → "17/08/2014" */
export function tanggalTampil(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : iso;
}

export function hitungUsia(lahir: Date, pada = new Date()): number {
  let u = pada.getFullYear() - lahir.getFullYear();
  const belum =
    pada.getMonth() < lahir.getMonth() || (pada.getMonth() === lahir.getMonth() && pada.getDate() < lahir.getDate());
  if (belum) u--;
  return u;
}

export function tanggalDenganUsia(min: number, maks: number, siapa: string) {
  return (s: string): Galat => {
    const d = bacaTanggal(s);
    if (!d) return "Tanggal tidak valid. Gunakan format tanggal/bulan/tahun, contoh 17/08/2014.";
    if (d > new Date()) return "Tanggal tidak boleh melewati hari ini.";
    const u = hitungUsia(d);
    if (u < min) return `Usia ${siapa} ${u} tahun — minimal ${min} tahun.`;
    if (u > maks) return `Usia ${siapa} ${u} tahun — maksimal ${maks} tahun.`;
    return null;
  };
}

export function tanggalBiasa(s: string): Galat {
  return bacaTanggal(s) ? null : "Tanggal tidak valid. Gunakan format tanggal/bulan/tahun.";
}

const KOTA_KECIL = new Map(DAFTAR_KOTA.map((k) => [k.toLowerCase(), k]));

/** Mengembalikan penulisan resmi nama kota bila cocok dengan daftar. */
export function kotaResmi(s: string): string | null {
  return KOTA_KECIL.get(s.trim().replace(/\s+/g, " ").toLowerCase()) ?? null;
}

export function kota(s: string): Galat {
  return kotaResmi(s) ? null : "Pilih kabupaten/kota dari daftar yang muncul saat mengetik (contoh: Kota Makassar, Kab. Gowa).";
}

/** Nomor HP → bentuk 08xxxxxxxxxx */
export function rapikanHp(s: string): string {
  let d = hanyaAngka(s);
  if (d.startsWith("62")) d = "0" + d.slice(2);
  return d;
}

export function nomorHp(s: string): Galat {
  const d = rapikanHp(s);
  if (!d.startsWith("0")) return "Nomor HP diawali 0, contoh 081234567890.";
  if (d.length < 9 || d.length > 14) return "Nomor HP harus 9–14 digit.";
  if (/^0(\d)\1+$/.test(d) || /^(\d)\1+$/.test(d)) return "Nomor HP tidak valid.";
  return null;
}

export function email(s: string): Galat {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s.trim()) ? null : "Alamat email tidak valid, contoh nama@gmail.com.";
}

export function bilangan(min: number, maks: number, satuan = "") {
  return (s: string): Galat => {
    const n = Number(s.replace(",", "."));
    if (!Number.isFinite(n)) return "Isi dengan angka.";
    if (n < min || n > maks) return `Isi antara ${min} dan ${maks}${satuan ? " " + satuan : ""}.`;
    return null;
  };
}

export function bulat(min: number, maks: number, satuan = "") {
  return (s: string): Galat => {
    if (!/^\d+$/.test(s.trim())) return "Isi dengan angka bulat.";
    return bilangan(min, maks, satuan)(s);
  };
}

/** Jarak dalam km: "1,5" atau "1.5", maksimal 2 angka di belakang koma. */
export function bacaJarak(s: string): number | null {
  const t = s.trim().replace(/\s*km$/i, "").replace(",", ".");
  if (!/^\d{1,3}(\.\d{1,2})?$/.test(t)) return null;
  return Number(t);
}

export function jarak(s: string): Galat {
  const n = bacaJarak(s);
  if (n === null) return "Isi jarak dalam kilometer, contoh 1,5 (tanpa tulisan km).";
  if (n <= 0) return "Jarak harus lebih dari 0 km. Untuk 500 meter, tulis 0,5.";
  if (n > 100) return "Jarak lebih dari 100 km. Periksa kembali — untuk 500 meter, tulis 0,5.";
  return null;
}

export function rtRw(nama: string) {
  return (s: string): Galat => (/^\d{1,3}$/.test(s) ? null : `${nama} berisi 1–3 angka, contoh 001.`);
}

export function urlMaps(s: string): Galat {
  const t = s.trim();
  if (!/^https?:\/\//i.test(t)) return "Tempel tautan lengkap yang diawali https://";
  if (!/(maps\.app\.goo\.gl|goo\.gl\/maps|google\.[a-z.]+\/maps|maps\.google\.[a-z.]+)/i.test(t))
    return "Tautan harus dari Google Maps (contoh https://maps.app.goo.gl/...).";
  return null;
}

export function teksMin(min: number) {
  return (s: string): Galat => (s.trim().length >= min ? null : `Isi minimal ${min} karakter.`);
}

export function namaOrang(s: string): Galat {
  const t = s.trim();
  if (t.length < 3) return "Nama terlalu pendek.";
  if (/\d/.test(t)) return "Nama tidak boleh berisi angka.";
  return null;
}

export const samaNama = (a: string, b: string) =>
  a.trim().replace(/\s+/g, " ").toLowerCase() === b.trim().replace(/\s+/g, " ").toLowerCase();
