-- Info yang aman ditampilkan di halaman publik (tanpa data pribadi siswa).
-- Dipanggil dengan kunci publik (anon) lewat RPC: supabase.rpc('info_publik').
create or replace function public.info_publik()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with p as (
    select coalesce((select data from public.pengaturan where id = 1), '{}'::jsonb) as d
  ),
  hari as (
    select (now() at time zone 'Asia/Makassar')::date as ini
  ),
  status as (
    select
      case
        when (p.d ->> 'pendaftaranDibuka') = 'false' then false
        when nullif(p.d ->> 'tanggalBuka', '') is not null
             and hari.ini < (p.d ->> 'tanggalBuka')::date then false
        when nullif(p.d ->> 'tanggalTutup', '') is not null
             and hari.ini > (p.d ->> 'tanggalTutup')::date then false
        else true
      end as dibuka,
      case
        when (p.d ->> 'pendaftaranDibuka') = 'false'
          then coalesce(nullif(p.d ->> 'pesanTutup', ''), 'Pendaftaran sedang ditutup.')
        when nullif(p.d ->> 'tanggalBuka', '') is not null
             and hari.ini < (p.d ->> 'tanggalBuka')::date
          then 'Pendaftaran belum dibuka.'
        when nullif(p.d ->> 'tanggalTutup', '') is not null
             and hari.ini > (p.d ->> 'tanggalTutup')::date
          then 'Pendaftaran telah ditutup.'
        else ''
      end as pesan
    from p, hari
  ),
  rekap as (
    select
      x.jalur_pendaftaran as jalur,
      count(*) as pendaftar,
      count(*) filter (where x.status = 'Diterima') as diterima
    from public.pendaftar x, p
    where x.tahun_ajaran = coalesce(p.d ->> 'tahunAjaran', x.tahun_ajaran)
    group by 1
  ),
  jalur as (
    select coalesce(k.key, r.jalur) as nama,
           coalesce((k.value)::text::int, 0) as kuota,
           coalesce(r.pendaftar, 0) as pendaftar,
           coalesce(r.diterima, 0) as diterima,
           coalesce(k.ord, 999) as urutan
    from (
      select e.key, e.value, e.ord
      from p, jsonb_each(coalesce(p.d -> 'kuotaJalur', '{}'::jsonb)) with ordinality as e(key, value, ord)
    ) k
    full join rekap r on r.jalur = k.key
  )
  select jsonb_build_object(
    'namaSekolah',       p.d ->> 'namaSekolah',
    'singkatan',         p.d ->> 'singkatan',
    'pemda',             p.d ->> 'pemda',
    'tahunAjaran',       p.d ->> 'tahunAjaran',
    'alamatSekolah',     p.d ->> 'alamatSekolah',
    'kontakPanitia',     p.d ->> 'kontakPanitia',
    'tanggalBuka',       nullif(p.d ->> 'tanggalBuka', ''),
    'tanggalTutup',      nullif(p.d ->> 'tanggalTutup', ''),
    'jadwalDaftarUlang', p.d ->> 'jadwalDaftarUlang',
    'dibuka',            status.dibuka,
    'pesan',             status.pesan,
    'totalPendaftar',    (select coalesce(sum(pendaftar), 0) from jalur),
    'totalDiterima',     (select coalesce(sum(diterima), 0) from jalur),
    'jalur', coalesce((
      select jsonb_agg(jsonb_build_object(
               'nama', nama, 'kuota', kuota, 'pendaftar', pendaftar, 'diterima', diterima)
             order by urutan, nama)
      from jalur
    ), '[]'::jsonb)
  )
  from p, status
$$;

revoke all on function public.info_publik() from public;
grant execute on function public.info_publik() to anon, authenticated, service_role;
