import Link from "next/link";
import { CircleAlert, Info } from "lucide-react";
import { Header } from "./header";
import { Lambang } from "./logo";
import { Kontainer } from "./ui";
import { getInfoPublik, rapikanNama, type InfoPublik } from "@/lib/info-publik";

export function BannerPengumuman({ info }: { info: InfoPublik }) {
  if (!info.tersedia) return null;
  const tutup = !info.dibuka;
  return (
    <div className={`print:hidden ${tutup ? "bg-danger-soft text-danger" : "bg-warning-soft text-warning-ink"}`}>
      <Kontainer className="flex items-start gap-2.5 py-2.5 text-sm leading-5">
        {tutup ? <CircleAlert size={18} className="mt-px shrink-0" /> : <Info size={18} className="mt-px shrink-0" />}
        <p>
          {tutup ? (
            info.pesan
          ) : (
            <>
              Pendaftaran murid baru Tahun Ajaran {info.tahunAjaran} sedang dibuka.{" "}
              <Link href="/#dokumen" className="font-semibold underline underline-offset-2">
                Siapkan dokumennya
              </Link>{" "}
              sebelum mengisi formulir.
            </>
          )}
        </p>
      </Kontainer>
    </div>
  );
}

export function Footer({ info }: { info: InfoPublik }) {
  return (
    <footer className="mt-auto border-t border-line bg-canvas print:hidden">
      <Kontainer className="grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-3">
            <Lambang ukuran={44} />
            <div>
              <p className="font-semibold text-ink">{rapikanNama(info.namaSekolah)}</p>
              <p className="text-sm text-ink-2">{info.pemda}</p>
            </div>
          </div>
          <p className="mt-4 max-w-sm text-sm leading-6 text-ink-2">
            {info.alamatSekolah || "Kota Makassar, Sulawesi Selatan"}
          </p>
        </div>
        <div>
          <p className="text-sm font-semibold text-ink">Layanan</p>
          <ul className="mt-3 space-y-2 text-sm text-ink-2">
            <li><Link className="hover:text-primary" href="/daftar">Pendaftaran Online</Link></li>
            <li><Link className="hover:text-primary" href="/cek">Cek Hasil Seleksi</Link></li>
            <li><Link className="hover:text-primary" href="/bukti">Unduh Bukti Pendaftaran</Link></li>
            <li><Link className="hover:text-primary" href="/panitia">Portal Panitia</Link></li>
          </ul>
        </div>
        <div>
          <p className="text-sm font-semibold text-ink">Bantuan</p>
          <ul className="mt-3 space-y-2 text-sm text-ink-2">
            <li><Link className="hover:text-primary" href="/#faq">Tanya Jawab</Link></li>
            <li><Link className="hover:text-primary" href="/#jadwal">Jadwal & Kontak Panitia</Link></li>
            {info.kontakPanitia && <li>{info.kontakPanitia}</li>}
          </ul>
        </div>
      </Kontainer>
      <div className="border-t border-line">
        <Kontainer className="py-5 text-xs text-ink-3">
          © {info.tahunAjaran.slice(0, 4)} {rapikanNama(info.namaSekolah)}. Sistem Penerimaan Murid Baru.
        </Kontainer>
      </div>
    </footer>
  );
}

/** Kerangka halaman publik: banner, header, isi, footer. */
export async function KerangkaPublik({ children }: { children: React.ReactNode }) {
  const info = await getInfoPublik();
  return (
    <>
      <BannerPengumuman info={info} />
      <Header />
      <main className="flex-1">{children}</main>
      <Footer info={info} />
    </>
  );
}
