import { getViewer } from "@/lib/session";
import { Icon } from "@/components/icons";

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
      <div className="flex items-center gap-4 rounded-lg px-3 py-2.5 text-body text-muted">
        <Icon name="sun" />
        Light workspace
      </div>
      <div className="mt-3 border-t border-border px-3 pt-4">
        <p className="text-subhead font-semibold text-text">
          {viewer?.email ?? "Not signed in"}
        </p>
        <p className="text-small text-muted">
          {viewer ? viewer.workspaceName : "No workspace yet"}
        </p>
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
