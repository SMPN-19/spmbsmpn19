// Susunan formulir pendaftaran: langkah → bagian → kolom.
// Nama kolom sama dengan nama kolom di tabel public.pendaftar agar mudah dipetakan.

import * as O from "./opsi";
import * as P from "./periksa";
import type { Galat } from "./periksa";

export type Nilai = Record<string, string | string[]>;

export type JenisKolom =
  | "teks"
  | "angka" // hanya digit (NISN, NIK, RT, ...)
  | "bilangan" // angka dengan keyboard angka (tinggi, berat, ...)
  | "tanggal" // dd/mm/yyyy
  | "pilihan" // select
  | "radio"
  | "centang" // grup kotak centang (array)
  | "area"
  | "kota" // teks dengan saran daftar kab/kota
  | "hp"
  | "email"
  | "url";

export type Kolom = {
  nama: string;
  label: string;
  jenis: JenisKolom;
  wajib?: boolean | ((v: Nilai) => boolean);
  tampil?: (v: Nilai) => boolean;
  opsi?: O.Opsi[];
  placeholder?: string;
  petunjuk?: string;
  maks?: number;
  lebar?: 1 | 2 | 3 | 4 | 6; // dari 6 kolom grid
  cek?: (s: string, v: Nilai) => Galat;
  /** Tampilkan kotak "Sama dengan alamat siswa" yang menyalin alamat domisili */
  salinAlamat?: boolean;
  /** Huruf kapital otomatis saat ditampilkan */
  kapital?: boolean;
};

export type Bagian = {
  judul?: string;
  deskripsi?: string;
  tampil?: (v: Nilai) => boolean;
  kolom: Kolom[];
};

export type Langkah = {
  id: string;
  judul: string;
  ringkas: string;
  deskripsi: string;
  bagian: Bagian[];
};

export const teks = (v: Nilai, k: string): string => {
  const x = v[k];
  return typeof x === "string" ? x : "";
};
export const daftar = (v: Nilai, k: string): string[] => {
  const x = v[k];
  return Array.isArray(x) ? x : [];
};
const ada = (v: Nilai, k: string) => teks(v, k).trim() !== "";
const grupTerisi = (v: Nilai, awalan: string, kolom: string[]) => kolom.some((k) => ada(v, `${awalan}_${k}`));

const ayahHidup = (v: Nilai) => teks(v, "ayah_kondisi") === "Masih Hidup";
const ibuHidup = (v: Nilai) => teks(v, "ibu_kondisi") === "Masih Hidup";
const jalurPrestasi = (v: Nilai) => teks(v, "jalur_pendaftaran").startsWith("Prestasi");

const tahunIni = new Date().getFullYear();

function nikOrangTua(siapa: string) {
  return (s: string, v: Nilai): Galat => {
    const g = P.digitPas(16, `NIK ${siapa}`)(s);
    if (g) return g;
    if (s === teks(v, "nik")) return `NIK ${siapa} tidak boleh sama dengan NIK calon murid.`;
    return null;
  };
}

const PRESTASI_KOLOM = ["nama", "tingkat", "tahun", "penyelenggara"];
const BEASISWA_KOLOM = ["nama", "pemberi", "tahun", "nominal"];
const KD_KOLOM = ["nama", "hubungan", "no_hp", "pekerjaan", "alamat"];

function bagianPrestasi(i: number): Bagian {
  const a = `prestasi${i}`;
  const wajib = (v: Nilai) => grupTerisi(v, a, PRESTASI_KOLOM) || (i === 1 && jalurPrestasi(v));
  return {
    judul: `Prestasi ${i}`,
    deskripsi: i === 1 ? "Wajib diisi untuk jalur Prestasi. Untuk jalur lain, boleh dikosongkan." : undefined,
    tampil: i === 1 ? undefined : (v) => grupTerisi(v, `prestasi${i - 1}`, PRESTASI_KOLOM),
    kolom: [
      { nama: `${a}_nama`, label: "Nama / jenis prestasi", jenis: "teks", wajib, lebar: 6, placeholder: "Contoh: Juara 1 Olimpiade Matematika tingkat kecamatan" },
      { nama: `${a}_tingkat`, label: "Tingkat", jenis: "pilihan", opsi: O.TINGKAT_PRESTASI, wajib, lebar: 2 },
      { nama: `${a}_tahun`, label: "Tahun", jenis: "angka", maks: 4, wajib, lebar: 2, placeholder: String(tahunIni - 1), cek: P.bulat(tahunIni - 8, tahunIni) },
      { nama: `${a}_penyelenggara`, label: "Penyelenggara", jenis: "teks", lebar: 2, placeholder: "Instansi penyelenggara" },
    ],
  };
}

function bagianBeasiswa(i: number): Bagian {
  const a = `beasiswa${i}`;
  const wajib = (v: Nilai) => grupTerisi(v, a, BEASISWA_KOLOM);
  return {
    judul: `Beasiswa ${i}`,
    deskripsi: i === 1 ? "Boleh dikosongkan bila belum pernah menerima beasiswa." : undefined,
    tampil: i === 1 ? undefined : (v) => grupTerisi(v, "beasiswa1", BEASISWA_KOLOM),
    kolom: [
      { nama: `${a}_nama`, label: "Nama beasiswa", jenis: "teks", wajib, lebar: 3, placeholder: "Contoh: PIP, Beasiswa Prestasi" },
      { nama: `${a}_pemberi`, label: "Pemberi beasiswa", jenis: "teks", lebar: 3, placeholder: "Institusi pemberi" },
      { nama: `${a}_tahun`, label: "Tahun penerimaan", jenis: "angka", maks: 4, wajib, lebar: 3, cek: P.bulat(tahunIni - 8, tahunIni) },
      { nama: `${a}_nominal`, label: "Nominal / nilai", jenis: "teks", lebar: 3, placeholder: "Contoh: Rp 1.000.000 per tahun" },
    ],
  };
}

function bagianKontak(i: 1 | 2): Bagian {
  const a = `kd${i}`;
  const wajib = i === 1 ? true : (v: Nilai) => grupTerisi(v, a, KD_KOLOM);
  return {
    judul: i === 1 ? "Kontak darurat 1" : "Kontak darurat 2 (opsional)",
    deskripsi:
      i === 1
        ? "Orang selain orang tua dan wali yang dapat dihubungi bila terjadi keadaan darurat."
        : "Isi bila ada orang lain yang juga dapat dihubungi.",
    kolom: [
      {
        nama: `${a}_nama`, label: "Nama lengkap", jenis: "teks", wajib, lebar: 3,
        cek: (s, v) => {
          const g = P.namaOrang(s);
          if (g) return g;
          if (P.samaNama(s, teks(v, "wali_nama"))) return "Kontak darurat harus orang lain, bukan wali.";
          if (i === 2 && P.samaNama(s, teks(v, "kd1_nama"))) return "Kontak darurat 2 harus berbeda dari kontak darurat 1.";
          return null;
        },
      },
      { nama: `${a}_hubungan`, label: "Hubungan dengan calon murid", jenis: "pilihan", opsi: i === 1 ? O.KD1_HUBUNGAN : O.KD2_HUBUNGAN, wajib, lebar: 3 },
      {
        nama: `${a}_no_hp`, label: "No. HP", jenis: "hp", wajib, lebar: 3, placeholder: "08xxxxxxxxxx",
        cek: (s, v) => {
          const g = P.nomorHp(s);
          if (g) return g;
          if (i === 2 && P.rapikanHp(s) === P.rapikanHp(teks(v, "kd1_no_hp"))) return "Nomor HP sama dengan kontak darurat 1.";
          return null;
        },
      },
      { nama: `${a}_pekerjaan`, label: "Pekerjaan", jenis: "teks", wajib, lebar: 3 },
      { nama: `${a}_alamat`, label: "Alamat lengkap", jenis: "teks", wajib, lebar: 6 },
    ],
  };
}

function bagianOrangTua(siapa: "ayah" | "ibu"): Bagian {
  const Siapa = siapa === "ayah" ? "Ayah" : "Ibu";
  const hidup = siapa === "ayah" ? ayahHidup : ibuHidup;
  return {
    judul: `Data ${siapa}`,
    kolom: [
      { nama: `${siapa}_nama`, label: `Nama lengkap ${siapa}`, jenis: "teks", wajib: true, lebar: 6, placeholder: "Dengan gelar bila ada", cek: P.namaOrang },
      { nama: `${siapa}_status`, label: `Status ${siapa}`, jenis: "pilihan", opsi: siapa === "ayah" ? O.STATUS_AYAH : O.STATUS_IBU, wajib: true, lebar: 3 },
      { nama: `${siapa}_kondisi`, label: `Kondisi ${siapa}`, jenis: "radio", opsi: O.KONDISI_ORTU, wajib: true, lebar: 3 },
      { nama: `${siapa}_nik`, label: `NIK ${siapa}`, jenis: "angka", maks: 16, wajib: true, tampil: hidup, lebar: 3, placeholder: "16 digit", cek: nikOrangTua(siapa) },
      { nama: `${siapa}_tempat_lahir`, label: "Tempat lahir", jenis: "teks", wajib: true, tampil: hidup, lebar: 3, placeholder: "Kota tempat lahir" },
      { nama: `${siapa}_tgl_lahir`, label: "Tanggal lahir", jenis: "tanggal", wajib: true, tampil: hidup, lebar: 2, cek: P.tanggalDenganUsia(17, 100, siapa) },
      { nama: `${siapa}_pendidikan`, label: "Pendidikan terakhir", jenis: "pilihan", opsi: O.PENDIDIKAN, wajib: true, tampil: hidup, lebar: 2 },
      { nama: `${siapa}_pekerjaan`, label: "Pekerjaan", jenis: "teks", wajib: true, tampil: hidup, lebar: 2, placeholder: `Pekerjaan ${siapa}` },
      { nama: `${siapa}_penghasilan`, label: "Penghasilan per bulan", jenis: "pilihan", opsi: O.PENGHASILAN, wajib: true, tampil: hidup, lebar: 3 },
      { nama: `${siapa}_no_hp`, label: `No. HP ${siapa}`, jenis: "hp", wajib: true, tampil: hidup, lebar: 3, placeholder: "08xxxxxxxxxx", cek: P.nomorHp },
      { nama: `${siapa}_alamat`, label: `Alamat / domisili ${siapa}`, jenis: "teks", wajib: true, tampil: hidup, lebar: 6, salinAlamat: true, petunjuk: `Hilangkan centang bila ${Siapa.toLowerCase()} tinggal di alamat lain.` },
    ],
  };
}

export const LANGKAH: Langkah[] = [
  {
    id: "biodata",
    judul: "Biodata calon murid",
    ringkas: "Biodata",
    deskripsi: "Isi sesuai akta kelahiran dan Kartu Keluarga.",
    bagian: [
      {
        kolom: [
          { nama: "jalur_pendaftaran", label: "Jalur pendaftaran", jenis: "pilihan", opsi: O.JALUR_PENDAFTARAN, wajib: true, lebar: 6, petunjuk: "Lihat penjelasan tiap jalur di beranda." },
        ],
      },
      {
        judul: "Identitas",
        kolom: [
          { nama: "nama", label: "Nama lengkap", jenis: "teks", wajib: true, lebar: 6, kapital: true, placeholder: "Sesuai akta kelahiran", cek: P.namaOrang },
          { nama: "nisn", label: "NISN", jenis: "angka", maks: 10, wajib: true, lebar: 2, placeholder: "10 digit", petunjuk: "Cek di nisn.data.kemendikdasmen.go.id", cek: P.digitPas(10, "NISN") },
          { nama: "nik", label: "NIK calon murid", jenis: "angka", maks: 16, wajib: true, lebar: 2, placeholder: "16 digit sesuai KK", cek: P.digitPas(16, "NIK") },
          {
            nama: "no_kk", label: "No. Kartu Keluarga", jenis: "angka", maks: 16, wajib: true, lebar: 2, placeholder: "16 digit",
            cek: (s, v) => P.digitPas(16, "No. KK")(s) ?? (s === teks(v, "nik") ? "No. KK tidak sama dengan NIK. Periksa kembali." : null),
          },
          { nama: "tempat_lahir", label: "Tempat lahir (kab./kota)", jenis: "kota", wajib: true, lebar: 3, placeholder: "Ketik untuk mencari…", cek: P.kota },
          { nama: "tanggal_lahir", label: "Tanggal lahir", jenis: "tanggal", wajib: true, lebar: 3, cek: P.tanggalDenganUsia(10, 20, "calon murid") },
          { nama: "jenis_kelamin", label: "Jenis kelamin", jenis: "radio", opsi: O.JENIS_KELAMIN, wajib: true, lebar: 3 },
          { nama: "agama", label: "Agama", jenis: "pilihan", opsi: O.AGAMA, wajib: true, lebar: 3 },
          { nama: "asal_daerah", label: "Asal daerah (kab./kota)", jenis: "kota", wajib: true, lebar: 3, placeholder: "Ketik untuk mencari…", cek: P.kota },
          { nama: "suku_bangsa", label: "Suku bangsa", jenis: "teks", lebar: 3, placeholder: "Contoh: Bugis, Makassar, Jawa" },
          { nama: "kewarganegaraan", label: "Kewarganegaraan", jenis: "pilihan", opsi: O.KEWARGANEGARAAN, wajib: true, lebar: 3 },
          { nama: "status_keluarga", label: "Status dalam keluarga", jenis: "pilihan", opsi: O.STATUS_KELUARGA, wajib: true, lebar: 3 },
          { nama: "jumlah_saudara", label: "Jumlah saudara kandung", jenis: "angka", maks: 2, wajib: true, lebar: 3, placeholder: "0", cek: P.bulat(0, 30) },
          {
            nama: "anak_ke", label: "Anak ke-", jenis: "angka", maks: 2, wajib: true, lebar: 3, placeholder: "1",
            cek: (s, v) =>
              P.bulat(1, 30)(s) ??
              (ada(v, "jumlah_saudara") && Number(s) > Number(teks(v, "jumlah_saudara")) + 1
                ? "Anak ke- tidak boleh lebih dari jumlah saudara kandung + 1."
                : null),
          },
        ],
      },
      {
        judul: "Kontak calon murid",
        deskripsi: "Boleh dikosongkan bila calon murid belum punya HP atau email.",
        kolom: [
          { nama: "no_telepon", label: "No. HP calon murid", jenis: "hp", lebar: 3, placeholder: "08xxxxxxxxxx", cek: P.nomorHp },
          { nama: "email", label: "Email", jenis: "email", lebar: 3, placeholder: "nama@gmail.com", cek: P.email },
        ],
      },
      {
        judul: "Kartu bantuan",
        kolom: [
          { nama: "penerima_kip", label: "Penerima KIP / KIS / KKS", jenis: "radio", opsi: ["Ya", "Tidak"], wajib: true, lebar: 3 },
          { nama: "nomor_kip", label: "Nomor kartu", jenis: "teks", wajib: true, lebar: 3, tampil: (v) => teks(v, "penerima_kip") === "Ya", cek: P.teksMin(4) },
        ],
      },
    ],
  },
  {
    id: "domisili",
    judul: "Domisili",
    ringkas: "Domisili",
    deskripsi: "Alamat tempat tinggal calon murid saat ini, sesuai Kartu Keluarga.",
    bagian: [
      {
        kolom: [
          { nama: "alamat", label: "Alamat lengkap", jenis: "teks", wajib: true, lebar: 6, placeholder: "Nama jalan, nomor rumah, blok", cek: P.teksMin(5) },
          { nama: "rt", label: "RT", jenis: "angka", maks: 3, wajib: true, lebar: 1, placeholder: "001", cek: P.rtRw("RT") },
          { nama: "rw", label: "RW", jenis: "angka", maks: 3, wajib: true, lebar: 1, placeholder: "001", cek: P.rtRw("RW") },
          { nama: "kelurahan", label: "Kelurahan / desa", jenis: "teks", wajib: true, lebar: 2 },
          { nama: "kecamatan", label: "Kecamatan", jenis: "teks", wajib: true, lebar: 2 },
          { nama: "kota", label: "Kabupaten / kota", jenis: "kota", wajib: true, lebar: 3, placeholder: "Ketik untuk mencari…", cek: P.kota },
          { nama: "kode_pos", label: "Kode pos", jenis: "angka", maks: 5, wajib: true, lebar: 3, placeholder: "90xxx", cek: P.digitPas(5, "Kode pos") },
        ],
      },
      {
        judul: "Tempat tinggal & perjalanan ke sekolah",
        kolom: [
          { nama: "tempat_tinggal", label: "Tempat tinggal", jenis: "pilihan", opsi: O.TEMPAT_TINGGAL, wajib: true, lebar: 6 },
          { nama: "tinggal_bersama", label: "Tinggal bersama", jenis: "centang", opsi: O.TINGGAL_BERSAMA, wajib: true, lebar: 6, petunjuk: "Centang semua yang sesuai." },
          { nama: "transportasi", label: "Transportasi ke sekolah", jenis: "centang", opsi: O.TRANSPORTASI, wajib: true, lebar: 6, petunjuk: "Boleh lebih dari satu." },
          { nama: "jarak_sekolah_km", label: "Jarak rumah ke sekolah (km)", jenis: "bilangan", wajib: true, lebar: 3, placeholder: "Contoh: 1,5", petunjuk: "500 meter ditulis 0,5.", cek: P.jarak },
          { nama: "waktu_tempuh_menit", label: "Waktu tempuh (menit)", jenis: "angka", maks: 3, wajib: true, lebar: 3, placeholder: "Contoh: 15", cek: P.bulat(1, 300, "menit") },
          {
            nama: "url_maps", label: "Lokasi rumah — tautan Google Maps", jenis: "url", wajib: true, lebar: 6, placeholder: "https://maps.app.goo.gl/…",
            petunjuk: "Buka Google Maps, tekan lama titik rumah, pilih Bagikan, lalu salin tautannya ke sini.", cek: P.urlMaps,
          },
        ],
      },
    ],
  },
  {
    id: "orangtua",
    judul: "Orang tua & wali",
    ringkas: "Orang tua",
    deskripsi: "Bila ayah atau ibu sudah meninggal, cukup isi nama, status, dan kondisi.",
    bagian: [
      bagianOrangTua("ayah"),
      bagianOrangTua("ibu"),
      {
        judul: "Data wali",
        deskripsi: "Wali adalah orang dewasa selain ayah dan ibu yang ikut bertanggung jawab atas calon murid.",
        kolom: [
          {
            nama: "wali_nama", label: "Nama lengkap wali", jenis: "teks", wajib: true, lebar: 3,
            cek: (s, v) =>
              P.namaOrang(s) ??
              (P.samaNama(s, teks(v, "ayah_nama")) || P.samaNama(s, teks(v, "ibu_nama"))
                ? "Wali harus orang lain, bukan ayah atau ibu."
                : null),
          },
          { nama: "wali_hubungan", label: "Hubungan dengan calon murid", jenis: "pilihan", opsi: O.HUBUNGAN_WALI, wajib: true, lebar: 3 },
          { nama: "wali_nik", label: "NIK wali", jenis: "angka", maks: 16, lebar: 2, placeholder: "Opsional", cek: nikOrangTua("wali") },
          { nama: "wali_tgl_lahir", label: "Tanggal lahir wali", jenis: "tanggal", lebar: 2, cek: P.tanggalDenganUsia(17, 100, "wali") },
          { nama: "wali_pekerjaan", label: "Pekerjaan wali", jenis: "teks", wajib: true, lebar: 2 },
          { nama: "wali_no_hp", label: "No. HP wali", jenis: "hp", wajib: true, lebar: 3, placeholder: "08xxxxxxxxxx", cek: P.nomorHp },
          { nama: "wali_alamat", label: "Alamat wali", jenis: "teks", wajib: true, lebar: 3 },
        ],
      },
    ],
  },
  {
    id: "kesehatan",
    judul: "Data periodik & kesehatan",
    ringkas: "Kesehatan",
    deskripsi: "Data ini membantu sekolah memperhatikan kebutuhan calon murid.",
    bagian: [
      {
        judul: "Data periodik",
        kolom: [
          { nama: "tinggi_badan_cm", label: "Tinggi badan (cm)", jenis: "bilangan", wajib: true, lebar: 3, placeholder: "150", cek: P.bilangan(100, 220, "cm") },
          { nama: "berat_badan_kg", label: "Berat badan (kg)", jenis: "bilangan", wajib: true, lebar: 3, placeholder: "45", cek: P.bilangan(20, 150, "kg") },
          { nama: "lingkar_kepala_cm", label: "Lingkar kepala (cm)", jenis: "bilangan", wajib: true, lebar: 3, placeholder: "54", cek: P.bilangan(40, 80, "cm") },
          { nama: "lingkar_pinggang_cm", label: "Lingkar pinggang (cm)", jenis: "bilangan", wajib: true, lebar: 3, placeholder: "65", cek: P.bilangan(40, 120, "cm") },
          { nama: "golongan_darah", label: "Golongan darah", jenis: "pilihan", opsi: O.GOLONGAN_DARAH, lebar: 3 },
          { nama: "vaksin_covid", label: "Vaksin COVID-19", jenis: "pilihan", opsi: O.VAKSIN_COVID, wajib: true, lebar: 3 },
        ],
      },
      {
        judul: "Riwayat kesehatan",
        kolom: [
          { nama: "penyakit_tetap_ada", label: "Penyakit tetap / cacat permanen", jenis: "radio", opsi: [["tidak", "Tidak ada"], ["ya", "Ada"]], wajib: true, lebar: 6 },
          { nama: "penyakit_tetap", label: "Sebutkan penyakit tetap / cacat", jenis: "area", wajib: true, lebar: 6, tampil: (v) => teks(v, "penyakit_tetap_ada") === "ya", placeholder: "Contoh: asma, diabetes tipe 1" },
          { nama: "penyakit_menular_ada", label: "Riwayat penyakit menular", jenis: "radio", opsi: [["tidak", "Tidak ada"], ["ya", "Ada"]], wajib: true, lebar: 6 },
          { nama: "penyakit_menular", label: "Sebutkan penyakit menular", jenis: "area", wajib: true, lebar: 6, tampil: (v) => teks(v, "penyakit_menular_ada") === "ya", placeholder: "Contoh: TBC, hepatitis" },
          { nama: "alergi_ada", label: "Riwayat alergi", jenis: "radio", opsi: [["tidak", "Tidak ada"], ["ya", "Ada"]], wajib: true, lebar: 6 },
          { nama: "alergi", label: "Sebutkan alergi", jenis: "area", wajib: true, lebar: 6, tampil: (v) => teks(v, "alergi_ada") === "ya", placeholder: "Contoh: makanan laut, debu, obat tertentu" },
          { nama: "riwayat_sakit", label: "Riwayat sakit terakhir", jenis: "area", lebar: 6, placeholder: "Opsional — isi bila ada yang perlu diketahui sekolah" },
        ],
      },
      {
        judul: "Kebutuhan khusus",
        kolom: [
          { nama: "abk_ada", label: "Apakah calon murid memiliki kebutuhan khusus?", jenis: "radio", opsi: [["tidak", "Tidak"], ["ya", "Ya"]], wajib: true, lebar: 6 },
          { nama: "abk_jenis", label: "Jenis kebutuhan khusus", jenis: "centang", opsi: O.JENIS_ABK, wajib: true, lebar: 6, tampil: (v) => teks(v, "abk_ada") === "ya" },
          { nama: "abk_keterangan", label: "Keterangan", jenis: "area", wajib: true, lebar: 6, tampil: (v) => teks(v, "abk_ada") === "ya", placeholder: "Jelaskan kondisi dan kebutuhan calon murid", cek: P.teksMin(10) },
          { nama: "abk_surat", label: "Surat keterangan dokter / psikolog", jenis: "pilihan", opsi: O.ABK_SURAT, lebar: 3, tampil: (v) => teks(v, "abk_ada") === "ya" },
          { nama: "abk_fasilitas", label: "Kebutuhan fasilitas khusus", jenis: "teks", lebar: 3, tampil: (v) => teks(v, "abk_ada") === "ya", placeholder: "Contoh: kursi roda, pendamping" },
        ],
      },
    ],
  },
  {
    id: "sekolah",
    judul: "Riwayat sekolah",
    ringkas: "Sekolah asal",
    deskripsi: "Data SD/MI asal calon murid.",
    bagian: [
      {
        kolom: [
          { nama: "jenis_pendaftaran", label: "Status pendaftaran", jenis: "pilihan", opsi: O.JENIS_PENDAFTARAN, wajib: true, lebar: 3 },
          { nama: "riwayat_keluar_sd", label: "Keluar dari SD/MI karena", jenis: "pilihan", opsi: O.RIWAYAT_KELUAR, wajib: true, lebar: 3 },
          { nama: "pernah_paud", label: "Pernah sekolah PAUD?", jenis: "radio", opsi: ["Ya", "Tidak"], wajib: true, lebar: 3 },
          { nama: "pernah_tk", label: "Pernah sekolah TK?", jenis: "radio", opsi: ["Ya", "Tidak"], wajib: true, lebar: 3 },
          { nama: "sd_nama", label: "Nama SD/MI asal", jenis: "teks", wajib: true, lebar: 4, placeholder: "Contoh: UPT SPF SD Inpres Bontoala", cek: P.teksMin(4) },
          { nama: "sd_npsn", label: "NPSN SD/MI asal", jenis: "angka", maks: 8, wajib: true, lebar: 2, placeholder: "8 digit", petunjuk: "Cek di referensi.data.kemendikdasmen.go.id", cek: P.digitPas(8, "NPSN") },
          { nama: "sd_alamat", label: "Alamat SD/MI asal", jenis: "teks", wajib: true, lebar: 6 },
          { nama: "sd_tahun_masuk", label: "Tahun masuk SD/MI", jenis: "angka", maks: 4, wajib: true, lebar: 2, placeholder: String(tahunIni - 6), cek: P.bulat(tahunIni - 16, tahunIni - 3) },
          {
            nama: "sd_tahun_lulus", label: "Tahun lulus / keluar", jenis: "angka", maks: 4, wajib: true, lebar: 2, placeholder: String(tahunIni),
            cek: (s, v) =>
              P.bulat(tahunIni - 11, tahunIni)(s) ??
              (ada(v, "sd_tahun_masuk") && Number(s) <= Number(teks(v, "sd_tahun_masuk"))
                ? "Tahun lulus harus setelah tahun masuk."
                : null),
          },
          { nama: "tgl_masuk", label: "Tanggal masuk SMPN 19", jenis: "tanggal", wajib: true, lebar: 2, petunjuk: "Awal tahun ajaran baru.", cek: P.tanggalBiasa },
          { nama: "no_ijazah_sd", label: "Nomor ijazah SD/MI", jenis: "teks", lebar: 3, placeholder: "Opsional, bila sudah ada" },
          { nama: "no_skhun_sd", label: "Nomor SKHUN / SKL", jenis: "teks", lebar: 3, placeholder: "Opsional, bila sudah ada" },
        ],
      },
    ],
  },
  {
    id: "prestasi",
    judul: "Prestasi & beasiswa",
    ringkas: "Prestasi",
    deskripsi: "Bagian berikutnya muncul setelah bagian sebelumnya diisi.",
    bagian: [bagianPrestasi(1), bagianPrestasi(2), bagianPrestasi(3), bagianBeasiswa(1), bagianBeasiswa(2)],
  },
  {
    id: "kontak",
    judul: "Kontak darurat",
    ringkas: "Kontak darurat",
    deskripsi: "Dihubungi bila orang tua dan wali tidak dapat dihubungi.",
    bagian: [bagianKontak(1), bagianKontak(2)],
  },
];

/* ----------------------------------------------------------------------------- */

export function kolomTampil(k: Kolom, v: Nilai, b?: Bagian) {
  if (b?.tampil && !b.tampil(v)) return false;
  return k.tampil ? k.tampil(v) : true;
}

export function kolomWajib(k: Kolom, v: Nilai) {
  return typeof k.wajib === "function" ? k.wajib(v) : !!k.wajib;
}

/** Alamat siswa dirangkai, dipakai untuk "sama dengan alamat siswa". */
export function alamatSiswa(v: Nilai) {
  const rtrw = ada(v, "rt") || ada(v, "rw") ? `RT ${teks(v, "rt")}/RW ${teks(v, "rw")}` : "";
  return [teks(v, "alamat"), rtrw, teks(v, "kelurahan"), teks(v, "kecamatan"), teks(v, "kota")]
    .map((s) => s.trim())
    .filter(Boolean)
    .join(", ");
}

export const kunciSalin = (nama: string) => `${nama}__sama`;

/** Nilai yang dipakai untuk kolom (memperhitungkan "sama dengan alamat siswa"). */
export function nilaiKolom(k: Kolom, v: Nilai): string {
  if (k.salinAlamat && teks(v, kunciSalin(k.nama)) === "1") return alamatSiswa(v);
  return teks(v, k.nama);
}

export function periksaKolom(k: Kolom, v: Nilai, b?: Bagian): Galat {
  if (!kolomTampil(k, v, b)) return null;
  if (k.jenis === "centang") {
    if (kolomWajib(k, v) && daftar(v, k.nama).length === 0) return "Pilih minimal satu.";
    return null;
  }
  const s = nilaiKolom(k, v).trim();
  if (!s) return kolomWajib(k, v) ? (k.jenis === "pilihan" || k.jenis === "radio" ? "Pilih salah satu." : "Wajib diisi.") : null;
  return k.cek ? k.cek(s, v) : null;
}

export function periksaLangkah(l: Langkah, v: Nilai): Record<string, string> {
  const galat: Record<string, string> = {};
  for (const b of l.bagian)
    for (const k of b.kolom) {
      const g = periksaKolom(k, v, b);
      if (g) galat[k.nama] = g;
    }
  return galat;
}

export function semuaKolom() {
  return LANGKAH.flatMap((l) => l.bagian.flatMap((b) => b.kolom.map((k) => ({ langkah: l, bagian: b, kolom: k }))));
}

/** Mengubah isian formulir menjadi data yang dikirim ke fungsi daftar_pendaftar. */
export function keDataKirim(v: Nilai): Record<string, unknown> {
  const d: Record<string, unknown> = {};
  const tampil = new Set<string>();
  for (const { bagian, kolom } of semuaKolom()) if (kolomTampil(kolom, v, bagian)) tampil.add(kolom.nama);

  const ambil = (k: string) => (tampil.has(k) ? teks(v, k).trim() || null : null);

  for (const { kolom: k } of semuaKolom()) {
    if (/^(prestasi|beasiswa|kd)\d_/.test(k.nama)) continue;
    if (!tampil.has(k.nama)) continue;
    if (k.jenis === "centang") {
      d[k.nama] = daftar(v, k.nama);
      continue;
    }
    const s = nilaiKolom(k, v).trim();
    if (!s) continue;
    switch (k.jenis) {
      case "tanggal":
        d[k.nama] = P.tanggalIso(s);
        break;
      case "hp":
        d[k.nama] = P.rapikanHp(s);
        break;
      case "kota":
        d[k.nama] = P.kotaResmi(s) ?? s;
        break;
      default:
        d[k.nama] = s;
    }
  }

  // Ubah ke tipe data kolom
  const bool = (k: string, ya: string) => {
    if (typeof d[k] === "string") d[k] = d[k] === ya;
  };
  bool("penerima_kip", "Ya");
  bool("pernah_paud", "Ya");
  bool("pernah_tk", "Ya");
  for (const k of ["penyakit_tetap_ada", "penyakit_menular_ada", "alergi_ada", "abk_ada"]) bool(k, "ya");
  for (const k of ["jumlah_saudara", "anak_ke", "waktu_tempuh_menit", "sd_tahun_masuk", "sd_tahun_lulus", "tinggi_badan_cm", "berat_badan_kg", "lingkar_kepala_cm", "lingkar_pinggang_cm"]) {
    if (typeof d[k] === "string") d[k] = Number(String(d[k]).replace(",", "."));
  }
  if (typeof d.jarak_sekolah_km === "string") d.jarak_sekolah_km = P.bacaJarak(d.jarak_sekolah_km);
  for (const k of ["rt", "rw"]) if (typeof d[k] === "string") d[k] = String(d[k]).padStart(3, "0");

  const grup = (awalan: string, n: number, kolom: string[]) =>
    Array.from({ length: n }, (_, i) => `${awalan}${i + 1}`)
      .filter((a) => kolom.some((k) => ambil(`${a}_${k}`)))
      .map((a) =>
        Object.fromEntries(
          kolom.map((k) => {
            const nilai = ambil(`${a}_${k}`);
            return [k, k === "no_hp" && nilai ? P.rapikanHp(nilai) : nilai];
          }),
        ),
      );
  d.prestasi = grup("prestasi", 3, PRESTASI_KOLOM);
  d.beasiswa = grup("beasiswa", 2, BEASISWA_KOLOM);
  d.kontak_darurat = grup("kd", 2, KD_KOLOM);

  return d;
}

/** Nama langkah tempat sebuah kolom berada (untuk galat dari server). */
export function langkahDariKolom(nama: string): number {
  const i = LANGKAH.findIndex((l) => l.bagian.some((b) => b.kolom.some((k) => k.nama === nama)));
  return i;
}

export function labelKolom(nama: string): string {
  return semuaKolom().find((x) => x.kolom.nama === nama)?.kolom.label ?? nama;
}

export function labelOpsi(o: O.Opsi): [string, string] {
  return typeof o === "string" ? [o, o] : o;
}
