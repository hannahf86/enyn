/**
 * Reading a form, on the server.
 *
 * The form is never the boundary. A `maxlength` in the markup is a
 * courtesy to someone typing; anything can POST here, so every value is
 * trimmed, bounded and checked again on this side. Pure, so the rules
 * can be tested without a request.
 */
export function text(value: FormDataEntryValue | null, max = 200): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, max);
}

/** Null rather than empty string, so the column stays honest. */
export function optional(value: FormDataEntryValue | null, max = 200): string | null {
  return text(value, max) || null;
}

export function percent(value: FormDataEntryValue | null, fallback = 25): number {
  const n = Number(text(value, 10));
  if (!Number.isFinite(n)) return fallback;
  return Math.min(100, Math.max(0, Math.round(n * 100) / 100));
}

/**
 * A hex colour, or the default.
 *
 * This one ends up in an inline style on a printed invoice, so a value
 * that is not six hex digits does not go anywhere near it.
 */
export function hexColour(value: FormDataEntryValue | null, fallback = "#5850E8"): string {
  const raw = text(value, 7);
  return /^#[0-9a-fA-F]{6}$/.test(raw) ? raw.toUpperCase() : fallback;
}

/**
 * Three letters, upper case. Anything else is not a currency.
 *
 * Read generously and *then* checked, never truncated first: cutting
 * "pounds" to three characters produces "POU", which passes a
 * three-letter test and is not a currency. Validate the whole thing.
 */
export function currency(value: FormDataEntryValue | null, fallback = "GBP"): string {
  const raw = text(value, 32).toUpperCase();
  return /^[A-Z]{3}$/.test(raw) ? raw : fallback;
}

/**
 * Hours in, minutes out.
 *
 * The form asks for hours because that is how people talk about a day;
 * everything downstream counts in minutes because that is how a
 * calendar does. Half hours survive the trip; a day longer than
 * twenty-four does not.
 */
export function minutes(value: FormDataEntryValue | null, fallback = 0): number {
  const n = Number(text(value, 10));
  if (!Number.isFinite(n) || n < 0) return fallback;
  return Math.min(1440, Math.round(n * 60));
}
