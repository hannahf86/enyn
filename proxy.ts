import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

/**
 * Middleware, renamed Proxy in Next 16. It does three things.
 *
 * 1. Refreshes the Supabase session. Not optional: tokens are
 *    short-lived and a Server Component cannot write cookies, so
 *    without it people are signed out part-way through a visit.
 *
 * 2. In development only, signs you in as ENYN_DEV_EMAIL when there is
 *    no session, so the workspace can be opened without a login screen
 *    in the way. A real session for a real user — the shortcut is the
 *    form, not the identity. The branch cannot run in production.
 *
 * 3. Sends signed-out visitors to /login.
 *
 * The gate is convenience, not a boundary. Proxy runs on a token at the
 * edge and cannot stop a direct fetch of a route; what actually keeps
 * one workspace out of another is row-level security.
 */
const PUBLIC = ["/login", "/signup", "/forgot-password", "/auth"];

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  // No project configured: a fresh clone shows its shell and its demo
  // data rather than bouncing every request to a login page that
  // cannot work yet.
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  ) {
    return response;
  }

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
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

  let {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user && process.env.NODE_ENV !== "production") {
    const email = process.env.ENYN_DEV_EMAIL;
    const password = process.env.ENYN_DEV_PASSWORD;
    if (email && password) {
      const { data } = await supabase.auth.signInWithPassword({ email, password });
      user = data.user;
    }
  }

  const { pathname } = request.nextUrl;
  if (!user && !PUBLIC.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    // Where they were heading, so signing in does not dump them on the
    // dashboard when they clicked a link to an invoice.
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
