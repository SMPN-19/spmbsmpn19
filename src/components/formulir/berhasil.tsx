"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CircleAlert, CircleCheck, Copy, FileSearch, LoaderCircle, Printer, RotateCw, Upload } from "lucide-react";
import type { InfoDokumen, JenisDokumen } from "@/lib/dokumen";
import { kelasTombol } from "@/components/ui";
import type { Berkas } from "./pilih-dokumen";

export type HasilDaftar = {
  no: string;
  waktu: string;
  nama: string;
  nisn: string;
  jalur: string;
  tanggalLahir: string;
  sekolahAsal: string;
};

type StatusUnggah = { tahap: "antre" | "proses" | "ok" | "gagal"; pesan?: string };

async function unggahSatu(no: string, nisn: string, jenis: JenisDokumen, f: File): Promise<StatusUnggah> {
  const data = new FormData();
  data.set("no", no);
  data.set("nisn", nisn);
  data.set("jenis", jenis);
  data.set("berkas", f, f.name);
  try {
    const r = await fetch("/api/unggah", { method: "POST", body: data });
    const j = (await r.json().catch(() => ({}))) as { ok?: boolean; pesan?: string };
    return j.ok ? { tahap: "ok" } : { tahap: "gagal", pesan: j.pesan ?? `Gagal (kode ${r.status}).` };
  } catch {
    return { tahap: "gagal", pesan: "Koneksi terputus." };
  }
}

export function LayarBerhasil({
  hasil,
  berkas,
  dokumen,
  unggahAktif,
}: {
  hasil: HasilDaftar;
  berkas: Berkas;
  dokumen: InfoDokumen[];
  unggahAktif: boolean;
}) {
  const daftarUnggah = dokumen.filter((d) => berkas[d.jenis]);
  const [status, setStatus] = useState<Partial<Record<JenisDokumen, StatusUnggah>>>(() =>
    Object.fromEntries(daftarUnggah.map((d) => [d.jenis, { tahap: "antre" }])),
  );
  const [tersalin, setTersalin] = useState(false);
  const mulai = useRef(false);

  const jalankan = useCallback(
    async (jenisDipilih: JenisDokumen[]) => {
      for (const jenis of jenisDipilih) {
        const f = berkas[jenis];
        if (!f) continue;
        setStatus((s) => ({ ...s, [jenis]: { tahap: "proses" } }));
        const h = await unggahSatu(hasil.no, hasil.nisn, jenis, f);
        setStatus((s) => ({ ...s, [jenis]: h }));
      }
    },
    [berkas, hasil.no, hasil.nisn],
  );

  useEffect(() => {
    if (mulai.current || !unggahAktif) return;
    mulai.current = true;
    jalankan(daftarUnggah.map((d) => d.jenis));
  }, [jalankan, daftarUnggah, unggahAktif]);

  const nilai = Object.values(status);
  const sedang = nilai.some((s) => s?.tahap === "proses" || s?.tahap === "antre");
  const gagal = (Object.entries(status) as [JenisDokumen, StatusUnggah][]).filter(([, s]) => s.tahap === "gagal").map(([j]) => j);

  const waktu = new Date(hasil.waktu).toLocaleString("id-ID", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "Asia/Makassar",
  });

  async function salin() {
    try {
      await navigator.clipboard.writeText(hasil.no);
      setTersalin(true);
      setTimeout(() => setTersalin(false), 2000);
    } catch {
      /* papan klip tidak tersedia */
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <div className="rounded-[var(--radius-card)] border border-line bg-surface p-6 text-center sm:p-10 print:border-0 print:p-0">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-success-soft text-success print:hidden">
          <CircleCheck size={32} strokeWidth={1.75} />
        </span>
        <h2 className="mt-4 text-2xl font-semibold text-ink sm:text-[28px]">Pendaftaran berhasil dikirim</h2>
        <p className="mt-2 text-[15px] leading-6 text-ink-2">Simpan nomor pendaftaran berikut. Nomor ini diperlukan saat verifikasi berkas dan cek hasil.</p>

        <div className="mt-6 rounded-[var(--radius-card)] border border-primary/20 bg-primary-soft px-4 py-5">
          <p className="text-sm font-medium text-primary">Nomor pendaftaran</p>
          <p className="mt-1 text-3xl font-bold tracking-wide text-ink tabular-nums sm:text-4xl">{hasil.no}</p>
          <button type="button" onClick={salin} className={kelasTombol("ghost", "sm", "mt-2 text-primary print:hidden")}>
            <Copy size={15} /> {tersalin ? "Tersalin" : "Salin nomor"}
          </button>
        </div>

        <dl className="mt-6 grid gap-x-6 gap-y-3 text-left sm:grid-cols-2">
          {[
            ["Nama calon murid", hasil.nama],
            ["NISN", hasil.nisn],
            ["Tanggal lahir", hasil.tanggalLahir],
            ["Jalur pendaftaran", hasil.jalur],
            ["Sekolah asal", hasil.sekolahAsal],
            ["Waktu pendaftaran", `${waktu} WITA`],
          ].map(([l, isi]) => (
            <div key={l} className="border-b border-line pb-2.5">
              <dt className="text-xs text-ink-2">{l}</dt>
              <dd className="mt-0.5 text-[15px] font-medium text-ink">{isi}</dd>
            </div>
          ))}
        </dl>
      </div>

      {unggahAktif && daftarUnggah.length > 0 && (
        <section className="mt-6 rounded-[var(--radius-card)] border border-line bg-surface p-5 sm:p-6 print:hidden">
          <h3 className="flex items-center gap-2 font-semibold text-ink">
            <Upload size={18} className="text-primary" /> Unggah dokumen
          </h3>
          <p className="mt-1 text-sm text-ink-2">{sedang ? "Jangan tutup halaman ini sampai semua dokumen selesai terkirim." : gagal.length ? "Sebagian dokumen gagal terkirim." : "Semua dokumen sudah terkirim."}</p>
          <ul className="mt-4 divide-y divide-line">
            {daftarUnggah.map((d) => {
              const s = status[d.jenis];
              return (
                <li key={d.jenis} className="flex items-start justify-between gap-3 py-3 text-[15px]">
                  <div className="min-w-0">
                    <p className="text-ink">{d.label}</p>
                    {s?.tahap === "gagal" && <p className="mt-0.5 text-[13px] text-danger">{s.pesan}</p>}
                  </div>
                  {s?.tahap === "ok" ? (
                    <span className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-success">
                      <CircleCheck size={16} /> Terkirim
                    </span>
                  ) : s?.tahap === "gagal" ? (
                    <span className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-danger">
                      <CircleAlert size={16} /> Gagal
                    </span>
                  ) : s?.tahap === "proses" ? (
                    <span className="inline-flex shrink-0 items-center gap-1 text-sm text-primary">
                      <LoaderCircle size={16} className="animate-spin" /> Mengirim…
                    </span>
                  ) : (
                    <span className="shrink-0 text-sm text-ink-3">Menunggu</span>
                  )}
                </li>
              );
            })}
          </ul>
          {gagal.length > 0 && !sedang && (
            <div className="mt-3 flex flex-col gap-3 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-ink-2">Bila tetap gagal, bawa dokumen tersebut saat verifikasi di sekolah.</p>
              <button type="button" onClick={() => jalankan(gagal)} className={kelasTombol("primary", "sm")}>
                <RotateCw size={15} /> Kirim ulang
              </button>
            </div>
          )}
        </section>
      )}

      <section className="mt-6 rounded-[var(--radius-card)] border border-line bg-canvas p-5 sm:p-6">
        <h3 className="font-semibold text-ink">Langkah selanjutnya</h3>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-[15px] leading-6 text-ink-2">
          <li>Cetak atau simpan halaman ini sebagai bukti pendaftaran.</li>
          <li>Datang ke sekolah untuk verifikasi berkas dengan membawa dokumen asli dan fotokopinya sesuai jadwal.</li>
          <li>Pantau status verifikasi dan pengumuman hasil di menu Cek Hasil dengan NISN dan tanggal lahir.</li>
        </ol>
        <div className="mt-5 flex flex-col gap-3 sm:flex-row print:hidden">
          <button type="button" onClick={() => window.print()} className={kelasTombol("primary")}>
            <Printer size={18} /> Cetak / simpan PDF
          </button>
          <Link href="/cek" className={kelasTombol("outline")}>
            <FileSearch size={18} /> Cek hasil
          </Link>
        </div>
      </section>
    </div>
  );
}
