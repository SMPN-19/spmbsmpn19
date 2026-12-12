import Link from "next/link";
import { ArrowLeft, Hammer } from "lucide-react";
import { KerangkaPublik } from "./kerangka";
import { Kontainer, kelasTombol } from "./ui";

export function SegeraHadir({ judul, teks }: { judul: string; teks: string }) {
  return (
    <KerangkaPublik>
      <Kontainer className="py-20 sm:py-28">
        <div className="mx-auto max-w-lg text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-[var(--radius-control)] bg-primary-soft text-primary">
            <Hammer size={24} strokeWidth={1.75} />
          </span>
          <h1 className="mt-5 text-2xl font-semibold text-ink sm:text-3xl">{judul}</h1>
          <p className="mt-3 text-base leading-7 text-ink-2">{teks}</p>
          <Link href="/" className={kelasTombol("outline", "md", "mt-8")}>
            <ArrowLeft size={18} /> Kembali ke beranda
          </Link>
        </div>
      </Kontainer>
    </KerangkaPublik>
  );
}
