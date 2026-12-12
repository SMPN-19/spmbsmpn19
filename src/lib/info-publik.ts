import { cacheLife } from "next/cache";
import { createClient } from "@supabase/supabase-js";

export type JalurInfo = {
  nama: string;
  kuota: number;
  pendaftar: number;
  diterima: number;
};

export type InfoPublik = {
  namaSekolah: string;
  singkatan: string;
  pemda: string;
  tahunAjaran: string;
  alamatSekolah: string;
  kontakPanitia: string;
  tanggalBuka: string | null;
  tanggalTutup: string | null;
  jadwalDaftarUlang: string;
  dibuka: boolean;
  pesan: string;
  totalPendaftar: number;
  totalDiterima: number;
  jalur: JalurInfo[];
  /** false jika data gagal dimuat dan yang tampil adalah nilai bawaan */
  tersedia: boolean;
};

const URUTAN_JALUR = ["Domisili", "Afirmasi", "Prestasi Akademik", "Prestasi Non Akademik", "Mutasi"];

const BAWAAN: InfoPublik = {
  namaSekolah: "UPT SPF SMP NEGERI 19 MAKASSAR",
  singkatan: "SMPN 19 MAKASSAR",
  pemda: "PEMERINTAH KOTA MAKASSAR · DINAS PENDIDIKAN",
  tahunAjaran: "2026/2027",
  alamatSekolah: "",
  kontakPanitia: "",
  tanggalBuka: null,
  tanggalTutup: null,
  jadwalDaftarUlang: "",
  dibuka: false,
  pesan: "",
  totalPendaftar: 0,
  totalDiterima: 0,
  jalur: URUTAN_JALUR.map((nama) => ({ nama, kuota: 0, pendaftar: 0, diterima: 0 })),
  tersedia: false,
};

/** Info sekolah, status pendaftaran, dan rekap kuota untuk halaman publik. */
export async function getInfoPublik(): Promise<InfoPublik> {
  "use cache";
  cacheLife("minutes");

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const kunci = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !kunci) return BAWAAN;

  try {
    const supabase = createClient(url, kunci, { auth: { persistSession: false } });
    const { data, error } = await supabase.rpc("info_publik");
    if (error || !data) return BAWAAN;

    const info = { ...BAWAAN, ...(data as Partial<InfoPublik>), tersedia: true };
    info.jalur = [...(info.jalur ?? [])].sort((a, b) => {
      const ia = URUTAN_JALUR.indexOf(a.nama);
      const ib = URUTAN_JALUR.indexOf(b.nama);
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
    });
    return info;
  } catch {
    return BAWAAN;
  }
}

const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

/** "2026-06-15" → "15 Juni 2026" */
export function formatTanggal(iso: string | null): string | null {
  if (!iso) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!m) return iso;
  return `${Number(m[3])} ${BULAN[Number(m[2]) - 1]} ${m[1]}`;
}

/** "UPT SPF SMP NEGERI 19 MAKASSAR" → "UPT SPF SMP Negeri 19 Makassar" */
export function rapikanNama(nama: string): string {
  const tetap = new Set(["UPT", "SPF", "SMP", "SMPN", "SD", "MI", "SMA"]);
  return nama
    .split(/\s+/)
    .map((k) => (tetap.has(k) || /\d/.test(k) ? k : k.charAt(0) + k.slice(1).toLowerCase()))
    .join(" ");
}
