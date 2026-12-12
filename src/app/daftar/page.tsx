import Link from "next/link";
import { CalendarX2, FileSearch, ShieldCheck } from "lucide-react";
import { KerangkaPublik } from "@/components/kerangka";
import { Formulir } from "@/components/formulir/formulir";
import { Kontainer, kelasTombol } from "@/components/ui";
import { JALUR_PENDAFTARAN } from "@/lib/formulir/opsi";
import { getInfoPublik, rapikanNama } from "@/lib/info-publik";

export const metadata = {
  title: "Pendaftaran Online",
  description: "Formulir pendaftaran murid baru UPT SPF SMP Negeri 19 Makassar.",
};

export default async function Halaman() {
  const info = await getInfoPublik();
  const unggahAktif = !!(process.env.UNGGAH_GAS_URL && process.env.UNGGAH_RAHASIA);
  const jalur = info.tersedia && info.jalur.length ? info.jalur.map((j) => j.nama) : (JALUR_PENDAFTARAN as string[]);

  return (
    <KerangkaPublik>
      <div className="border-b border-line bg-canvas print:hidden">
        <Kontainer className="py-8 sm:py-10">
          <p className="text-sm font-semibold text-primary">SPMB Tahun Ajaran {info.tahunAjaran}</p>
          <h1 className="mt-1 text-2xl font-semibold text-ink sm:text-[32px] sm:leading-10">Formulir pendaftaran murid baru</h1>
          <p className="mt-2 max-w-2xl text-[15px] leading-6 text-ink-2 sm:text-base">
            {rapikanNama(info.namaSekolah)}. Isi seluruh data dengan benar sesuai dokumen asli. Pengisian sekitar 15–20 menit dan
            dapat dilanjutkan kapan saja dari perangkat yang sama.
          </p>
          <p className="mt-4 inline-flex items-center gap-2 text-sm text-ink-2">
            <ShieldCheck size={16} className="text-success" /> Data hanya dapat dilihat oleh panitia SPMB sekolah.
          </p>
        </Kontainer>
      </div>

      <Kontainer className="py-8 sm:py-12">
        {info.tersedia && !info.dibuka ? (
          <div className="mx-auto max-w-lg py-8 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-[var(--radius-control)] bg-danger-soft text-danger">
              <CalendarX2 size={24} strokeWidth={1.75} />
            </span>
            <h2 className="mt-5 text-2xl font-semibold text-ink">Pendaftaran sedang ditutup</h2>
            <p className="mt-3 text-base leading-7 text-ink-2">{info.pesan || "Pendaftaran belum dibuka atau sudah berakhir."}</p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <Link href="/cek" className={kelasTombol("primary")}>
                <FileSearch size={18} /> Cek hasil seleksi
              </Link>
              <Link href="/" className={kelasTombol("outline")}>
                Kembali ke beranda
              </Link>
            </div>
          </div>
        ) : (
          <Formulir jalur={jalur} tahunAjaran={info.tahunAjaran} unggahAktif={unggahAktif} />
        )}
      </Kontainer>
    </KerangkaPublik>
  );
}
