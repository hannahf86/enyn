import { connection } from "next/server";
import { getViewer } from "@/lib/session";
import { firstName } from "@/lib/dashboard";
import { DEMO_NAME } from "@/lib/demo";

/**
 * "Hello Hannah", and the date.
 *
 * Its own boundary because it reads both the clock and the session, and
 * neither can be part of a prerendered shell — a greeting baked into
 * one would still say Tuesday on Wednesday.
 */
export async function Greeting() {
  await connection();
  const viewer = await getViewer();

  return (
    <div>
      <p className="text-small uppercase tracking-wider text-muted">
        {new Intl.DateTimeFormat("en-GB", {
          weekday: "long", day: "numeric", month: "long",
          timeZone: "Europe/London",
        }).format(new Date())}
      </p>
      <h1 className="mt-2 text-display font-semibold">
        Hello{" "}
        {viewer
          ? firstName(viewer.displayName, viewer.email)
          : /* Nobody signed in: the rest of the screen is demo data, so
               the greeting is too, rather than "Hello there". */
            DEMO_NAME}
      </h1>
      <p className="mt-2 text-subhead text-muted">
        Here is your week.
      </p>
    </div>
  );
}

export function GreetingPending() {
  return (
    <div>
      <div className="h-4 w-40 animate-pulse rounded bg-subtle" />
      <div className="mt-3 h-8 w-56 animate-pulse rounded bg-subtle" />
      <div className="mt-3 h-5 w-32 animate-pulse rounded bg-subtle" />
    </div>
  );
}
