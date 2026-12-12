import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

type Varian = "primary" | "success" | "outline" | "ghost";
type Ukuran = "md" | "sm";

const dasar =
  "inline-flex items-center justify-center gap-2 rounded-[var(--radius-control)] font-semibold transition-colors whitespace-nowrap disabled:opacity-50 disabled:pointer-events-none";

const varian: Record<Varian, string> = {
  primary: "bg-primary text-white hover:bg-primary-hover",
  success: "bg-success text-white hover:bg-success-hover",
  outline: "bg-surface text-ink border border-line hover:border-primary/40 hover:text-primary",
  ghost: "text-ink hover:bg-canvas",
};

const ukuran: Record<Ukuran, string> = {
  md: "h-11 px-5 text-[15px]",
  sm: "h-9 px-3.5 text-sm",
};

export function kelasTombol(v: Varian = "primary", u: Ukuran = "md", tambahan = "") {
  return `${dasar} ${varian[v]} ${ukuran[u]} ${tambahan}`;
}

export function TombolLink({
  varian: v = "primary",
  ukuran: u = "md",
  className = "",
  ...props
}: ComponentProps<typeof Link> & { varian?: Varian; ukuran?: Ukuran }) {
  return <Link className={kelasTombol(v, u, className)} {...props} />;
}

export function Kontainer({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-[1152px] px-4 sm:px-6 ${className}`}>{children}</div>;
}

export function JudulBagian({
  label,
  judul,
  deskripsi,
}: {
  label?: string;
  judul: string;
  deskripsi?: string;
}) {
  return (
    <div className="max-w-2xl">
      {label && <p className="mb-2 text-sm font-semibold text-primary">{label}</p>}
      <h2 className="text-2xl font-semibold leading-8 text-ink sm:text-[30px] sm:leading-9">{judul}</h2>
      {deskripsi && <p className="mt-3 text-base leading-7 text-ink-2 sm:text-lg">{deskripsi}</p>}
    </div>
  );
}

export function BadgeStatus({ status }: { status: string }) {
  const gaya =
    status === "Diterima"
      ? "bg-success-soft text-success"
      : status === "Ditolak"
        ? "bg-danger-soft text-danger"
        : "bg-warning-soft text-warning-ink";
  return <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${gaya}`}>{status}</span>;
}
