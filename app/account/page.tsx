// Account page (protected)
// Server Component. Redirects to /login when there is no session (middleware
// also guards this route). Shows the signed-in user and sign-out / password
// controls.
import { redirect } from "next/navigation";
import { connection } from "next/server";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "@/app/auth/actions";

// Blocks on the signed-in user under cacheComponents; render at request time.
export const instant = false;

export default async function AccountPage() {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  return (
    <div className="flex flex-1 items-center justify-center bg-zinc-50 px-4 py-16 dark:bg-black">
      <div className="w-full max-w-md rounded-2xl border border-black/[.08] bg-white p-8 shadow-sm dark:border-white/[.1] dark:bg-zinc-950">
        <h1 className="text-xl font-semibold tracking-tight text-black dark:text-zinc-50">
          Your account
        </h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          Signed in as{" "}
          <span className="font-medium text-black dark:text-zinc-50">
            {user.email}
          </span>
        </p>

        <div className="mt-6 flex flex-col gap-3">
          <Link
            href="/account/update-password"
            className="flex h-10 items-center justify-center rounded-lg border border-black/[.1] px-4 text-sm font-medium transition-colors hover:bg-black/[.04] dark:border-white/[.12] dark:hover:bg-white/[.06]"
          >
            Change password
          </Link>
          <form action={signOut}>
            <button
              type="submit"
              className="flex h-10 w-full items-center justify-center rounded-lg bg-foreground px-4 text-sm font-medium text-background transition-colors hover:bg-[#383838] dark:hover:bg-[#ccc]"
            >
              Sign out
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
