"use client";
import { createBrowserClient } from "@supabase/ssr";

// Browser Supabase client (publishable/anon key + the user's session). Hybrid C: the browser uses it
// only for auth state and Realtime reads of its own messages (T-09). RLS denies every browser write.
export function createSupabaseBrowserClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY");
  return createBrowserClient(url, key);
}
