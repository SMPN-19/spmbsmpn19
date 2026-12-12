import { createClient } from "@supabase/supabase-js";
import { JENIS_DOKUMEN, MIME_DOKUMEN, UKURAN_MAKS, type JenisDokumen } from "@/lib/dokumen";

// Menerima satu berkas dari formulir, menyimpannya di Google Drive lewat Apps Script,
// lalu mencatatnya di Supabase. Lihat scripts/unggah-drive/README.md.

export const maxDuration = 60;

const EKSTENSI: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
};

function jawab(status: number, isi: Record<string, unknown>) {
  return Response.json(isi, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const urlGas = process.env.UNGGAH_GAS_URL;
  const kunci = process.env.UNGGAH_RAHASIA;
  const urlDb = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const kunciDb = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!urlGas || !kunci || !urlDb || !kunciDb) {
    return jawab(503, { ok: false, kode: "BELUM_AKTIF", pesan: "Unggah dokumen online belum diaktifkan." });
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return jawab(400, { ok: false, pesan: "Berkas tidak terbaca. Coba lagi." });
  }

  const no = String(form.get("no") ?? "").trim();
  const nisn = String(form.get("nisn") ?? "").trim();
  const jenis = String(form.get("jenis") ?? "") as JenisDokumen;
  const berkas = form.get("berkas");

  if (!/^[A-Za-z0-9._/-]{3,40}$/.test(no) || !/^\d{10}$/.test(nisn)) {
    return jawab(400, { ok: false, pesan: "Data pendaftaran tidak lengkap." });
  }
  if (!JENIS_DOKUMEN.includes(jenis)) return jawab(400, { ok: false, pesan: "Jenis dokumen tidak dikenal." });
  if (!(berkas instanceof File) || berkas.size === 0) return jawab(400, { ok: false, pesan: "Berkas kosong." });
  if (!MIME_DOKUMEN.includes(berkas.type)) {
    return jawab(415, { ok: false, pesan: "Format berkas harus JPG, PNG, atau PDF." });
  }
  if (berkas.size > UKURAN_MAKS) return jawab(413, { ok: false, pesan: "Ukuran berkas lebih dari 4 MB." });

  const db = createClient(urlDb, kunciDb, { auth: { persistSession: false } });

  const izin = await db.rpc("izin_unggah", { p_no: no, p_nisn: nisn, p_kunci: kunci });
  if (izin.error) return jawab(502, { ok: false, pesan: "Server data sedang sibuk. Coba lagi sebentar." });
  const iz = izin.data as { boleh: boolean; nama?: string; pesan?: string };
  if (!iz?.boleh) return jawab(403, { ok: false, pesan: iz?.pesan ?? "Tidak diizinkan." });

  const nama = (iz.nama ?? "").replace(/[^\p{L}\p{N} '.-]/gu, "").slice(0, 50).trim();
  const namaFile = `${jenis} - ${no}.${EKSTENSI[berkas.type]}`;
  const isi = Buffer.from(await berkas.arrayBuffer()).toString("base64");

  let hasil: { ok: boolean; id?: string; ukuran?: number; folderUrl?: string; pesan?: string };
  try {
    const r = await fetch(urlGas, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ kunci, folder: `${no} - ${nama}`, namaFile, mime: berkas.type, jenis, isi }),
      redirect: "follow",
      signal: AbortSignal.timeout(50_000),
    });
    hasil = await r.json();
  } catch {
    return jawab(502, { ok: false, pesan: "Gagal terhubung ke Google Drive. Coba lagi." });
  }
  if (!hasil?.ok || !hasil.id) {
    console.error("unggah: Apps Script menolak", hasil?.pesan);
    return jawab(502, { ok: false, pesan: "Google Drive menolak berkas. Coba lagi." });
  }

  const catat = await db.rpc("catat_dokumen", {
    p_no: no,
    p_nisn: nisn,
    p_jenis: jenis,
    p_drive_file_id: hasil.id,
    p_nama_file: namaFile,
    p_mime: berkas.type,
    p_ukuran: hasil.ukuran ?? berkas.size,
    p_folder_url: hasil.folderUrl ?? null,
    p_kunci: kunci,
  });
  const c = catat.data as { ok: boolean; pesan?: string } | null;
  if (catat.error || !c?.ok) {
    console.error("unggah: gagal mencatat", catat.error?.message ?? c?.pesan);
    return jawab(502, { ok: false, pesan: c?.pesan ?? "Berkas tersimpan, tetapi gagal dicatat. Coba lagi." });
  }

  return jawab(200, { ok: true });
}
