-- Unggah dokumen lewat server (/api/unggah) saja.
-- Fungsi izin_unggah dan catat_dokumen kini meminta kunci server. Yang disimpan di database
-- hanya sidik SHA-256 dari kunci itu; kuncinya sendiri ada di variabel lingkungan Vercel.
-- Nilai sidik diisi terpisah (tidak ditulis di berkas ini karena repositori bersifat publik).

create table if not exists private.kunci_server (
  nama  text primary key,
  sidik text not null check (sidik ~ '^[0-9a-f]{64}$'),
  dibuat timestamptz not null default now()
);
alter table private.kunci_server enable row level security;
revoke all on private.kunci_server from public, anon, authenticated;

create or replace function private.kunci_cocok(p_nama text, p_kunci text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select sidik = encode(sha256(convert_to(coalesce(p_kunci, ''), 'UTF8')), 'hex')
     from private.kunci_server where nama = p_nama),
    false);
$$;
revoke all on function private.kunci_cocok(text, text) from public;

-- Sebelum berkas dikirim ke Drive: pastikan pendaftaran ada, masih dalam batas waktu,
-- dan jumlah dokumen belum penuh. Mengembalikan nama untuk penamaan folder.
create or replace function public.izin_unggah(p_no text, p_nisn text, p_kunci text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_id bigint;
  v_nama text;
  v_folder text;
  v_jumlah int;
begin
  if not private.kunci_cocok('unggah', p_kunci) then
    return jsonb_build_object('boleh', false, 'pesan', 'Tidak diizinkan.');
  end if;

  select id, nama, drive_folder_url into v_id, v_nama, v_folder
  from public.pendaftar
  where no_pendaftaran = p_no and nisn = p_nisn
    and waktu_daftar > now() - interval '6 hours';
  if v_id is null then
    return jsonb_build_object('boleh', false,
      'pesan', 'Pendaftaran tidak ditemukan atau batas waktu unggah (6 jam) sudah lewat. Bawa dokumen saat verifikasi.');
  end if;

  select count(*) into v_jumlah from public.dokumen where pendaftar_id = v_id;
  if v_jumlah >= 12 then
    return jsonb_build_object('boleh', false, 'pesan', 'Jumlah dokumen sudah maksimal.');
  end if;

  return jsonb_build_object('boleh', true, 'nama', v_nama, 'folder_url', v_folder);
end
$$;

drop function if exists public.catat_dokumen(text, text, text, text, text, text, bigint, text);

create or replace function public.catat_dokumen(
  p_no text, p_nisn text, p_jenis text, p_drive_file_id text,
  p_nama_file text, p_mime text, p_ukuran bigint, p_folder_url text, p_kunci text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id bigint;
begin
  if not private.kunci_cocok('unggah', p_kunci) then
    return jsonb_build_object('ok', false, 'pesan', 'Tidak diizinkan.');
  end if;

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

  -- Dokumen jenis yang sama diunggah ulang: catatan lama diganti.
  delete from public.dokumen where pendaftar_id = v_id and jenis = p_jenis and p_jenis <> 'lainnya';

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

revoke all on function public.izin_unggah(text, text, text) from public;
revoke all on function public.catat_dokumen(text, text, text, text, text, text, bigint, text, text) from public;
grant execute on function public.izin_unggah(text, text, text) to anon, authenticated, service_role;
grant execute on function public.catat_dokumen(text, text, text, text, text, text, bigint, text, text)
  to anon, authenticated, service_role;
