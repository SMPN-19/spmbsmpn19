"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let klien: SupabaseClient | null = null;

/** Klien Supabase untuk browser (kunci publik, tanpa sesi login). */
export function supabaseBrowser(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const kunci = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !kunci) return null;
  klien ??= createClient(url, kunci, { auth: { persistSession: false, autoRefreshToken: false } });
  return klien;
}
