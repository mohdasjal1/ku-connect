import { createSupabaseServerClient } from "@/lib/supabase/server";
import { apiRoute } from "@/server/route";

// POST /api/auth/logout → 204. Clears the session cookies; safe to call when already signed out.
export const POST = apiRoute(async () => {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  return new Response(null, { status: 204 });
});
