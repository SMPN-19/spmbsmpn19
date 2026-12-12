"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";

export type KelompokFaq = { judul: string; isi: { t: string; j: string }[] };

export function Faq({ kelompok }: { kelompok: KelompokFaq[] }) {
  const [aktif, setAktif] = useState(0);

  return (
    <div>
      <div role="tablist" aria-label="Kelompok pertanyaan" className="flex gap-1 overflow-x-auto border-b border-line">
        {kelompok.map((k, i) => (
          <button
            key={k.judul}
            role="tab"
            type="button"
            aria-selected={aktif === i}
            aria-controls={`faq-panel-${i}`}
            id={`faq-tab-${i}`}
            onClick={() => setAktif(i)}
            className={`relative whitespace-nowrap px-3 py-3 text-sm font-semibold transition-colors ${
              aktif === i ? "text-ink" : "text-ink-2 hover:text-ink"
            }`}
          >
            {k.judul}
            {aktif === i && <span className="absolute inset-x-2 -bottom-px h-[3px] rounded-full bg-primary" />}
          </button>
        ))}
      </div>

      {kelompok.map((k, i) => (
        <div
          key={k.judul}
          role="tabpanel"
          id={`faq-panel-${i}`}
          aria-labelledby={`faq-tab-${i}`}
          hidden={aktif !== i}
          className="mt-6 space-y-3"
        >
          {k.isi.map((q) => (
            <details
              key={q.t}
              className="group rounded-[var(--radius-card)] border border-line bg-surface open:border-primary/30"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-[15px] font-semibold text-ink sm:text-base [&::-webkit-details-marker]:hidden">
                {q.t}
                <ChevronDown size={20} className="shrink-0 text-ink-2 transition-transform group-open:rotate-180" />
              </summary>
              <p className="px-5 pb-5 text-[15px] leading-7 text-ink-2">{q.j}</p>
            </details>
          ))}
        </div>
      ))}
    </div>
  );
}
