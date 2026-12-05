/**
 * Where a file lives in the bucket.
 *
 * The tenancy is in the path — the bucket policies match on the first
 * segment — so a path built by hand somewhere else is a path that can
 * be built wrong. One function, and it is pure, so the shape is
 * testable without a bucket.
 *
 *   {workspaceId}/{projectId}/{file}   a project's file
 *   {workspaceId}/studio/{file}        the studio's own
 */
export function storagePath(
  workspaceId: string,
  projectId: string | null,
  fileName: string,
): string {
  return `${workspaceId}/${projectId ?? "studio"}/${safeName(fileName)}`;
}

/**
 * A file name that cannot climb out of its folder or collide with
 * yesterday's upload of the same thing.
 */
export function safeName(fileName: string): string {
  const cleaned = fileName
    .normalize("NFKD")
    .replace(/[^\w.\- ]+/g, "")
    .replace(/\s+/g, "-")
    .replace(/^[.\-]+/, "")
    .slice(-120);
  const stamp = Date.now().toString(36);
  return cleaned ? `${stamp}-${cleaned}` : `${stamp}-file`;
}

/** Is this path inside that workspace, and that project? */
export function isWithin(
  path: string,
  workspaceId: string,
  projectId: string | null,
): boolean {
  const [ws, scope] = path.split("/");
  return ws === workspaceId && scope === (projectId ?? "studio");
}
