/** Lambang sekolah sementara (biru–emas, sama dengan ikon aplikasi lama).
 *  Ganti dengan logo resmi sekolah bila file aslinya sudah tersedia. */
export function Lambang({ ukuran = 36 }: { ukuran?: number }) {
  return (
    <svg width={ukuran} height={ukuran} viewBox="0 0 40 40" aria-hidden="true" className="shrink-0">
      <rect width="40" height="40" rx="9" fill="#0B5FEF" />
      <rect x="3" y="3" width="34" height="34" rx="7" fill="none" stroke="#F2B705" strokeWidth="1.6" />
      <text x="20" y="13.2" textAnchor="middle" fontSize="6" fontWeight="700" fill="#fff" fontFamily="inherit" letterSpacing="0.4">
        SMPN
      </text>
      <text x="20" y="28.8" textAnchor="middle" fontSize="15" fontWeight="800" fill="#F2B705" fontFamily="inherit">
        19
      </text>
      <text x="20" y="34.6" textAnchor="middle" fontSize="3.9" fontWeight="700" fill="#fff" fontFamily="inherit" letterSpacing="0.3">
        MAKASSAR
      </text>
    </svg>
  );
}

export function Merek() {
  return (
    <span className="flex items-center gap-2.5">
      <Lambang />
      <span className="leading-tight">
        <span className="block text-[15px] font-semibold text-ink">SPMB SMPN 19</span>
        <span className="block text-xs text-ink-2">Kota Makassar</span>
      </span>
    </span>
  );
}
