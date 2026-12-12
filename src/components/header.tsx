"use client";

import Link from "next/link";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import { Merek } from "./logo";
import { Kontainer, kelasTombol } from "./ui";

const NAV = [
  { href: "/#alur", label: "Alur" },
  { href: "/#jalur", label: "Jalur & Kuota" },
  { href: "/#dokumen", label: "Dokumen" },
  { href: "/#jadwal", label: "Jadwal" },
  { href: "/#faq", label: "Tanya Jawab" },
];

export function Header() {
  const [buka, setBuka] = useState(false);

  return (
    <header className="sticky top-0 z-40 print:hidden border-b border-line bg-surface/95 backdrop-blur supports-[backdrop-filter]:bg-surface/85">
      <Kontainer className="flex h-16 items-center justify-between gap-6">
        <Link href="/" aria-label="Beranda SPMB SMPN 19 Makassar" onClick={() => setBuka(false)}>
          <Merek />
        </Link>

        <nav aria-label="Navigasi utama" className="hidden items-center gap-1 lg:flex">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className="rounded-[var(--radius-control)] px-3 py-2 text-[15px] text-ink-2 transition-colors hover:bg-canvas hover:text-ink"
            >
              {n.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          <Link href="/cek" className={kelasTombol("ghost", "sm")}>
            Cek Hasil
          </Link>
          <Link href="/panitia" className={kelasTombol("outline", "sm")}>
            Masuk Panitia
          </Link>
        </div>

        <button
          type="button"
          className="-mr-2 inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-control)] text-ink hover:bg-canvas lg:hidden"
          aria-label={buka ? "Tutup menu" : "Buka menu"}
          aria-expanded={buka}
          aria-controls="menu-ponsel"
          onClick={() => setBuka((b) => !b)}
        >
          {buka ? <X size={22} /> : <Menu size={22} />}
        </button>
      </Kontainer>

      {buka && (
        <div id="menu-ponsel" className="border-t border-line bg-surface lg:hidden">
          <Kontainer className="flex flex-col py-3">
            {NAV.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                onClick={() => setBuka(false)}
                className="rounded-[var(--radius-control)] px-2 py-3 text-base text-ink hover:bg-canvas"
              >
                {n.label}
              </Link>
            ))}
            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-line pt-4">
              <Link href="/cek" onClick={() => setBuka(false)} className={kelasTombol("outline")}>
                Cek Hasil
              </Link>
              <Link href="/panitia" onClick={() => setBuka(false)} className={kelasTombol("outline")}>
                Masuk Panitia
              </Link>
            </div>
          </Kontainer>
        </div>
      )}
    </header>
  );
}
