import { connection } from "next/server";

/**
 * Today's date, which is not a constant.
 *
 * With Cache Components, reading the clock while prerendering is a build
 * error — and rightly: a date baked into a static shell is wrong from
 * midnight onwards. connection() marks this as request-time, so it
 * streams in behind its boundary.
 *
 * The zone is named, always. Vercel runs in UTC and the browser does
 * not, so an unnamed zone shows two different days either side of a
 * hydration for anyone working late.
 */
export async function TodayDate() {
  await connection();

  return (
    <>
      {new Intl.DateTimeFormat("en-GB", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "Europe/London",
      })
        .format(new Date())
        .toUpperCase()}
    </>
  );
}
