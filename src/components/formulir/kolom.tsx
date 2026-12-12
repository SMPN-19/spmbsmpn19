"use client";

import { Check, ChevronDown, CircleAlert } from "lucide-react";
import { alamatSiswa, daftar, kolomWajib, kunciSalin, labelOpsi, nilaiKolom, teks, type Kolom, type Nilai } from "@/lib/formulir/skema";

export const ID_DAFTAR_KOTA = "daftar-kota";

const lebarKelas: Record<number, string> = {
  1: "col-span-3 sm:col-span-1",
  2: "col-span-6 sm:col-span-2",
  3: "col-span-6 sm:col-span-3",
  4: "col-span-6 sm:col-span-4",
  6: "col-span-6",
};

export const kelasMasukan = (galat: boolean) =>
  `block w-full rounded-[var(--radius-control)] border px-3.5 text-[15px] text-ink placeholder:text-ink-3 transition-colors outline-none ` +
  `focus:border-primary focus:ring-3 focus:ring-primary/15 disabled:bg-canvas disabled:text-ink-2 ` +
  (galat ? "border-danger bg-danger-soft" : "border-line bg-surface hover:border-ink-3/60");

/** Sisipkan garis miring otomatis: 17082014 → 17/08/2014 */
function topengTanggal(s: string) {
  const d = s.replace(/\D/g, "").slice(0, 8);
  if (d.length <= 2) return d;
  if (d.length <= 4) return `${d.slice(0, 2)}/${d.slice(2)}`;
  return `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}`;
}

type Props = {
  kolom: Kolom;
  nilai: Nilai;
  galat?: string;
  catatan?: string;
  ubah: (nama: string, isi: string | string[]) => void;
  tinggalkan: (nama: string) => void;
};

export function KolomIsian({ kolom: k, nilai: v, galat, catatan, ubah, tinggalkan }: Props) {
  const id = `f-${k.nama}`;
  const idPesan = `${id}-pesan`;
  const wajib = kolomWajib(k, v);
  const adaGalat = !!galat;
  const disalin = k.salinAlamat && teks(v, kunciSalin(k.nama)) === "1";

  const label = (
    <span className="mb-1.5 flex items-baseline gap-1 text-sm font-medium text-ink">
      {k.label}
      {wajib ? <span className="text-danger" aria-hidden>*</span> : <span className="text-xs font-normal text-ink-3">(opsional)</span>}
    </span>
  );

  const pesan = (
    <>
      {galat ? (
        <p id={idPesan} className="mt-1.5 flex items-start gap-1.5 text-[13px] leading-5 text-danger" role="alert">
          <CircleAlert size={15} className="mt-0.5 shrink-0" /> {galat}
        </p>
      ) : catatan ? (
        <p id={idPesan} className="mt-1.5 flex items-start gap-1.5 text-[13px] leading-5 text-success">
          <Check size={15} className="mt-0.5 shrink-0" /> {catatan}
        </p>
      ) : k.petunjuk ? (
        <p id={idPesan} className="mt-1.5 text-[13px] leading-5 text-ink-2">{k.petunjuk}</p>
      ) : null}
    </>
  );

  const aria = {
    "aria-invalid": adaGalat || undefined,
    "aria-describedby": galat || catatan || k.petunjuk ? idPesan : undefined,
    "aria-required": wajib || undefined,
  };

  if (k.jenis === "radio" || k.jenis === "centang") {
    const terpilih = k.jenis === "centang" ? daftar(v, k.nama) : [teks(v, k.nama)];
    const ganti = (nilai: string) => {
      if (k.jenis === "radio") ubah(k.nama, nilai);
      else ubah(k.nama, terpilih.includes(nilai) ? terpilih.filter((x) => x !== nilai) : [...terpilih, nilai]);
    };
    return (
      <fieldset className={lebarKelas[k.lebar ?? 6]} data-kolom={k.nama} {...aria}>
        <legend className="contents">{label}</legend>
        <div className={`flex flex-wrap gap-2 ${adaGalat ? "rounded-[var(--radius-control)] bg-danger-soft p-2 ring-1 ring-danger" : ""}`}>
          {(k.opsi ?? []).map((o) => {
            const [nilai, teksOpsi] = labelOpsi(o);
            const aktif = terpilih.includes(nilai);
            return (
              <label
                key={nilai}
                className={`flex min-h-11 cursor-pointer items-center gap-2.5 rounded-[var(--radius-control)] border px-3.5 py-2 text-[15px] transition-colors select-none ${
                  aktif ? "border-primary bg-primary-soft text-primary" : "border-line bg-surface text-ink hover:border-primary/40"
                } has-focus-visible:ring-3 has-focus-visible:ring-primary/25`}
              >
                <input
                  type={k.jenis === "radio" ? "radio" : "checkbox"}
                  name={k.nama}
                  value={nilai}
                  checked={aktif}
                  onChange={() => ganti(nilai)}
                  onBlur={() => tinggalkan(k.nama)}
                  className="sr-only"
                />
                <span
                  aria-hidden
                  className={`flex h-[18px] w-[18px] shrink-0 items-center justify-center border ${
                    k.jenis === "radio" ? "rounded-full" : "rounded-[4px]"
                  } ${aktif ? "border-primary bg-primary text-white" : "border-ink-3/70 bg-surface"}`}
                >
                  {aktif && (k.jenis === "radio" ? <span className="h-1.5 w-1.5 rounded-full bg-white" /> : <Check size={13} strokeWidth={3} />)}
                </span>
                {teksOpsi}
              </label>
            );
          })}
        </div>
        {pesan}
      </fieldset>
    );
  }

  const isi = disalin ? nilaiKolom(k, v) : teks(v, k.nama);
  const umum = {
    id,
    name: k.nama,
    value: isi,
    placeholder: k.placeholder,
    disabled: disalin,
    onBlur: () => tinggalkan(k.nama),
    ...aria,
  };

  let masukan;
  if (k.jenis === "pilihan") {
    masukan = (
      <div className="relative">
        <select {...umum} onChange={(e) => ubah(k.nama, e.target.value)} className={`${kelasMasukan(adaGalat)} h-11 appearance-none pr-10 ${isi ? "" : "text-ink-3"}`}>
          <option value="">Pilih…</option>
          {(k.opsi ?? []).map((o) => {
            const [nilai, teksOpsi] = labelOpsi(o);
            return (
              <option key={nilai} value={nilai} className="text-ink">
                {teksOpsi}
              </option>
            );
          })}
        </select>
        <ChevronDown size={18} aria-hidden className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-ink-2" />
      </div>
    );
  } else if (k.jenis === "area") {
    masukan = (
      <textarea {...umum} rows={3} maxLength={500} onChange={(e) => ubah(k.nama, e.target.value)} className={`${kelasMasukan(adaGalat)} py-2.5 leading-6`} />
    );
  } else {
    const jenisInput: Record<string, { type: string; inputMode?: "numeric" | "decimal" | "tel" | "email" | "url" | "text"; autoComplete?: string }> = {
      teks: { type: "text" },
      kota: { type: "text", autoComplete: "off" },
      angka: { type: "text", inputMode: "numeric", autoComplete: "off" },
      bilangan: { type: "text", inputMode: "decimal", autoComplete: "off" },
      tanggal: { type: "text", inputMode: "numeric", autoComplete: "off" },
      hp: { type: "tel", inputMode: "tel", autoComplete: "tel" },
      email: { type: "email", inputMode: "email", autoComplete: "email" },
      url: { type: "url", inputMode: "url", autoComplete: "off" },
    };
    const j = jenisInput[k.jenis] ?? { type: "text" };
    masukan = (
      <input
        {...umum}
        type={j.type}
        inputMode={j.inputMode}
        autoComplete={j.autoComplete}
        list={k.jenis === "kota" ? ID_DAFTAR_KOTA : undefined}
        maxLength={k.jenis === "tanggal" ? 10 : k.maks ?? 200}
        placeholder={k.jenis === "tanggal" ? "dd/mm/yyyy" : k.placeholder}
        onChange={(e) => {
          let s = e.target.value;
          if (k.jenis === "angka") s = s.replace(/\D/g, "");
          if (k.jenis === "bilangan") s = s.replace(/[^\d.,]/g, "");
          if (k.jenis === "tanggal") s = topengTanggal(s);
          if (k.jenis === "hp") s = s.replace(/[^\d+\s-]/g, "");
          ubah(k.nama, s);
        }}
        className={`${kelasMasukan(adaGalat)} h-11 ${k.kapital ? "uppercase placeholder:normal-case" : ""} ${
          k.jenis === "angka" || k.jenis === "tanggal" ? "tabular-nums tracking-wide" : ""
        }`}
      />
    );
  }

  return (
    <div className={lebarKelas[k.lebar ?? 6]} data-kolom={k.nama}>
      <label htmlFor={id}>{label}</label>
      {k.salinAlamat && (
        <label className="mb-2 flex w-fit cursor-pointer items-center gap-2 text-sm text-ink-2">
          <input
            type="checkbox"
            className="h-4 w-4 accent-primary"
            checked={!!disalin}
            onChange={(e) => ubah(kunciSalin(k.nama), e.target.checked ? "1" : "")}
          />
          Sama dengan alamat calon murid
          {disalin && !alamatSiswa(v) && <span className="text-warning-ink">(isi dulu langkah Domisili)</span>}
        </label>
      )}
      {masukan}
      {k.maks && k.jenis === "angka" && k.maks >= 8 && !galat && isi.length > 0 && isi.length < k.maks && (
        <p className="mt-1 text-xs text-ink-3 tabular-nums">{isi.length}/{k.maks} digit</p>
      )}
      {pesan}
    </div>
  );
}
