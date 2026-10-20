// Supabase admin client (service role)
// SERVER ONLY. This key bypasses row-level security — never import it into a
// Client Component or anything that ships to the browser. Use only in Route
// Handlers, Server Actions, or server-side jobs that need elevated access.
import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";

export function createAdminClient() {
  return createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    },
  );
}
