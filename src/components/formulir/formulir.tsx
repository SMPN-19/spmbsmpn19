"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, CircleAlert, LoaderCircle, Pencil, RotateCcw, Save, Send } from "lucide-react";
import { DAFTAR_KOTA } from "@/lib/formulir/kota";
import { kotaResmi } from "@/lib/formulir/periksa";
import {
  LANGKAH,
  daftar,
  kolomTampil,
  keDataKirim,
  labelKolom,
  labelOpsi,
  langkahDariKolom,
  nilaiKolom,
  periksaLangkah,
  teks,
  type Kolom,
  type Nilai,
} from "@/lib/formulir/skema";
import { DOKUMEN, type JenisDokumen } from "@/lib/dokumen";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { kelasTombol } from "@/components/ui";
import { ID_DAFTAR_KOTA, KolomIsian } from "./kolom";
import { PilihDokumen, type Berkas } from "./pilih-dokumen";
import { LayarBerhasil, type HasilDaftar } from "./berhasil";

const KUNCI_DRAF = "spmb19-draf-v1";
const L_DOKUMEN = LANGKAH.length;
const L_PERIKSA = LANGKAH.length + 1;
const JUDUL_LANGKAH = [...LANGKAH.map((l) => l.ringkas), "Dokumen", "Periksa & kirim"];

type StatusCek = "cek" | "ada" | "aman" | undefined;

type Draf = { v: Nilai; langkah: number; maks: number; waktu: string };

function bacaDraf(): Draf | null {
  try {
    const s = localStorage.getItem(KUNCI_DRAF);
    if (!s) return null;
    const d = JSON.parse(s) as Draf;
    return d && typeof d.v === "object" ? d : null;
  } catch {
    return null;
  }
}

function tulisDraf(d: Draf | null) {
  try {
    if (d) localStorage.setItem(KUNCI_DRAF, JSON.stringify(d));
    else localStorage.removeItem(KUNCI_DRAF);
  } catch {
    /* penyimpanan browser tidak tersedia */
  }
}

export function Formulir({ jalur, tahunAjaran, unggahAktif }: { jalur: string[]; tahunAjaran: string; unggahAktif: boolean }) {
  const [v, setV] = useState<Nilai>({});
  const [langkah, setLangkah] = useState(0);
  const [maks, setMaks] = useState(0);
  const [disentuh, setDisentuh] = useState<Set<string>>(new Set());
  const [dicoba, setDicoba] = useState<Set<number>>(new Set());
  const [galatServer, setGalatServer] = useState<Record<string, string>>({});
  const [cek, setCek] = useState<{ nisn?: StatusCek; nik?: StatusCek }>({});
  const [berkas, setBerkas] = useState<Berkas>({});
  const [galatBerkas, setGalatBerkas] = useState<Partial<Record<JenisDokumen, string>>>({});
  const [setuju, setSetuju] = useState(false);
  const [mengirim, setMengirim] = useState(false);
  const [galatKirim, setGalatKirim] = useState<string | null>(null);
  const [hasil, setHasil] = useState<HasilDaftar | null>(null);
  const [draf, setDraf] = useState<{ dipulihkan: boolean; waktu?: string; tersimpan?: boolean }>({ dipulihkan: false });
  const siap = useRef(false);
  const atas = useRef<HTMLDivElement>(null);

  // Pulihkan draf
  useEffect(() => {
    const d = bacaDraf();
    if (d && Object.keys(d.v).length > 0) {
      setV(d.v);
      setLangkah(Math.min(d.langkah, L_DOKUMEN));
      setMaks(Math.min(d.maks, L_DOKUMEN));
      setDraf({ dipulihkan: true, waktu: d.waktu });
    }
    siap.current = true;
  }, []);

  // Simpan draf otomatis
  useEffect(() => {
    if (!siap.current || hasil) return;
    const t = setTimeout(() => {
      if (Object.keys(v).length === 0) return;
      tulisDraf({ v, langkah: Math.min(langkah, L_DOKUMEN), maks: Math.min(maks, L_DOKUMEN), waktu: new Date().toISOString() });
      setDraf((d) => ({ ...d, tersimpan: true }));
    }, 600);
    return () => clearTimeout(t);
  }, [v, langkah, maks, hasil]);

  // Cek NISN / NIK sudah terdaftar
  const nisn = teks(v, "nisn");
  const nik = teks(v, "nik");
  useEffect(() => {
    const db = supabaseBrowser();
    const nisnPas = /^\d{10}$/.test(nisn);
    const nikPas = /^\d{16}$/.test(nik);
    if (!db || (!nisnPas && !nikPas)) {
      setCek({});
      return;
    }
    setCek({ nisn: nisnPas ? "cek" : undefined, nik: nikPas ? "cek" : undefined });
    let batal = false;
    const t = setTimeout(async () => {
      const { data, error } = await db.rpc("cek_terdaftar", { p_nisn: nisnPas ? nisn : null, p_nik: nikPas ? nik : null });
      if (batal) return;
      if (error || !data) return setCek({});
      const d = data as { nisn: boolean; nik: boolean };
      setCek({ nisn: nisnPas ? (d.nisn ? "ada" : "aman") : undefined, nik: nikPas ? (d.nik ? "ada" : "aman") : undefined });
    }, 450);
    return () => {
      batal = true;
      clearTimeout(t);
    };
  }, [nisn, nik]);

  const ubah = useCallback((nama: string, isi: string | string[]) => {
    setV((lama) => ({ ...lama, [nama]: isi }));
    setGalatServer((g) => {
      if (!(nama in g)) return g;
      const { [nama]: _, ...sisa } = g;
      void _;
      return sisa;
    });
  }, []);

  const tinggalkan = useCallback((nama: string) => {
    setDisentuh((s) => (s.has(nama) ? s : new Set(s).add(nama)));
    // Samakan penulisan nama kab./kota dengan daftar resmi
    if (nama === "tempat_lahir" || nama === "asal_daerah" || nama === "kota")
      setV((lama) => {
        const resmi = kotaResmi(teks(lama, nama));
        return resmi && resmi !== teks(lama, nama) ? { ...lama, [nama]: resmi } : lama;
      });
    // Rapikan RT/RW menjadi 3 digit
    if (nama === "rt" || nama === "rw")
      setV((lama) => {
        const s = teks(lama, nama);
        return /^\d{1,2}$/.test(s) ? { ...lama, [nama]: s.padStart(3, "0") } : lama;
      });
  }, []);

  const galatCek = useMemo(() => {
    const g: Record<string, string> = {};
    if (cek.nisn === "ada") g.nisn = `NISN ini sudah terdaftar pada TA ${tahunAjaran}. Untuk melihat status, buka menu Cek Hasil.`;
    if (cek.nik === "ada") g.nik = `NIK ini sudah terdaftar pada TA ${tahunAjaran}. Hubungi panitia bila ada kekeliruan.`;
    return g;
  }, [cek, tahunAjaran]);

  const galatPerLangkah = useMemo(
    () => LANGKAH.map((l) => ({ ...periksaLangkah(l, v), ...(l.id === "biodata" ? galatCek : {}) })),
    [v, galatCek],
  );

  const dokumenTampil = useMemo(
    () => DOKUMEN.filter((d) => d.jenis !== "abk" || teks(v, "abk_ada") === "ya"),
    [v],
  );

  const galatDokumen = useMemo(() => {
    const g: Partial<Record<JenisDokumen, string>> = { ...galatBerkas };
    if (unggahAktif) for (const d of dokumenTampil) if (d.wajib && !berkas[d.jenis] && !g[d.jenis]) g[d.jenis] = "Wajib diunggah.";
    return g;
  }, [berkas, galatBerkas, dokumenTampil, unggahAktif]);

  function galatTampil(i: number, nama: string) {
    const g = galatServer[nama] ?? galatPerLangkah[i]?.[nama];
    if (!g) return undefined;
    if (galatServer[nama] || galatCek[nama] || dicoba.has(i) || disentuh.has(nama)) return g;
    return undefined;
  }

  function langkahBermasalah(i: number) {
    if (i < L_DOKUMEN) return Object.keys(galatPerLangkah[i]).length > 0 || LANGKAH[i].bagian.some((b) => b.kolom.some((k) => galatServer[k.nama]));
    if (i === L_DOKUMEN) return Object.keys(galatDokumen).length > 0;
    return false;
  }

  function gulirKeAtas() {
    requestAnimationFrame(() => atas.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  function fokusGalatPertama() {
    requestAnimationFrame(() => {
      const el = document.querySelector<HTMLElement>('[aria-invalid="true"], [data-kolom] [role="alert"]');
      const wadah = el?.closest<HTMLElement>("[data-kolom]") ?? el;
      wadah?.scrollIntoView({ behavior: "smooth", block: "center" });
      const masukan = wadah?.querySelector<HTMLElement>("input:not([type=hidden]):not([disabled]), select, textarea");
      masukan?.focus({ preventScroll: true });
    });
  }

  function keLangkah(i: number) {
    setLangkah(i);
    setMaks((m) => Math.max(m, i));
    gulirKeAtas();
  }

  function lanjut() {
    if (langkahBermasalah(langkah)) {
      setDicoba((s) => new Set(s).add(langkah));
      fokusGalatPertama();
      return;
    }
    keLangkah(langkah + 1);
  }

  function mulaiUlang() {
    if (!window.confirm("Hapus semua isian dan mulai dari awal?")) return;
    tulisDraf(null);
    setV({});
    setBerkas({});
    setGalatBerkas({});
    setDisentuh(new Set());
    setDicoba(new Set());
    setGalatServer({});
    setLangkah(0);
    setMaks(0);
    setSetuju(false);
    setDraf({ dipulihkan: false });
    gulirKeAtas();
  }

  async function kirim() {
    setGalatKirim(null);
    const salah = [...LANGKAH.keys(), L_DOKUMEN].find((i) => langkahBermasalah(i));
    if (salah !== undefined) {
      setDicoba((s) => new Set(s).add(salah));
      keLangkah(salah);
      setTimeout(fokusGalatPertama, 350);
      return;
    }
    if (!setuju) {
      setGalatKirim("Centang pernyataan kebenaran data terlebih dahulu.");
      return;
    }
    const db = supabaseBrowser();
    if (!db) {
      setGalatKirim("Layanan belum dikonfigurasi. Hubungi panitia.");
      return;
    }
    setMengirim(true);
    try {
      const { data, error } = await db.rpc("daftar_pendaftar", { p: keDataKirim(v) });
      if (error) throw error;
      const d = data as { ok: boolean; kode?: string; pesan?: string; kolom?: string[]; no_pendaftaran?: string; waktu_daftar?: string };
      if (d.ok && d.no_pendaftaran) {
        tulisDraf(null);
        setHasil({
          no: d.no_pendaftaran,
          waktu: d.waktu_daftar ?? new Date().toISOString(),
          nama: teks(v, "nama").toUpperCase(),
          nisn: teks(v, "nisn"),
          jalur: teks(v, "jalur_pendaftaran"),
          tanggalLahir: teks(v, "tanggal_lahir"),
          sekolahAsal: teks(v, "sd_nama"),
        });
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      if (d.kode === "TIDAK_VALID" && d.kolom?.length) {
        const g: Record<string, string> = {};
        for (const k of d.kolom) g[k] = "Wajib diisi.";
        setGalatServer(g);
        const i = Math.min(...d.kolom.map(langkahDariKolom).filter((x) => x >= 0));
        setGalatKirim(`${d.pesan} (${d.kolom.map(labelKolom).join(", ")})`);
        if (Number.isFinite(i)) {
          keLangkah(i);
          setTimeout(fokusGalatPertama, 350);
        }
        return;
      }
      setGalatKirim(d.pesan ?? "Pendaftaran belum berhasil. Coba lagi.");
    } catch {
      setGalatKirim("Koneksi terputus atau server sedang sibuk. Periksa internet Anda, lalu tekan Kirim lagi. Isian Anda tetap tersimpan.");
    } finally {
      setMengirim(false);
    }
  }

  if (hasil) return <LayarBerhasil hasil={hasil} berkas={berkas} dokumen={dokumenTampil} unggahAktif={unggahAktif} />;

  const opsiKhusus: Record<string, string[]> = { jalur_pendaftaran: jalur };
  const persen = Math.round((langkah / (JUDUL_LANGKAH.length - 1)) * 100);
  const langkahIni = langkah < L_DOKUMEN ? LANGKAH[langkah] : null;

  return (
    <div ref={atas} className="scroll-mt-24 grid gap-8 lg:grid-cols-[240px_1fr]">
      <datalist id={ID_DAFTAR_KOTA}>
        {DAFTAR_KOTA.map((k) => (
          <option key={k} value={k} />
        ))}
      </datalist>

      {/* Daftar langkah */}
      <aside className="hidden lg:block">
        <nav aria-label="Langkah pengisian" className="sticky top-24">
          <ol className="space-y-1">
            {JUDUL_LANGKAH.map((judul, i) => {
              const aktif = i === langkah;
              const boleh = i <= maks;
              const masalah = i < langkah || (i <= maks && dicoba.has(i)) ? langkahBermasalah(i) : false;
              const selesai = i < maks && !masalah && i !== langkah;
              return (
                <li key={judul}>
                  <button
                    type="button"
                    disabled={!boleh}
                    onClick={() => keLangkah(i)}
                    aria-current={aktif ? "step" : undefined}
                    className={`flex w-full items-center gap-3 rounded-[var(--radius-control)] px-3 py-2.5 text-left text-sm transition-colors ${
                      aktif ? "bg-primary-soft font-semibold text-primary" : boleh ? "text-ink hover:bg-canvas" : "text-ink-3"
                    }`}
                  >
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold tabular-nums ${
                        masalah ? "bg-danger text-white" : selesai ? "bg-success text-white" : aktif ? "bg-primary text-white" : "border border-line bg-surface text-ink-2"
                      }`}
                    >
                      {masalah ? "!" : selesai ? <Check size={14} strokeWidth={3} /> : i + 1}
                    </span>
                    {judul}
                  </button>
                </li>
              );
            })}
          </ol>
          <div className="mt-6 border-t border-line pt-4 text-xs leading-5 text-ink-2">
            <p className="flex items-center gap-1.5">
              <Save size={14} /> {draf.tersimpan ? "Isian tersimpan otomatis di perangkat ini." : "Isian akan tersimpan otomatis di perangkat ini."}
            </p>
            {Object.keys(v).length > 0 && (
              <button type="button" onClick={mulaiUlang} className="mt-2 inline-flex items-center gap-1.5 font-medium text-ink-2 hover:text-danger">
                <RotateCcw size={14} /> Mulai dari awal
              </button>
            )}
          </div>
        </nav>
      </aside>

      <div className="min-w-0">
        {/* Kemajuan (HP) */}
        <div className="mb-6 lg:hidden">
          <div className="flex items-baseline justify-between text-sm">
            <p className="font-semibold text-ink">
              Langkah {langkah + 1} dari {JUDUL_LANGKAH.length}
            </p>
            <p className="text-ink-2">{JUDUL_LANGKAH[langkah]}</p>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line" role="progressbar" aria-valuenow={persen} aria-valuemin={0} aria-valuemax={100}>
            <div className="h-full rounded-full bg-primary transition-[width] duration-300" style={{ width: `${Math.max(persen, 4)}%` }} />
          </div>
        </div>

        {draf.dipulihkan && langkah === Math.min(maks, L_DOKUMEN) && (
          <div className="mb-6 flex flex-col gap-3 rounded-[var(--radius-card)] border border-primary/20 bg-primary-soft p-4 text-sm text-ink sm:flex-row sm:items-center sm:justify-between">
            <p>
              Melanjutkan isian yang tersimpan
              {draf.waktu ? ` (${new Date(draf.waktu).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })})` : ""}.
            </p>
            <button type="button" onClick={mulaiUlang} className={kelasTombol("outline", "sm")}>
              <RotateCcw size={15} /> Mulai dari awal
            </button>
          </div>
        )}

        <section className="rounded-[var(--radius-card)] border border-line bg-surface p-5 sm:p-8">
          <header className="mb-6 border-b border-line pb-5">
            <p className="text-sm font-semibold text-primary">Langkah {langkah + 1}</p>
            <h2 className="mt-1 text-xl font-semibold text-ink sm:text-2xl">
              {langkahIni ? langkahIni.judul : langkah === L_DOKUMEN ? "Unggah dokumen" : "Periksa & kirim"}
            </h2>
            <p className="mt-1.5 text-[15px] leading-6 text-ink-2">
              {langkahIni
                ? langkahIni.deskripsi
                : langkah === L_DOKUMEN
                  ? "Foto dokumen dengan cahaya cukup, tidak buram, dan seluruh bagian terlihat."
                  : "Periksa kembali seluruh isian. Setelah dikirim, perubahan data hanya dapat dilakukan oleh panitia."}
            </p>
          </header>

          {langkahIni &&
            langkahIni.bagian.map((b, bi) => {
              if (b.tampil && !b.tampil(v)) return null;
              const kolom = b.kolom.filter((k) => kolomTampil(k, v, b));
              if (kolom.length === 0) return null;
              return (
                <fieldset key={bi} className={`min-w-0 ${bi > 0 ? "mt-8 border-t border-line pt-6" : ""}`}>
                  {b.judul && <legend className="float-left mb-0 w-full text-base font-semibold text-ink">{b.judul}</legend>}
                  {b.deskripsi && <p className="clear-both pt-1 text-sm leading-6 text-ink-2">{b.deskripsi}</p>}
                  <div className={`clear-both grid grid-cols-6 gap-x-4 gap-y-5 ${b.judul || b.deskripsi ? "mt-4" : ""}`}>
                    {kolom.map((k) => {
                      const kk: Kolom = opsiKhusus[k.nama]?.length ? { ...k, opsi: opsiKhusus[k.nama] } : k;
                      const status = k.nama === "nisn" || k.nama === "nik" ? cek[k.nama] : undefined;
                      return (
                        <KolomIsian
                          key={k.nama}
                          kolom={kk}
                          nilai={v}
                          galat={galatTampil(langkah, k.nama)}
                          catatan={status === "aman" ? `${k.label.split(" ")[0]} belum terdaftar — dapat digunakan.` : status === "cek" ? undefined : undefined}
                          ubah={ubah}
                          tinggalkan={tinggalkan}
                        />
                      );
                    })}
                  </div>
                </fieldset>
              );
            })}

          {langkah === L_DOKUMEN && (
            <PilihDokumen
              daftar={dokumenTampil}
              berkas={berkas}
              aktif={unggahAktif}
              galat={dicoba.has(L_DOKUMEN) ? galatDokumen : galatBerkas}
              ubah={(jenis, f, g) => {
                setBerkas((b) => {
                  const baru = { ...b };
                  if (f) baru[jenis] = f;
                  else delete baru[jenis];
                  return baru;
                });
                setGalatBerkas((x) => {
                  const baru = { ...x };
                  if (g) baru[jenis] = g;
                  else delete baru[jenis];
                  return baru;
                });
              }}
            />
          )}

          {langkah === L_PERIKSA && (
            <Ringkasan v={v} jalur={jalur} berkas={berkas} dokumen={dokumenTampil} unggahAktif={unggahAktif} ubahLangkah={keLangkah} />
          )}

          {langkah === L_PERIKSA && (
            <div className="mt-8 space-y-4 border-t border-line pt-6">
              <label className="flex cursor-pointer items-start gap-3 text-[15px] leading-6 text-ink">
                <input type="checkbox" className="mt-1 h-[18px] w-[18px] shrink-0 accent-primary" checked={setuju} onChange={(e) => setSetuju(e.target.checked)} />
                <span>
                  Saya menyatakan data yang saya isi <strong>benar dan sesuai dokumen asli</strong>. Saya bersedia pendaftaran
                  dibatalkan bila di kemudian hari ditemukan data yang tidak benar.
                </span>
              </label>
              {galatKirim && (
                <p className="flex items-start gap-2 rounded-[var(--radius-control)] border border-danger/30 bg-danger-soft p-3 text-sm leading-6 text-danger" role="alert">
                  <CircleAlert size={18} className="mt-0.5 shrink-0" /> {galatKirim}
                </p>
              )}
            </div>
          )}

          {/* Navigasi */}
          <div className="mt-8 flex items-center justify-between gap-3 border-t border-line pt-6">
            {langkah > 0 ? (
              <button type="button" onClick={() => keLangkah(langkah - 1)} className={kelasTombol("outline")}>
                <ArrowLeft size={18} /> Kembali
              </button>
            ) : (
              <span />
            )}
            {langkah < L_PERIKSA ? (
              <button type="button" onClick={lanjut} className={kelasTombol("primary")}>
                Lanjut <ArrowRight size={18} />
              </button>
            ) : (
              <button type="button" onClick={kirim} disabled={mengirim} className={kelasTombol("success")}>
                {mengirim ? <LoaderCircle size={18} className="animate-spin" /> : <Send size={18} />}
                {mengirim ? "Mengirim…" : "Kirim pendaftaran"}
              </button>
            )}
          </div>
        </section>

        <p className="mt-4 text-center text-xs text-ink-3 lg:hidden">
          {draf.tersimpan ? "Isian tersimpan otomatis di perangkat ini." : "Isian akan tersimpan otomatis di perangkat ini."}
          {Object.keys(v).length > 0 && (
            <>
              {" · "}
              <button type="button" onClick={mulaiUlang} className="font-medium underline underline-offset-2">
                Mulai dari awal
              </button>
            </>
          )}
        </p>
      </div>
    </div>
  );
}

/* ----------------------------------------------------------------------------- */

function tampilNilai(k: Kolom, v: Nilai): string {
  if (k.jenis === "centang") return daftar(v, k.nama).join(", ");
  const s = nilaiKolom(k, v).trim();
  if (!s) return "";
  if (k.opsi) {
    const o = k.opsi.map(labelOpsi).find(([n]) => n === s);
    if (o) return o[1];
  }
  if (k.kapital) return s.toUpperCase();
  return s;
}

function Ringkasan({
  v,
  jalur,
  berkas,
  dokumen,
  unggahAktif,
  ubahLangkah,
}: {
  v: Nilai;
  jalur: string[];
  berkas: Berkas;
  dokumen: typeof DOKUMEN;
  unggahAktif: boolean;
  ubahLangkah: (i: number) => void;
}) {
  void jalur;
  return (
    <div className="space-y-5">
      {LANGKAH.map((l, i) => {
        const baris = l.bagian.flatMap((b) =>
          b.kolom
            .filter((k) => kolomTampil(k, v, b))
            .map((k) => ({ k, isi: tampilNilai(k, v), grup: b.judul }))
            .filter((x) => x.isi),
        );
        return (
          <section key={l.id} className="rounded-[var(--radius-card)] border border-line">
            <header className="flex items-center justify-between gap-3 border-b border-line bg-canvas px-4 py-3">
              <h3 className="text-[15px] font-semibold text-ink">{l.judul}</h3>
              <button type="button" onClick={() => ubahLangkah(i)} className={kelasTombol("ghost", "sm", "text-primary")}>
                <Pencil size={15} /> Ubah
              </button>
            </header>
            {baris.length === 0 ? (
              <p className="px-4 py-3 text-sm text-ink-3">Tidak ada isian.</p>
            ) : (
              <dl className="grid gap-x-6 px-4 py-2 sm:grid-cols-2">
                {baris.map(({ k, isi, grup }) => (
                  <div key={k.nama} className="border-b border-line/70 py-2.5 last:border-0 sm:[&:nth-last-child(2):nth-child(odd)]:border-0">
                    <dt className="text-xs text-ink-2">
                      {grup && /\d/.test(grup) ? `${grup} · ` : ""}
                      {k.label}
                    </dt>
                    <dd className="mt-0.5 text-[15px] break-words text-ink">{isi}</dd>
                  </div>
                ))}
              </dl>
            )}
          </section>
        );
      })}
      <section className="rounded-[var(--radius-card)] border border-line">
        <header className="flex items-center justify-between gap-3 border-b border-line bg-canvas px-4 py-3">
          <h3 className="text-[15px] font-semibold text-ink">Dokumen</h3>
          <button type="button" onClick={() => ubahLangkah(L_DOKUMEN)} className={kelasTombol("ghost", "sm", "text-primary")}>
            <Pencil size={15} /> Ubah
          </button>
        </header>
        {unggahAktif ? (
          <ul className="divide-y divide-line/70 px-4 py-1">
            {dokumen.map((d) => (
              <li key={d.jenis} className="flex items-center justify-between gap-3 py-2.5 text-[15px]">
                <span className="text-ink">{d.label}</span>
                {berkas[d.jenis] ? (
                  <span className="inline-flex items-center gap-1 text-sm font-medium text-success">
                    <Check size={15} /> Siap diunggah
                  </span>
                ) : (
                  <span className="text-sm text-ink-3">Tidak ada</span>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-4 py-3 text-sm text-ink-2">Dokumen dibawa saat verifikasi berkas di sekolah.</p>
        )}
      </section>
    </div>
  );
}
