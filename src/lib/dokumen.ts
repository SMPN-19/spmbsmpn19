// Jenis dokumen persyaratan. Dipakai bersama oleh formulir (browser) dan /api/unggah (server).

export type JenisDokumen = "foto_diri" | "akta" | "kk" | "ijazah" | "foto_rumah" | "abk";

export type InfoDokumen = {
  jenis: JenisDokumen;
  label: string;
  keterangan: string;
  wajib: boolean;
};

export const DOKUMEN: InfoDokumen[] = [
  { jenis: "foto_diri", label: "Pas foto calon murid", keterangan: "Foto terbaru, wajah terlihat jelas, latar polos.", wajib: true },
  { jenis: "akta", label: "Akta kelahiran", keterangan: "Foto atau pindaian halaman akta yang memuat nama dan tanggal lahir.", wajib: true },
  { jenis: "kk", label: "Kartu Keluarga", keterangan: "Seluruh halaman KK terbaca jelas, tidak terpotong.", wajib: true },
  { jenis: "foto_rumah", label: "Foto rumah", keterangan: "Tampak depan rumah, sebaiknya dengan stempel waktu dan lokasi.", wajib: true },
  { jenis: "ijazah", label: "Ijazah / SKL SD", keterangan: "Opsional — bila sudah ada.", wajib: false },
  { jenis: "abk", label: "Surat keterangan dokter / psikolog", keterangan: "Untuk calon murid berkebutuhan khusus, bila ada.", wajib: false },
];

export const JENIS_DOKUMEN = DOKUMEN.map((d) => d.jenis);

export const MIME_DOKUMEN = ["image/jpeg", "image/png", "image/webp", "application/pdf"];

/** Batas satu berkas yang dikirim ke server (batas permintaan Vercel 4,5 MB). */
export const UKURAN_MAKS = 4 * 1024 * 1024;
