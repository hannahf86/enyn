import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";

/**
 * The Supabase client that carries the signed-in person's session.
 *
 * This is the only client the application has. There is no service-role
 * client, deliberately: the security boundary is row-level security in
 * Postgres, and a client that bypasses it is a client that can leak across
 * workspaces when somebody forgets a filter. If a job ever genuinely has
 * no user to act as — a reminder cron, say — that will need one, and it
 * will be a decision to argue for in review rather than a convenience.
 *
 * Reads cookies, so anything calling it must sit behind a <Suspense>
 * boundary: with cacheComponents enabled, reading cookies outside one is
 * a build error rather than a slow page.
 */
export async function db() {
  const jar = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => jar.getAll(),
        setAll: (list) => {
          try {
            list.forEach(({ name, value, options }) =>
              jar.set(name, value, options),
            );
          } catch {
            // A Server Component cannot write cookies. Refreshing the
            // session is proxy.ts's job; ignoring it here is correct
            // rather than merely tolerated.
          }
        },
      },
    },
  );
}
