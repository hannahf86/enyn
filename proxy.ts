import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

/**
 * Middleware, renamed Proxy in Next 16. It does two jobs.
 *
 * 1. It refreshes the Supabase session. This is not optional: tokens are
 *    short-lived and a Server Component cannot write cookies, so without
 *    a refresh here people are signed out part-way through a visit.
 *
 * 2. In development only, it signs you in. Login is the last thing we are
 *    building, and waiting for it to exist before the dashboard can be
 *    looked at would mean building the dashboard blind. So with
 *    ENYN_DEV_EMAIL and ENYN_DEV_PASSWORD set, a request with no session
 *    gets a real one — a genuine Supabase session for a genuine user, so
 *    auth.uid() is populated and every policy in the schema is live. The
 *    shortcut is the login form, not the identity.
 *
 * It is a hard no in production: NODE_ENV is checked, and the variables
 * are absent on Vercel anyway. Routing decisions stay out of here —
 * proxy runs on a token at the edge and cannot stop a direct fetch of an
 * API route, so it is convenience, never a boundary.
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  // No project configured yet. A fresh clone should start and show its
  // shell rather than throwing on every request before anyone has had a
  // chance to fill in .env.local.
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  ) {
    return response;
  }

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (list) => {
          list.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          list.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user && process.env.NODE_ENV !== "production") {
    const email = process.env.ENYN_DEV_EMAIL;
    const password = process.env.ENYN_DEV_PASSWORD;
    if (email && password) {
      await supabase.auth.signInWithPassword({ email, password });
    }
  }

  return response;
}

export const config = {
  // Everything except static assets. The session has to be refreshed on
  // page requests, not on images.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
