import { getViewer } from "@/lib/session";
import { Icon } from "@/components/icons";
import { ThemeSwitch } from "@/components/theme-switch";
import { signOut } from "@/app/auth/actions";

/**
 * The bottom of the sidebar: who you are and which workspace this is.
 *
 * It reads cookies, so it streams in behind a Suspense boundary rather
 * than blocking the shell — with cacheComponents on, that is not a
 * preference, it is the only way the page builds.
 */
export async function Identity() {
  const viewer = await getViewer();

  return (
    <>
      <div className="flex items-center gap-4 rounded-lg px-3 py-2.5 text-body text-muted">
        <Icon name="settings" />
        Settings
      </div>
      <ThemeSwitch />
      <div className="mt-3 border-t border-border px-3 pt-4">
        <p className="text-subhead font-semibold text-text">
          {viewer?.email ?? "Not signed in"}
        </p>
        <p className="text-small text-muted">
          {viewer ? viewer.workspaceName : "No workspace yet"}
        </p>
        {viewer ? (
          <form action={signOut}>
            <button type="submit" className="mt-2 text-small text-muted hover:text-text">
              Sign out
            </button>
          </form>
        ) : null}
      </div>
    </>
  );
}

export function IdentityPending() {
  return (
    <div className="mt-3 border-t border-border px-3 pt-4">
      <div className="h-4 w-28 animate-pulse rounded bg-subtle" />
      <div className="mt-2 h-3 w-20 animate-pulse rounded bg-subtle" />
    </div>
  );
}
