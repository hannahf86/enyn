"use client";

import { useSearchParams } from "next/navigation";

/**
 * Carries ?next= through the sign-in form.
 *
 * Its own component behind its own Suspense boundary because
 * useSearchParams is URL data: with Cache Components, reading it
 * outside one stops the login page being part of the static shell.
 */
export function NextField() {
  return <input type="hidden" name="next" value={useSearchParams().get("next") ?? ""} />;
}
