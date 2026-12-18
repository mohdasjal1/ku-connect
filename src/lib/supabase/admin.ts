import "server-only";
import { createClient } from "@supabase/supabase-js";
import { requireEnv } from "@/server/env";

// Service-role client: bypasses RLS. SERVER ONLY. Used for Auth admin (signup rollback, account
// deletion), voucher uploads and admin signed URLs. Never import it from client components.
export function createSupabaseAdminClient() {
  return createClient(requireEnv("NEXT_PUBLIC_SUPABASE_URL"), requireEnv("SUPABASE_SERVICE_ROLE_KEY"), {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
