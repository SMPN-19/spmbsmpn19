-- Proyek Supabase baru tidak otomatis memberi hak tabel ke peran API.
-- Izin dasar diberikan di sini; pembatasan per peran panitia tetap dijaga RLS.

-- Server (Vercel / Edge Function) — akses penuh, melewati RLS
grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;

-- Panitia yang login — dibatasi oleh kebijakan RLS per peran
grant select, insert, update, delete on
  public.pendaftar, public.dokumen, public.kelas, public.pengguna, public.nomor_urut
  to authenticated;
grant select, update on public.pengaturan to authenticated;
grant select, insert on public.log_aktivitas to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- Publik (anon) sengaja tidak diberi akses tabel apa pun.
