-- =====================================================================
-- SPMB SMPN 19 Makassar — skema awal database
-- =====================================================================
-- Prinsip akses:
--   * Publik (anon) TIDAK punya akses langsung ke tabel apa pun.
--     Pendaftaran, cek hasil, dan bukti PDF dilayani lewat server
--     (Vercel) yang memakai service_role.
--   * Panitia (authenticated) mengakses lewat RLS sesuai peran:
--       operator    → akses penuh
--       verifikator → baca + verifikasi (status, catatan, checklist)
--       kepsek      → baca saja
-- =====================================================================

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated, service_role;

-- ---------------------------------------------------------------------
-- Pengguna (panitia) — terhubung ke Supabase Auth
-- ---------------------------------------------------------------------
create table public.pengguna (
  id          uuid primary key references auth.users (id) on delete cascade,
  username    text not null unique check (username ~ '^[a-zA-Z0-9_.-]{4,}$'),
  nama        text,
  peran       text not null default 'verifikator'
              check (peran in ('operator', 'verifikator', 'kepsek')),
  aktif       boolean not null default true,
  created_at  timestamptz not null default now()
);

-- Peran pengguna yang sedang login (null jika bukan panitia aktif)
create or replace function private.peran_saya()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select p.peran
  from public.pengguna p
  where p.id = (select auth.uid()) and p.aktif
$$;
revoke all on function private.peran_saya() from public, anon;
grant execute on function private.peran_saya() to authenticated, service_role;

-- ---------------------------------------------------------------------
-- Pengaturan sekolah (satu baris, isi JSON)
-- ---------------------------------------------------------------------
create table public.pengaturan (
  id          smallint primary key default 1 check (id = 1),
  data        jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object'),
  updated_at  timestamptz not null default now(),
  updated_by  uuid references public.pengguna (id) on delete set null
);
create index pengaturan_updated_by_idx on public.pengaturan (updated_by);

-- ---------------------------------------------------------------------
-- Nomor urut pendaftaran (per tahun, otomatis mulai dari 1 tiap tahun)
-- ---------------------------------------------------------------------
create table public.nomor_urut (
  tahun     smallint primary key,
  terakhir  integer not null default 0 check (terakhir >= 0)
);

-- ---------------------------------------------------------------------
-- Kelas
-- ---------------------------------------------------------------------
create table public.kelas (
  id            bigint generated always as identity primary key,
  nama          text not null,
  wali_kelas    text,
  kapasitas     smallint not null default 32 check (kapasitas between 1 and 60),
  tahun_ajaran  text not null,
  created_at    timestamptz not null default now(),
  unique (tahun_ajaran, nama)
);

-- ---------------------------------------------------------------------
-- Pendaftar
-- ---------------------------------------------------------------------
create table public.pendaftar (
  id                   bigint generated always as identity primary key,
  no_pendaftaran       text not null unique,
  tahun_ajaran         text not null,
  waktu_daftar         timestamptz not null default now(),
  status               text not null default 'Menunggu Verifikasi'
                       check (status in ('Menunggu Verifikasi', 'Diterima', 'Ditolak')),
  jalur_pendaftaran    text not null,

  -- Biodata
  nisn                 text not null check (nisn ~ '^[0-9]{10}$'),
  nik                  text not null check (nik ~ '^[0-9]{16}$'),
  no_kk                text check (no_kk ~ '^[0-9]{16}$'),
  nama                 text not null,
  tempat_lahir         text,
  tanggal_lahir        date,
  jenis_kelamin        text check (jenis_kelamin in ('Laki-laki', 'Perempuan')),
  agama                text,
  suku_bangsa          text,
  asal_daerah          text,
  kewarganegaraan      text,
  status_keluarga      text,
  no_telepon           text,
  email                text,
  jumlah_saudara       smallint check (jumlah_saudara between 0 and 30),
  anak_ke              smallint check (anak_ke between 1 and 30),
  penerima_kip         boolean,
  nomor_kip            text,

  -- Domisili
  alamat               text,
  rt                   text,
  rw                   text,
  kelurahan            text,
  kecamatan            text,
  kota                 text,
  kode_pos             text,
  tempat_tinggal       text,
  tinggal_bersama      text[] not null default '{}',
  transportasi         text[] not null default '{}',
  jarak_sekolah_km     numeric(6, 2) check (jarak_sekolah_km >= 0),
  waktu_tempuh_menit   smallint check (waktu_tempuh_menit >= 0),
  url_maps             text,

  -- Ayah
  ayah_nama            text,
  ayah_status          text,
  ayah_kondisi         text check (ayah_kondisi in ('Masih Hidup', 'Sudah Meninggal')),
  ayah_nik             text,
  ayah_tempat_lahir    text,
  ayah_tgl_lahir       date,
  ayah_pendidikan      text,
  ayah_pekerjaan       text,
  ayah_penghasilan     text,
  ayah_no_hp           text,
  ayah_alamat          text,

  -- Ibu
  ibu_nama             text,
  ibu_status           text,
  ibu_kondisi          text check (ibu_kondisi in ('Masih Hidup', 'Sudah Meninggal')),
  ibu_nik              text,
  ibu_tempat_lahir     text,
  ibu_tgl_lahir        date,
  ibu_pendidikan       text,
  ibu_pekerjaan        text,
  ibu_penghasilan      text,
  ibu_no_hp            text,
  ibu_alamat           text,

  -- Wali
  wali_nama            text,
  wali_hubungan        text,
  wali_nik             text,
  wali_tgl_lahir       date,
  wali_pekerjaan       text,
  wali_no_hp           text,
  wali_alamat          text,

  -- Kesehatan
  tinggi_badan_cm      numeric(5, 1) check (tinggi_badan_cm between 50 and 250),
  berat_badan_kg       numeric(5, 1) check (berat_badan_kg between 10 and 200),
  lingkar_kepala_cm    numeric(5, 1) check (lingkar_kepala_cm between 20 and 100),
  lingkar_pinggang_cm  numeric(5, 1) check (lingkar_pinggang_cm between 20 and 200),
  golongan_darah       text,
  vaksin_covid         text,
  penyakit_tetap_ada   boolean,
  penyakit_tetap       text,
  penyakit_menular_ada boolean,
  penyakit_menular     text,
  alergi_ada           boolean,
  alergi               text,
  riwayat_sakit        text,

  -- Kebutuhan khusus (ABK)
  abk_ada              boolean,
  abk_jenis            text[] not null default '{}',
  abk_keterangan       text,
  abk_surat            text,
  abk_fasilitas        text,

  -- Riwayat sekolah
  jenis_pendaftaran    text,
  riwayat_keluar_sd    text,
  pernah_paud          boolean,
  pernah_tk            boolean,
  sd_nama              text,
  sd_alamat            text,
  sd_npsn              text check (sd_npsn ~ '^[0-9]{8}$'),
  sd_tahun_masuk       smallint check (sd_tahun_masuk between 2000 and 2100),
  sd_tahun_lulus       smallint check (sd_tahun_lulus between 2000 and 2100),
  tgl_masuk            date,
  no_ijazah_sd         text,
  no_skhun_sd          text,

  -- Prestasi, beasiswa, kontak darurat (daftar berisi objek)
  prestasi             jsonb not null default '[]'::jsonb check (jsonb_typeof(prestasi) = 'array'),
  beasiswa             jsonb not null default '[]'::jsonb check (jsonb_typeof(beasiswa) = 'array'),
  kontak_darurat       jsonb not null default '[]'::jsonb check (jsonb_typeof(kontak_darurat) = 'array'),

  -- Dokumen & penempatan
  drive_folder_url     text,
  kelas_id             bigint references public.kelas (id) on delete set null,
  nomor_induk          text,

  -- Verifikasi
  catatan_verifikasi   text,
  checklist_dokumen    text[] not null default '{}',
  diverifikasi_oleh    text,
  diverifikasi_pada    timestamptz,

  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),

  unique (tahun_ajaran, nisn),
  unique (tahun_ajaran, nik)
);

create index pendaftar_status_idx       on public.pendaftar (tahun_ajaran, status);
create index pendaftar_jalur_idx        on public.pendaftar (tahun_ajaran, jalur_pendaftaran);
create index pendaftar_kelas_id_idx     on public.pendaftar (kelas_id);
create index pendaftar_waktu_daftar_idx on public.pendaftar (waktu_daftar desc);

-- ---------------------------------------------------------------------
-- Dokumen yang diunggah (file disimpan di Google Drive bersama)
-- ---------------------------------------------------------------------
create table public.dokumen (
  id             bigint generated always as identity primary key,
  pendaftar_id   bigint not null references public.pendaftar (id) on delete cascade,
  jenis          text not null
                 check (jenis in ('foto_diri', 'akta', 'kk', 'ijazah', 'foto_rumah', 'abk', 'lainnya')),
  drive_file_id  text not null,
  nama_file      text,
  mime_type      text,
  ukuran_byte    bigint check (ukuran_byte >= 0),
  created_at     timestamptz not null default now()
);
create index dokumen_pendaftar_id_idx on public.dokumen (pendaftar_id);

-- ---------------------------------------------------------------------
-- Log aktivitas (audit trail)
-- ---------------------------------------------------------------------
create table public.log_aktivitas (
  id           bigint generated always as identity primary key,
  waktu        timestamptz not null default now(),
  pengguna_id  uuid references public.pengguna (id) on delete set null,
  username     text,
  aksi         text not null,
  detail       text
);
create index log_aktivitas_waktu_idx       on public.log_aktivitas (waktu desc);
create index log_aktivitas_pengguna_id_idx on public.log_aktivitas (pengguna_id);

-- =====================================================================
-- FUNGSI & TRIGGER
-- =====================================================================

-- Nomor pendaftaran berikutnya sesuai format di pengaturan.
-- Atomik (aman bila banyak pendaftar submit bersamaan) dan reset per tahun.
-- Hanya bisa dipanggil server (service_role).
create or replace function public.ambil_nomor_pendaftaran()
returns text
language plpgsql
set search_path = ''
as $$
declare
  v_now    timestamp := now() at time zone 'Asia/Makassar';
  v_tahun  smallint  := extract(year from v_now)::smallint;
  v_urut   integer;
  v_u      text;
  v_fmt    text;
begin
  insert into public.nomor_urut as n (tahun, terakhir)
  values (v_tahun, 1)
  on conflict (tahun) do update set terakhir = n.terakhir + 1
  returning n.terakhir into v_urut;

  select coalesce(nullif(p.data ->> 'formatNoPendaftaran', ''), 'PMB-{tahun}-{urut4}')
    into v_fmt
  from public.pengaturan p
  where p.id = 1;
  v_fmt := coalesce(v_fmt, 'PMB-{tahun}-{urut4}');
  v_u   := v_urut::text;

  return replace(replace(replace(replace(replace(replace(replace(replace(replace(v_fmt,
    '{tahun}', v_tahun::text),
    '{thn2}',  right(v_tahun::text, 2)),
    '{bulan}', to_char(v_now, 'MM')),
    '{urut6}', lpad(v_u, greatest(6, length(v_u)), '0')),
    '{urut5}', lpad(v_u, greatest(5, length(v_u)), '0')),
    '{urut4}', lpad(v_u, greatest(4, length(v_u)), '0')),
    '{urut3}', lpad(v_u, greatest(3, length(v_u)), '0')),
    '{urut2}', lpad(v_u, greatest(2, length(v_u)), '0')),
    '{urut}',  v_u);
end
$$;
revoke all on function public.ambil_nomor_pendaftaran() from public, anon, authenticated;
grant execute on function public.ambil_nomor_pendaftaran() to service_role;

-- Perbarui updated_at otomatis
create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end
$$;

create trigger pendaftar_set_updated_at
  before update on public.pendaftar
  for each row execute function private.set_updated_at();

-- Verifikasi oleh panitia:
--   * verifikator hanya boleh mengubah status, catatan, dan checklist
--   * pencatat & waktu verifikasi diisi otomatis
--   * setiap perubahan status/verifikasi masuk log aktivitas
create or replace function private.pendaftar_catat_verifikasi()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid      uuid := (select auth.uid());
  v_peran    text;
  v_username text;
  v_bebas    text[] := array['status', 'catatan_verifikasi', 'checklist_dokumen',
                             'diverifikasi_oleh', 'diverifikasi_pada', 'updated_at'];
begin
  if v_uid is null then
    return new; -- perubahan dari server (service_role) atau migrasi
  end if;

  select p.peran, p.username into v_peran, v_username
  from public.pengguna p
  where p.id = v_uid and p.aktif;

  if v_peran = 'verifikator'
     and (to_jsonb(new) - v_bebas) is distinct from (to_jsonb(old) - v_bebas) then
    raise exception 'Verifikator hanya boleh mengubah status, catatan, dan checklist dokumen.'
      using errcode = '42501';
  end if;

  if new.status is distinct from old.status
     or new.catatan_verifikasi is distinct from old.catatan_verifikasi
     or new.checklist_dokumen is distinct from old.checklist_dokumen then
    new.diverifikasi_oleh := v_username;
    new.diverifikasi_pada := now();

    insert into public.log_aktivitas (pengguna_id, username, aksi, detail)
    values (
      v_uid, v_username, 'VERIFIKASI',
      new.nama || ' → '
        || case when new.status is distinct from old.status then new.status else '(status tetap)' end
        || coalesce(' | Catatan: ' || nullif(new.catatan_verifikasi, ''), '')
    );
  end if;

  return new;
end
$$;
revoke all on function private.pendaftar_catat_verifikasi() from public, anon, authenticated;

create trigger pendaftar_catat_verifikasi
  before update on public.pendaftar
  for each row execute function private.pendaftar_catat_verifikasi();

-- =====================================================================
-- ROW LEVEL SECURITY
-- =====================================================================
alter table public.pengguna      enable row level security;
alter table public.pengaturan    enable row level security;
alter table public.nomor_urut    enable row level security;
alter table public.kelas         enable row level security;
alter table public.pendaftar     enable row level security;
alter table public.dokumen       enable row level security;
alter table public.log_aktivitas enable row level security;

-- Publik tidak punya akses langsung ke tabel mana pun
revoke all on all tables in schema public from anon;

-- pengguna: lihat diri sendiri; operator kelola semua
create policy pengguna_select on public.pengguna for select to authenticated
  using (id = (select auth.uid()) or (select private.peran_saya()) = 'operator');
create policy pengguna_insert on public.pengguna for insert to authenticated
  with check ((select private.peran_saya()) = 'operator');
create policy pengguna_update on public.pengguna for update to authenticated
  using ((select private.peran_saya()) = 'operator')
  with check ((select private.peran_saya()) = 'operator');
create policy pengguna_delete on public.pengguna for delete to authenticated
  using ((select private.peran_saya()) = 'operator' and id <> (select auth.uid()));

-- pengaturan: panitia baca; operator ubah
create policy pengaturan_select on public.pengaturan for select to authenticated
  using ((select private.peran_saya()) is not null);
create policy pengaturan_update on public.pengaturan for update to authenticated
  using ((select private.peran_saya()) = 'operator')
  with check ((select private.peran_saya()) = 'operator');

-- nomor_urut: panitia baca; operator atur ulang
create policy nomor_urut_select on public.nomor_urut for select to authenticated
  using ((select private.peran_saya()) is not null);
create policy nomor_urut_insert on public.nomor_urut for insert to authenticated
  with check ((select private.peran_saya()) = 'operator');
create policy nomor_urut_update on public.nomor_urut for update to authenticated
  using ((select private.peran_saya()) = 'operator')
  with check ((select private.peran_saya()) = 'operator');

-- kelas: panitia baca; operator kelola
create policy kelas_select on public.kelas for select to authenticated
  using ((select private.peran_saya()) is not null);
create policy kelas_insert on public.kelas for insert to authenticated
  with check ((select private.peran_saya()) = 'operator');
create policy kelas_update on public.kelas for update to authenticated
  using ((select private.peran_saya()) = 'operator')
  with check ((select private.peran_saya()) = 'operator');
create policy kelas_delete on public.kelas for delete to authenticated
  using ((select private.peran_saya()) = 'operator');

-- pendaftar: panitia baca; operator & verifikator ubah; operator tambah/hapus
create policy pendaftar_select on public.pendaftar for select to authenticated
  using ((select private.peran_saya()) is not null);
create policy pendaftar_insert on public.pendaftar for insert to authenticated
  with check ((select private.peran_saya()) = 'operator');
create policy pendaftar_update on public.pendaftar for update to authenticated
  using ((select private.peran_saya()) in ('operator', 'verifikator'))
  with check ((select private.peran_saya()) in ('operator', 'verifikator'));
create policy pendaftar_delete on public.pendaftar for delete to authenticated
  using ((select private.peran_saya()) = 'operator');

-- dokumen: panitia baca; operator kelola (unggahan publik lewat server)
create policy dokumen_select on public.dokumen for select to authenticated
  using ((select private.peran_saya()) is not null);
create policy dokumen_insert on public.dokumen for insert to authenticated
  with check ((select private.peran_saya()) = 'operator');
create policy dokumen_delete on public.dokumen for delete to authenticated
  using ((select private.peran_saya()) = 'operator');

-- log_aktivitas: operator & kepsek baca; panitia mencatat atas nama sendiri
create policy log_aktivitas_select on public.log_aktivitas for select to authenticated
  using ((select private.peran_saya()) in ('operator', 'kepsek'));
create policy log_aktivitas_insert on public.log_aktivitas for insert to authenticated
  with check ((select private.peran_saya()) is not null and pengguna_id = (select auth.uid()));

-- =====================================================================
-- Isi awal pengaturan (diambil dari pengaturan bawaan sistem lama)
-- =====================================================================
insert into public.pengaturan (id, data) values (1, $cfg${
  "namaSekolah": "UPT SPF SMP NEGERI 19 MAKASSAR",
  "singkatan": "SMPN 19 MAKASSAR",
  "pemda": "PEMERINTAH KOTA MAKASSAR · DINAS PENDIDIKAN",
  "tahunAjaran": "2026/2027",
  "alamatSekolah": "",
  "namaKepsek": "",
  "nipKepsek": "",
  "jabatanKepsek": "Kepala Sekolah",
  "kotaTtd": "Makassar",
  "pendaftaranDibuka": true,
  "tanggalBuka": "",
  "tanggalTutup": "",
  "pesanTutup": "Mohon maaf, pendaftaran murid baru saat ini sedang DITUTUP. Silakan hubungi panitia sekolah untuk informasi lebih lanjut.",
  "jadwalDaftarUlang": "Silakan datang ke sekolah untuk daftar ulang sesuai jadwal yang diumumkan panitia.",
  "kontakPanitia": "",
  "formatNoPendaftaran": "PMB-{tahun}-{urut4}",
  "buktiPendaftaranAktif": true,
  "notifikasiEmailAktif": false,
  "kuotaJalur": {
    "Domisili": 96,
    "Afirmasi": 30,
    "Mutasi": 12,
    "Prestasi Akademik": 30,
    "Prestasi Non Akademik": 24
  },
  "waTemplateDiterima": "*{sekolah}*\nPenerimaan Murid Baru TA {tahun}\n\nYth. Orang Tua/Wali dari ananda *{nama}*,\n\nSelamat! 🎉 Ananda dinyatakan *DITERIMA* sebagai murid baru dan ditempatkan di kelas *{kelas}* (NIS: {nis}).\n\n📌 No. Pendaftaran: {no}\n🗓️ Jadwal Daftar Ulang:\n{jadwal}\n\nTerima kasih.",
  "waTemplateDitolak": "*{sekolah}*\nPenerimaan Murid Baru TA {tahun}\n\nYth. Orang Tua/Wali dari ananda *{nama}*,\n\nMohon maaf, setelah verifikasi, ananda *BELUM DAPAT DITERIMA* pada penerimaan murid baru kali ini.\n\n📌 No. Pendaftaran: {no}\n📝 Catatan: {catatan}\n\nUntuk informasi lebih lanjut silakan menghubungi panitia. Terima kasih.",
  "waTemplateMenunggu": "*{sekolah}*\nPenerimaan Murid Baru TA {tahun}\n\nYth. Orang Tua/Wali dari ananda *{nama}*,\n\nPendaftaran ananda dengan No. *{no}* telah *kami terima* dan sedang dalam proses verifikasi berkas.\n\nMohon menunggu pengumuman selanjutnya. Terima kasih."
}$cfg$::jsonb);
