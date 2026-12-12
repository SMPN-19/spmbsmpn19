"use client";

import { useEffect, useMemo, useState } from "react";
import { CircleAlert, FileText, Info, LoaderCircle, RefreshCw, Trash2, Upload } from "lucide-react";
import type { InfoDokumen, JenisDokumen } from "@/lib/dokumen";
import { UKURAN_MAKS } from "@/lib/dokumen";
import { formatUkuran, kompresGambar } from "@/lib/kompres";
import { kelasTombol } from "@/components/ui";

export type Berkas = Partial<Record<JenisDokumen, File>>;

function Pratinjau({ berkas }: { berkas: File }) {
  const url = useMemo(() => (berkas.type.startsWith("image/") ? URL.createObjectURL(berkas) : null), [berkas]);
  useEffect(() => () => {
    if (url) URL.revokeObjectURL(url);
  }, [url]);
  if (!url)
    return (
      <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-[var(--radius-control)] bg-danger-soft text-danger">
        <FileText size={26} strokeWidth={1.75} />
      </span>
    );
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={url} alt="" className="h-16 w-16 shrink-0 rounded-[var(--radius-control)] border border-line object-cover" />;
}

export function PilihDokumen({
  daftar,
  berkas,
  aktif,
  galat,
  ubah,
}: {
  daftar: InfoDokumen[];
  berkas: Berkas;
  aktif: boolean;
  galat: Partial<Record<JenisDokumen, string>>;
  ubah: (jenis: JenisDokumen, f: File | null, galat?: string) => void;
}) {
  const [proses, setProses] = useState<JenisDokumen | null>(null);

  async function pilih(jenis: JenisDokumen, f: File | undefined) {
    if (!f) return;
    const pdf = f.type === "application/pdf" || /\.pdf$/i.test(f.name);
    const gambar = f.type.startsWith("image/") || /\.(jpe?g|png|webp|heic|heif)$/i.test(f.name);
    if (!pdf && !gambar) return ubah(jenis, null, "Format harus foto (JPG/PNG) atau PDF.");
    if (pdf) {
      if (f.size > UKURAN_MAKS) return ubah(jenis, null, "PDF lebih dari 4 MB. Kirim sebagai foto, atau kecilkan PDF-nya terlebih dahulu.");
      return ubah(jenis, new File([f], f.name, { type: "application/pdf" }));
    }
    setProses(jenis);
    try {
      const kecil = await kompresGambar(f);
      if (kecil.size > UKURAN_MAKS) ubah(jenis, null, "Foto terlalu besar. Coba ambil ulang dengan resolusi lebih kecil.");
      else ubah(jenis, kecil);
    } catch {
      ubah(jenis, null, "Foto tidak dapat dibaca. Coba foto lain atau ubah ke JPG.");
    } finally {
      setProses(null);
    }
  }

  return (
    <div className="space-y-4">
      {!aktif && (
        <div className="flex gap-3 rounded-[var(--radius-card)] border border-warning-ink/20 bg-warning-soft p-4 text-sm leading-6 text-warning-ink">
          <Info size={18} className="mt-0.5 shrink-0" />
          <p>
            Unggah dokumen online <strong>belum aktif</strong>. Lanjutkan pendaftaran tanpa unggah, lalu bawa dokumen asli dan
            fotokopinya saat verifikasi berkas di sekolah.
          </p>
        </div>
      )}
      <ul className="grid gap-3 sm:grid-cols-2">
        {daftar.map((d) => {
          const f = berkas[d.jenis];
          const g = galat[d.jenis];
          const sedang = proses === d.jenis;
          const id = `berkas-${d.jenis}`;
          return (
            <li
              key={d.jenis}
              data-kolom={`dok_${d.jenis}`}
              className={`flex flex-col rounded-[var(--radius-card)] border p-4 ${g ? "border-danger bg-danger-soft" : "border-line bg-surface"} ${!aktif ? "opacity-60" : ""}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold text-ink">
                    {d.label} {d.wajib && aktif ? <span className="text-danger">*</span> : <span className="text-xs font-normal text-ink-3">(opsional)</span>}
                  </p>
                  <p className="mt-1 text-[13px] leading-5 text-ink-2">{d.keterangan}</p>
                </div>
              </div>

              {f ? (
                <div className="mt-3 flex items-center gap-3">
                  <Pratinjau berkas={f} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink">{f.name}</p>
                    <p className="text-xs text-ink-2">{formatUkuran(f.size)}</p>
                  </div>
                  <label htmlFor={id} className={kelasTombol("ghost", "sm", "cursor-pointer text-ink-2")} title="Ganti berkas">
                    <RefreshCw size={16} /> <span className="sr-only sm:not-sr-only">Ganti</span>
                  </label>
                  <button type="button" onClick={() => ubah(d.jenis, null)} className={kelasTombol("ghost", "sm", "text-ink-2 hover:text-danger")} title="Hapus berkas">
                    <Trash2 size={16} /> <span className="sr-only">Hapus</span>
                  </button>
                </div>
              ) : (
                <label
                  htmlFor={id}
                  className={`mt-3 flex min-h-16 cursor-pointer items-center justify-center gap-2 rounded-[var(--radius-control)] border border-dashed text-sm font-semibold transition-colors ${
                    aktif ? "border-primary/40 text-primary hover:bg-primary-soft" : "pointer-events-none border-line text-ink-3"
                  }`}
                >
                  {sedang ? <LoaderCircle size={18} className="animate-spin" /> : <Upload size={18} />}
                  {sedang ? "Memproses foto…" : "Pilih foto atau PDF"}
                </label>
              )}
              <input
                id={id}
                type="file"
                accept="image/*,application/pdf"
                className="sr-only"
                disabled={!aktif || sedang}
                onChange={(e) => {
                  pilih(d.jenis, e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
              {g && (
                <p className="mt-2 flex items-start gap-1.5 text-[13px] leading-5 text-danger" role="alert">
                  <CircleAlert size={15} className="mt-0.5 shrink-0" /> {g}
                </p>
              )}
            </li>
          );
        })}
      </ul>
      {aktif && (
        <p className="text-[13px] leading-5 text-ink-2">
          Foto otomatis dikecilkan agar cepat terkirim. Berkas tidak ikut tersimpan di draf — bila halaman dimuat ulang, pilih
          berkasnya lagi.
        </p>
      )}
    </div>
  );
}
