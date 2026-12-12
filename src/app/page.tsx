import {
  ArrowRight,
  BadgeCheck,
  CalendarDays,
  ClipboardList,
  FileDown,
  FileSearch,
  FileText,
  House,
  IdCard,
  Image as IkonGambar,
  Megaphone,
  Phone,
  ScrollText,
  ShieldCheck,
  UserRoundCheck,
  UsersRound,
} from "lucide-react";
import { KerangkaPublik } from "@/components/kerangka";
import { Faq, type KelompokFaq } from "@/components/faq";
import { JudulBagian, Kontainer, TombolLink } from "@/components/ui";
import { formatTanggal, getInfoPublik, rapikanNama, type InfoPublik } from "@/lib/info-publik";

const angka = new Intl.NumberFormat("id-ID");

const LAYANAN = [
  {
    href: "/daftar",
    ikon: ClipboardList,
    judul: "Pendaftaran Online",
    teks: "Isi formulir data calon murid dan unggah dokumen persyaratan dari HP atau komputer.",
    aksi: "Daftar",
  },
  {
    href: "/cek",
    ikon: FileSearch,
    judul: "Cek Hasil Seleksi",
    teks: "Lihat status verifikasi berkas dan pengumuman hasil seleksi dengan NISN dan tanggal lahir.",
    aksi: "Cek hasil",
  },
  {
    href: "/bukti",
    ikon: FileDown,
    judul: "Unduh Bukti Pendaftaran",
    teks: "Unduh ulang bukti pendaftaran (PDF) untuk dibawa saat verifikasi berkas di sekolah.",
    aksi: "Unduh bukti",
  },
  {
    href: "/panitia",
    ikon: ShieldCheck,
    judul: "Portal Panitia",
    teks: "Khusus panitia: verifikasi berkas, penempatan kelas, pengumuman, dan laporan.",
    aksi: "Masuk",
  },
];

const ALUR = [
  { judul: "Siapkan dokumen", teks: "Foto KK, akta kelahiran, pas foto, dan foto rumah dalam format JPG, PNG, atau PDF." },
  { judul: "Isi formulir", teks: "Lengkapi data calon murid, orang tua/wali, domisili, dan riwayat sekolah." },
  { judul: "Unggah & simpan bukti", teks: "Unggah dokumen, lalu simpan nomor pendaftaran dan bukti pendaftaran (PDF)." },
  { judul: "Verifikasi berkas", teks: "Bawa bukti pendaftaran dan berkas asli ke sekolah untuk diperiksa panitia." },
  { judul: "Pengumuman", teks: "Cek hasil seleksi secara online, lalu lakukan daftar ulang sesuai jadwal." },
];

const KETERANGAN_JALUR: Record<string, string> = {
  Domisili: "Calon murid yang tinggal di dalam wilayah penerimaan yang ditetapkan pemerintah daerah.",
  Afirmasi: "Calon murid dari keluarga ekonomi tidak mampu dan calon murid penyandang disabilitas.",
  "Prestasi Akademik": "Calon murid dengan prestasi akademik, misalnya nilai rapor atau lomba akademik.",
  "Prestasi Non Akademik": "Calon murid dengan prestasi nonakademik, misalnya seni, olahraga, atau keagamaan.",
  Mutasi: "Calon murid yang pindah domisili karena tugas orang tua/wali, serta anak guru.",
};

const DOKUMEN = [
  { ikon: IdCard, judul: "Kartu Keluarga (KK)", teks: "Foto atau pindaian yang terbaca jelas.", wajib: true },
  { ikon: ScrollText, judul: "Akta Kelahiran", teks: "Foto atau pindaian halaman yang memuat nama dan tanggal lahir.", wajib: true },
  { ikon: UserRoundCheck, judul: "Pas Foto", teks: "Latar merah atau biru, wajah terlihat jelas, tanpa kacamata.", wajib: true },
  { ikon: House, judul: "Foto Rumah", teks: "Foto depan rumah yang menampilkan titik koordinat dan waktu pengambilan.", wajib: true },
  { ikon: FileText, judul: "Ijazah / SKL SD", teks: "Jika sudah ada. Boleh menyusul saat verifikasi berkas.", wajib: false },
  { ikon: BadgeCheck, judul: "KIP / KIS / KKS", teks: "Untuk pendaftar jalur afirmasi yang memilikinya.", wajib: false },
];

const FAQ: KelompokFaq[] = [
  {
    judul: "Pendaftaran",
    isi: [
      {
        t: "Bagaimana cara mendaftar?",
        j: "Buka menu Pendaftaran Online, isi formulir sampai selesai, lalu unggah dokumen persyaratan. Setelah berhasil, Anda mendapat nomor pendaftaran dan bukti pendaftaran (PDF). Simpan keduanya.",
      },
      {
        t: "Bisakah mendaftar memakai HP?",
        j: "Bisa. Seluruh halaman dirancang untuk HP. Pastikan sinyal stabil saat mengunggah dokumen.",
      },
      {
        t: "Apakah satu calon murid bisa mendaftar lebih dari sekali?",
        j: "Tidak. Sistem menolak NISN atau NIK yang sudah terdaftar pada tahun ajaran yang sama. Jika ada data yang salah, hubungi panitia untuk perbaikan.",
      },
      {
        t: "Saya salah mengisi data setelah mengirim formulir. Apa yang harus dilakukan?",
        j: "Jangan mendaftar ulang. Hubungi panitia dengan menyebutkan nomor pendaftaran; panitia dapat memperbaiki data Anda.",
      },
    ],
  },
  {
    judul: "Dokumen",
    isi: [
      {
        t: "Format dan ukuran file apa yang diterima?",
        j: "JPG, PNG, atau PDF, maksimal 5 MB per dokumen. Pastikan tulisan pada dokumen terbaca jelas dan tidak terpotong.",
      },
      {
        t: "Apa maksud foto rumah bertitik koordinat?",
        j: "Foto depan rumah yang memuat keterangan lokasi (titik koordinat) dan waktu pengambilan. Gunakan aplikasi kamera yang bisa menambahkan cap lokasi dan waktu, misalnya aplikasi kamera GPS di HP.",
      },
      {
        t: "Apakah berkas asli tetap perlu dibawa ke sekolah?",
        j: "Ya. Bawa bukti pendaftaran beserta berkas asli saat verifikasi. Panitia akan mencocokkan berkas dengan data yang Anda unggah.",
      },
    ],
  },
  {
    judul: "Pengumuman",
    isi: [
      {
        t: "Bagaimana cara melihat hasil seleksi?",
        j: "Buka menu Cek Hasil Seleksi, lalu masukkan NISN dan tanggal lahir calon murid.",
      },
      {
        t: "Bukti pendaftaran saya hilang. Bisakah diunduh lagi?",
        j: "Bisa. Buka menu Unduh Bukti Pendaftaran dan masukkan NISN serta tanggal lahir calon murid.",
      },
      {
        t: "Apa yang harus dilakukan jika dinyatakan diterima?",
        j: "Lakukan daftar ulang ke sekolah sesuai jadwal yang diumumkan panitia. Jadwal terbaru dapat dilihat di bagian Jadwal pada halaman ini.",
      },
    ],
  },
];

function PanelKuota({ info }: { info: InfoPublik }) {
  return (
    <div className="relative">
      <div aria-hidden className="pola-titik absolute -inset-4 rounded-2xl sm:-inset-8" />
      <div className="relative rounded-[var(--radius-card)] border border-line bg-surface p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-semibold text-ink">Rekap Pendaftaran</p>
          <span className="rounded-full bg-primary-soft px-2.5 py-1 text-xs font-semibold text-primary">
            TA {info.tahunAjaran}
          </span>
        </div>

        <dl className="mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-[var(--radius-control)] bg-canvas p-3.5">
            <dt className="flex items-center gap-1.5 text-xs font-medium text-ink-2">
              <UsersRound size={14} /> Pendaftar
            </dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums text-ink">{angka.format(info.totalPendaftar)}</dd>
          </div>
          <div className="rounded-[var(--radius-control)] bg-success-soft p-3.5">
            <dt className="flex items-center gap-1.5 text-xs font-medium text-success">
              <BadgeCheck size={14} /> Diterima
            </dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums text-ink">{angka.format(info.totalDiterima)}</dd>
          </div>
        </dl>

        <ul className="mt-5 space-y-4">
          {info.jalur.map((j) => {
            const persen = j.kuota > 0 ? Math.min(100, Math.round((j.diterima / j.kuota) * 100)) : 0;
            return (
              <li key={j.nama}>
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="font-medium text-ink">{j.nama}</span>
                  <span className="tabular-nums text-ink-2">
                    <span className="font-semibold text-ink">{j.diterima}</span> / {j.kuota} kursi
                  </span>
                </div>
                <div
                  className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-primary-soft"
                  role="progressbar"
                  aria-label={`Kursi terisi jalur ${j.nama}`}
                  aria-valuemin={0}
                  aria-valuemax={j.kuota}
                  aria-valuenow={j.diterima}
                >
                  <div className="h-full rounded-full bg-primary" style={{ width: `${persen}%` }} />
                </div>
                <p className="mt-1 text-xs text-ink-3 tabular-nums">{angka.format(j.pendaftar)} pendaftar</p>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

export default async function Beranda() {
  const info = await getInfoPublik();
  const buka = formatTanggal(info.tanggalBuka);
  const tutup = formatTanggal(info.tanggalTutup);

  return (
    <KerangkaPublik>
      {/* Hero */}
      <section className="overflow-hidden">
        <Kontainer className="grid items-center gap-12 py-12 sm:py-16 lg:grid-cols-[1.15fr_1fr] lg:gap-16 lg:py-20">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-line px-3 py-1 text-sm text-ink-2">
              <span className={`h-2 w-2 rounded-full ${info.dibuka ? "bg-success" : "bg-danger"}`} />
              {info.dibuka ? "Pendaftaran dibuka" : "Pendaftaran ditutup"} · TA {info.tahunAjaran}
            </p>
            <h1 className="mt-5 text-[30px] font-semibold leading-[38px] text-ink sm:text-[40px] sm:leading-[48px]">
              Sistem Penerimaan Murid Baru {rapikanNama(info.namaSekolah)}
            </h1>
            <p className="mt-4 max-w-xl text-lg leading-7 text-ink-2">
              Daftarkan calon murid secara online, pantau hasil verifikasi, dan unduh bukti pendaftaran — semuanya
              dari satu tempat.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              {info.dibuka ? (
                <TombolLink href="/daftar" varian="success">
                  Daftar Sekarang <ArrowRight size={18} />
                </TombolLink>
              ) : (
                <span className="inline-flex h-11 items-center justify-center rounded-[var(--radius-control)] bg-canvas px-5 text-[15px] font-semibold text-ink-3">
                  Pendaftaran ditutup
                </span>
              )}
              <TombolLink href="/cek" varian="outline">
                Cek Hasil Seleksi
              </TombolLink>
            </div>
            <p className="mt-4 text-sm text-ink-3">
              Sudah mendaftar?{" "}
              <a href="/bukti" className="font-medium text-primary underline-offset-2 hover:underline">
                Unduh ulang bukti pendaftaran
              </a>
            </p>
          </div>
          <PanelKuota info={info} />
        </Kontainer>
      </section>

      {/* Layanan */}
      <section className="border-y border-line bg-canvas py-14 sm:py-20">
        <Kontainer>
          <JudulBagian label="Layanan" judul="Apa yang ingin Anda lakukan?" />
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {LAYANAN.map(({ href, ikon: Ikon, judul, teks, aksi }) => (
              <a
                key={href}
                href={href}
                className="group flex flex-col rounded-[var(--radius-card)] border border-line bg-surface p-5 transition hover:border-primary/40 hover:shadow-[var(--shadow-card-hover)]"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-[var(--radius-control)] bg-primary-soft text-primary">
                  <Ikon size={22} strokeWidth={1.75} />
                </span>
                <h3 className="mt-4 text-lg font-semibold leading-7 text-ink">{judul}</h3>
                <p className="mt-1.5 flex-1 text-[15px] leading-6 text-ink-2">{teks}</p>
                <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
                  {aksi} <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" />
                </span>
              </a>
            ))}
          </div>
        </Kontainer>
      </section>

      {/* Alur */}
      <section id="alur" className="scroll-mt-20 py-14 sm:py-20">
        <Kontainer>
          <JudulBagian
            label="Alur Pendaftaran"
            judul="Lima langkah dari mendaftar sampai diterima"
            deskripsi="Ikuti urutan ini supaya pendaftaran berjalan lancar dan berkas tidak perlu diulang."
          />
          <ol className="mt-10 grid gap-6 lg:grid-cols-5 lg:gap-4">
            {ALUR.map((a, i) => (
              <li key={a.judul} className="relative flex gap-4 lg:flex-col lg:gap-0">
                {i < ALUR.length - 1 && (
                  <span
                    aria-hidden
                    className="absolute left-4 top-9 h-[calc(100%-12px)] w-px bg-line lg:left-10 lg:right-0 lg:top-4 lg:h-px lg:w-auto"
                  />
                )}
                <span className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-white ring-4 ring-surface">
                  {i + 1}
                </span>
                <div className="lg:mt-4 lg:pr-4">
                  <h3 className="text-base font-semibold text-ink">{a.judul}</h3>
                  <p className="mt-1 text-[15px] leading-6 text-ink-2">{a.teks}</p>
                </div>
              </li>
            ))}
          </ol>
        </Kontainer>
      </section>

      {/* Jalur */}
      <section id="jalur" className="scroll-mt-20 border-y border-line bg-canvas py-14 sm:py-20">
        <Kontainer>
          <JudulBagian
            label="Jalur Pendaftaran"
            judul="Pilih jalur yang sesuai dengan calon murid"
            deskripsi="Setiap calon murid hanya mendaftar melalui satu jalur. Kuota di bawah adalah jumlah kursi tiap jalur."
          />
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {info.jalur.map((j) => (
              <div key={j.nama} className="flex flex-col rounded-[var(--radius-card)] border border-line bg-surface p-5">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-lg font-semibold text-ink">{j.nama}</h3>
                  <span className="shrink-0 rounded-full bg-primary-soft px-2.5 py-1 text-xs font-semibold tabular-nums text-primary">
                    {j.kuota} kursi
                  </span>
                </div>
                <p className="mt-2 flex-1 text-[15px] leading-6 text-ink-2">
                  {KETERANGAN_JALUR[j.nama] ?? "Ketentuan jalur ini dapat ditanyakan kepada panitia."}
                </p>
              </div>
            ))}
            <div className="flex flex-col justify-center rounded-[var(--radius-card)] border border-dashed border-line p-5 text-[15px] leading-6 text-ink-2">
              Jalur mengikuti Peraturan Mendikdasmen Nomor 3 Tahun 2025 tentang Sistem Penerimaan Murid Baru. Ragu memilih
              jalur? Tanyakan kepada panitia sebelum mendaftar.
            </div>
          </div>
        </Kontainer>
      </section>

      {/* Dokumen */}
      <section id="dokumen" className="scroll-mt-20 py-14 sm:py-20">
        <Kontainer className="grid gap-10 lg:grid-cols-[1fr_1.6fr] lg:gap-16">
          <div>
            <JudulBagian
              label="Persiapan"
              judul="Dokumen yang perlu disiapkan"
              deskripsi="Foto atau pindai dokumen sebelum mulai mengisi formulir, supaya pendaftaran bisa selesai sekali jalan."
            />
            <div className="mt-6 flex gap-3 rounded-[var(--radius-card)] bg-primary-soft p-4 text-sm leading-6 text-ink">
              <IkonGambar size={20} className="mt-0.5 shrink-0 text-primary" />
              <p>
                Format <strong>JPG, PNG, atau PDF</strong>, maksimal <strong>5 MB</strong> per dokumen. Pastikan tulisan
                terbaca jelas dan tidak terpotong.
              </p>
            </div>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2">
            {DOKUMEN.map(({ ikon: Ikon, judul, teks, wajib }) => (
              <li key={judul} className="flex gap-3.5 rounded-[var(--radius-card)] border border-line p-4">
                <Ikon size={22} strokeWidth={1.75} className="mt-0.5 shrink-0 text-primary" />
                <div>
                  <p className="font-semibold text-ink">
                    {judul}{" "}
                    {wajib ? (
                      <span className="ml-1 rounded-full bg-danger-soft px-2 py-0.5 align-middle text-[11px] font-semibold text-danger">
                        Wajib
                      </span>
                    ) : (
                      <span className="ml-1 rounded-full bg-canvas px-2 py-0.5 align-middle text-[11px] font-semibold text-ink-2">
                        Jika ada
                      </span>
                    )}
                  </p>
                  <p className="mt-1 text-sm leading-6 text-ink-2">{teks}</p>
                </div>
              </li>
            ))}
          </ul>
        </Kontainer>
      </section>

      {/* Jadwal & kontak */}
      <section id="jadwal" className="scroll-mt-20 border-y border-line bg-canvas py-14 sm:py-20">
        <Kontainer>
          <JudulBagian label="Jadwal" judul="Jadwal dan kontak panitia" />
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            <div className="rounded-[var(--radius-card)] border border-line bg-surface p-5">
              <CalendarDays size={22} strokeWidth={1.75} className="text-primary" />
              <p className="mt-3 text-sm font-medium text-ink-2">Masa pendaftaran</p>
              <p className="mt-1 text-lg font-semibold text-ink">
                {buka && tutup ? `${buka} – ${tutup}` : buka ? `Mulai ${buka}` : tutup ? `Sampai ${tutup}` : "Akan diumumkan panitia"}
              </p>
            </div>
            <div className="rounded-[var(--radius-card)] border border-line bg-surface p-5">
              <Megaphone size={22} strokeWidth={1.75} className="text-primary" />
              <p className="mt-3 text-sm font-medium text-ink-2">Daftar ulang</p>
              <p className="mt-1 text-[15px] leading-6 text-ink">
                {info.jadwalDaftarUlang || "Jadwal daftar ulang akan diumumkan panitia."}
              </p>
            </div>
            <div className="rounded-[var(--radius-card)] border border-line bg-surface p-5">
              <Phone size={22} strokeWidth={1.75} className="text-primary" />
              <p className="mt-3 text-sm font-medium text-ink-2">Kontak panitia</p>
              <p className="mt-1 text-[15px] leading-6 text-ink">
                {info.kontakPanitia || "Silakan datang langsung ke sekretariat panitia di sekolah pada jam kerja."}
              </p>
            </div>
          </div>
        </Kontainer>
      </section>

      {/* FAQ */}
      <section id="faq" className="scroll-mt-20 py-14 sm:py-20">
        <Kontainer className="max-w-[880px]">
          <JudulBagian label="Tanya Jawab" judul="Pertanyaan yang sering diajukan" />
          <div className="mt-8">
            <Faq kelompok={FAQ} />
          </div>
        </Kontainer>
      </section>
    </KerangkaPublik>
  );
}
