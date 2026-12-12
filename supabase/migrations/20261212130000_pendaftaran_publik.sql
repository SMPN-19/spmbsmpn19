-- =====================================================================
-- Pendaftaran publik — dipanggil dari formulir dengan kunci publik (anon).
-- Semua validasi penting diulang di sini supaya tidak bisa diakali dari browser.
-- =====================================================================

-- Kolom yang boleh diisi pendaftar. Kolom status, kelas, verifikasi, dsb.
-- selalu diisi server dan tidak bisa dikirim dari formulir.
create or replace function private.kolom_isian_pendaftar()
returns text[]
language sql
immutable
set search_path = ''
as $$
  select array[
    'jalur_pendaftaran','nisn','nik','no_kk','nama','tempat_lahir','tanggal_lahir',
    'jenis_kelamin','agama','suku_bangsa','asal_daerah','kewarganegaraan','status_keluarga',
    'no_telepon','email','jumlah_saudara','anak_ke','penerima_kip','nomor_kip',
    'alamat','rt','rw','kelurahan','kecamatan','kota','kode_pos','tempat_tinggal',
    'tinggal_bersama','transportasi','jarak_sekolah_km','waktu_tempuh_menit','url_maps',
    'ayah_nama','ayah_status','ayah_kondisi','ayah_nik','ayah_tempat_lahir','ayah_tgl_lahir',
    'ayah_pendidikan','ayah_pekerjaan','ayah_penghasilan','ayah_no_hp','ayah_alamat',
    'ibu_nama','ibu_status','ibu_kondisi','ibu_nik','ibu_tempat_lahir','ibu_tgl_lahir',
    'ibu_pendidikan','ibu_pekerjaan','ibu_penghasilan','ibu_no_hp','ibu_alamat',
    'wali_nama','wali_hubungan','wali_nik','wali_tgl_lahir','wali_pekerjaan','wali_no_hp','wali_alamat',
    'tinggi_badan_cm','berat_badan_kg','lingkar_kepala_cm','lingkar_pinggang_cm',
    'golongan_darah','vaksin_covid','penyakit_tetap_ada','penyakit_tetap',
    'penyakit_menular_ada','penyakit_menular','alergi_ada','alergi','riwayat_sakit',
    'abk_ada','abk_jenis','abk_keterangan','abk_surat','abk_fasilitas',
    'jenis_pendaftaran','riwayat_keluar_sd','pernah_paud','pernah_tk',
    'sd_nama','sd_alamat','sd_npsn','sd_tahun_masuk','sd_tahun_lulus','tgl_masuk',
    'no_ijazah_sd','no_skhun_sd','prestasi','beasiswa','kontak_darurat'
  ]
$$;

-- Cek cepat apakah NISN / NIK sudah terdaftar pada tahun ajaran berjalan.
-- Hanya mengembalikan ya/tidak — tidak membuka data siapa pun.
create or replace function public.cek_terdaftar(p_nisn text, p_nik text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with ta as (
    select coalesce((select data ->> 'tahunAjaran' from public.pengaturan where id = 1), '') as t
  )
  select jsonb_build_object(
    'nisn', exists (select 1 from public.pendaftar x, ta
                    where x.tahun_ajaran = ta.t and p_nisn ~ '^[0-9]{10}$' and x.nisn = p_nisn),
    'nik',  exists (select 1 from public.pendaftar x, ta
                    where x.tahun_ajaran = ta.t and p_nik ~ '^[0-9]{16}$' and x.nik = p_nik)
  )
$$;

create or replace function public.daftar_pendaftar(p jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_info    jsonb := public.info_publik();
  v_ta      text  := coalesce((select data ->> 'tahunAjaran' from public.pengaturan where id = 1), '');
  v_kuota   jsonb := coalesce((select data -> 'kuotaJalur' from public.pengaturan where id = 1), '{}'::jsonb);
  v_isian   jsonb;
  v_wajib   text[] := array[
    'jalur_pendaftaran','nisn','nik','no_kk','nama','tempat_lahir','tanggal_lahir','jenis_kelamin',
    'agama','asal_daerah','kewarganegaraan','status_keluarga','alamat','rt','rw','kelurahan',
    'kecamatan','kota','kode_pos','tempat_tinggal','url_maps','ayah_nama','ayah_kondisi',
    'ibu_nama','ibu_kondisi','wali_nama','wali_hubungan','wali_pekerjaan','wali_no_hp','wali_alamat',
    'sd_nama','sd_npsn','sd_tahun_masuk','sd_tahun_lulus'];
  v_kosong  text[];
  v_lahir   date;
  v_usia    int;
  v_rec     public.pendaftar;
  v_no      text;
  v_waktu   timestamptz;
begin
  if jsonb_typeof(p) is distinct from 'object' then
    return jsonb_build_object('ok', false, 'kode', 'TIDAK_VALID', 'pesan', 'Data formulir tidak terbaca.');
  end if;

  if not coalesce((v_info ->> 'dibuka')::boolean, false) then
    return jsonb_build_object('ok', false, 'kode', 'DITUTUP',
      'pesan', coalesce(nullif(v_info ->> 'pesan', ''), 'Pendaftaran sedang ditutup.'));
  end if;

  -- Hanya kolom yang diizinkan; teks dirapikan, isian kosong jadi null.
  select coalesce(jsonb_object_agg(e.key,
           case when jsonb_typeof(e.value) = 'string' then to_jsonb(nullif(btrim(e.value #>> '{}'), ''))
                else e.value end), '{}'::jsonb)
    into v_isian
  from jsonb_each(p) e
  where e.key = any (private.kolom_isian_pendaftar());

  select array_agg(k) into v_kosong
  from unnest(v_wajib) k
  where v_isian ->> k is null;
  if v_kosong is not null then
    return jsonb_build_object('ok', false, 'kode', 'TIDAK_VALID',
      'pesan', 'Ada isian wajib yang masih kosong.', 'kolom', to_jsonb(v_kosong));
  end if;

  if not (v_kuota ? (v_isian ->> 'jalur_pendaftaran')) then
    return jsonb_build_object('ok', false, 'kode', 'TIDAK_VALID', 'pesan', 'Jalur pendaftaran tidak dikenal.');
  end if;

  begin
    v_lahir := (v_isian ->> 'tanggal_lahir')::date;
  exception when others then
    return jsonb_build_object('ok', false, 'kode', 'TIDAK_VALID', 'pesan', 'Tanggal lahir tidak valid.');
  end;
  v_usia := extract(year from age((now() at time zone 'Asia/Makassar')::date, v_lahir));
  if v_usia < 10 or v_usia > 20 then
    return jsonb_build_object('ok', false, 'kode', 'TIDAK_VALID',
      'pesan', 'Usia calon murid harus antara 10 dan 20 tahun.');
  end if;

  if exists (select 1 from public.pendaftar
             where tahun_ajaran = v_ta
               and (nisn = v_isian ->> 'nisn' or nik = v_isian ->> 'nik')) then
    return jsonb_build_object('ok', false, 'kode', 'DUPLIKAT',
      'pesan', 'NISN atau NIK ini sudah terdaftar pada tahun ajaran ' || v_ta
               || '. Hubungi panitia bila ada data yang perlu diperbaiki.');
  end if;

  begin
    v_rec := jsonb_populate_record(null::public.pendaftar, v_isian);
  exception when others then
    return jsonb_build_object('ok', false, 'kode', 'TIDAK_VALID',
      'pesan', 'Ada isian dengan format yang tidak sesuai. Periksa kembali angka dan tanggal.');
  end;

  v_no := public.ambil_nomor_pendaftaran();

  begin
    insert into public.pendaftar (
      no_pendaftaran, tahun_ajaran, jalur_pendaftaran,
      nisn, nik, no_kk, nama, tempat_lahir, tanggal_lahir, jenis_kelamin, agama, suku_bangsa,
      asal_daerah, kewarganegaraan, status_keluarga, no_telepon, email, jumlah_saudara, anak_ke,
      penerima_kip, nomor_kip,
      alamat, rt, rw, kelurahan, kecamatan, kota, kode_pos, tempat_tinggal, tinggal_bersama,
      transportasi, jarak_sekolah_km, waktu_tempuh_menit, url_maps,
      ayah_nama, ayah_status, ayah_kondisi, ayah_nik, ayah_tempat_lahir, ayah_tgl_lahir,
      ayah_pendidikan, ayah_pekerjaan, ayah_penghasilan, ayah_no_hp, ayah_alamat,
      ibu_nama, ibu_status, ibu_kondisi, ibu_nik, ibu_tempat_lahir, ibu_tgl_lahir,
      ibu_pendidikan, ibu_pekerjaan, ibu_penghasilan, ibu_no_hp, ibu_alamat,
      wali_nama, wali_hubungan, wali_nik, wali_tgl_lahir, wali_pekerjaan, wali_no_hp, wali_alamat,
      tinggi_badan_cm, berat_badan_kg, lingkar_kepala_cm, lingkar_pinggang_cm, golongan_darah,
      vaksin_covid, penyakit_tetap_ada, penyakit_tetap, penyakit_menular_ada, penyakit_menular,
      alergi_ada, alergi, riwayat_sakit,
      abk_ada, abk_jenis, abk_keterangan, abk_surat, abk_fasilitas,
      jenis_pendaftaran, riwayat_keluar_sd, pernah_paud, pernah_tk, sd_nama, sd_alamat, sd_npsn,
      sd_tahun_masuk, sd_tahun_lulus, tgl_masuk, no_ijazah_sd, no_skhun_sd,
      prestasi, beasiswa, kontak_darurat
    ) values (
      v_no, v_ta, v_rec.jalur_pendaftaran,
      v_rec.nisn, v_rec.nik, v_rec.no_kk, upper(v_rec.nama), v_rec.tempat_lahir, v_rec.tanggal_lahir,
      v_rec.jenis_kelamin, v_rec.agama, v_rec.suku_bangsa, v_rec.asal_daerah, v_rec.kewarganegaraan,
      v_rec.status_keluarga, v_rec.no_telepon, lower(v_rec.email), v_rec.jumlah_saudara, v_rec.anak_ke,
      v_rec.penerima_kip, v_rec.nomor_kip,
      v_rec.alamat, v_rec.rt, v_rec.rw, v_rec.kelurahan, v_rec.kecamatan, v_rec.kota, v_rec.kode_pos,
      v_rec.tempat_tinggal, coalesce(v_rec.tinggal_bersama, '{}'), coalesce(v_rec.transportasi, '{}'),
      v_rec.jarak_sekolah_km, v_rec.waktu_tempuh_menit, v_rec.url_maps,
      v_rec.ayah_nama, v_rec.ayah_status, v_rec.ayah_kondisi, v_rec.ayah_nik, v_rec.ayah_tempat_lahir,
      v_rec.ayah_tgl_lahir, v_rec.ayah_pendidikan, v_rec.ayah_pekerjaan, v_rec.ayah_penghasilan,
      v_rec.ayah_no_hp, v_rec.ayah_alamat,
      v_rec.ibu_nama, v_rec.ibu_status, v_rec.ibu_kondisi, v_rec.ibu_nik, v_rec.ibu_tempat_lahir,
      v_rec.ibu_tgl_lahir, v_rec.ibu_pendidikan, v_rec.ibu_pekerjaan, v_rec.ibu_penghasilan,
      v_rec.ibu_no_hp, v_rec.ibu_alamat,
      v_rec.wali_nama, v_rec.wali_hubungan, v_rec.wali_nik, v_rec.wali_tgl_lahir, v_rec.wali_pekerjaan,
      v_rec.wali_no_hp, v_rec.wali_alamat,
      v_rec.tinggi_badan_cm, v_rec.berat_badan_kg, v_rec.lingkar_kepala_cm, v_rec.lingkar_pinggang_cm,
      v_rec.golongan_darah, v_rec.vaksin_covid, v_rec.penyakit_tetap_ada, v_rec.penyakit_tetap,
      v_rec.penyakit_menular_ada, v_rec.penyakit_menular, v_rec.alergi_ada, v_rec.alergi, v_rec.riwayat_sakit,
      v_rec.abk_ada, coalesce(v_rec.abk_jenis, '{}'), v_rec.abk_keterangan, v_rec.abk_surat, v_rec.abk_fasilitas,
      v_rec.jenis_pendaftaran, v_rec.riwayat_keluar_sd, v_rec.pernah_paud, v_rec.pernah_tk, v_rec.sd_nama,
      v_rec.sd_alamat, v_rec.sd_npsn, v_rec.sd_tahun_masuk, v_rec.sd_tahun_lulus, v_rec.tgl_masuk,
      v_rec.no_ijazah_sd, v_rec.no_skhun_sd,
      coalesce(v_rec.prestasi, '[]'), coalesce(v_rec.beasiswa, '[]'), coalesce(v_rec.kontak_darurat, '[]')
    )
    returning waktu_daftar into v_waktu;
  exception
    when unique_violation then
      return jsonb_build_object('ok', false, 'kode', 'DUPLIKAT',
        'pesan', 'NISN atau NIK ini sudah terdaftar. Hubungi panitia bila ada data yang perlu diperbaiki.');
    when check_violation or not_null_violation or invalid_text_representation or numeric_value_out_of_range then
      return jsonb_build_object('ok', false, 'kode', 'TIDAK_VALID',
        'pesan', 'Ada isian yang tidak sesuai ketentuan. Periksa kembali NISN, NIK, No. KK, NPSN, dan angka-angka.');
  end;

  return jsonb_build_object('ok', true, 'no_pendaftaran', v_no, 'waktu_daftar', v_waktu);
end
$$;

-- Catat dokumen yang baru diunggah ke Google Drive. Hanya berlaku untuk
-- pendaftaran yang cocok (nomor + NISN) dan masih baru (≤ 6 jam).
create or replace function public.catat_dokumen(
  p_no text, p_nisn text, p_jenis text, p_drive_file_id text,
  p_nama_file text, p_mime text, p_ukuran bigint, p_folder_url text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id bigint;
begin
  select id into v_id
  from public.pendaftar
  where no_pendaftaran = p_no and nisn = p_nisn
    and waktu_daftar > now() - interval '6 hours';
  if v_id is null then
    return jsonb_build_object('ok', false, 'pesan', 'Pendaftaran tidak ditemukan atau sudah lewat batas waktu unggah.');
  end if;
  if (select count(*) from public.dokumen where pendaftar_id = v_id) >= 12 then
    return jsonb_build_object('ok', false, 'pesan', 'Jumlah dokumen sudah maksimal.');
  end if;

  insert into public.dokumen (pendaftar_id, jenis, drive_file_id, nama_file, mime_type, ukuran_byte)
  values (v_id, p_jenis, p_drive_file_id, p_nama_file, p_mime, p_ukuran);

  if p_folder_url ~ '^https://drive\.google\.com/' then
    update public.pendaftar set drive_folder_url = p_folder_url
    where id = v_id and drive_folder_url is distinct from p_folder_url;
  end if;
  return jsonb_build_object('ok', true);
exception when check_violation then
  return jsonb_build_object('ok', false, 'pesan', 'Jenis dokumen tidak dikenal.');
end
$$;

-- Hak panggil: publik boleh memanggil ketiga fungsi ini, tidak lebih.
revoke all on function public.cek_terdaftar(text, text) from public;
revoke all on function public.daftar_pendaftar(jsonb) from public;
revoke all on function public.catat_dokumen(text, text, text, text, text, text, bigint, text) from public;
revoke all on function private.kolom_isian_pendaftar() from public;
grant execute on function public.cek_terdaftar(text, text) to anon, authenticated, service_role;
grant execute on function public.daftar_pendaftar(jsonb) to anon, authenticated, service_role;
grant execute on function public.catat_dokumen(text, text, text, text, text, text, bigint, text)
  to anon, authenticated, service_role;
