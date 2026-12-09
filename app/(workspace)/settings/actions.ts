"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/supabase/server";
import { currency, hexColour, optional, percent, text } from "@/lib/forms";
import { minutes } from "@/lib/forms";

export type Saved = { ok: boolean; message: string };

/**
 * Which workspace is written comes from the session, never the form.
 * There is no workspace id in any of these payloads and there must not
 * be: row-level security would refuse a forged one, but the route
 * should not be asking in the first place.
 */
async function client() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return null;
  const supabase = await db();
  const { data: { user } } = await supabase.auth.getUser();
  return user ? supabase : null;
}

const NO_DATABASE: Saved = {
  ok: false,
  message: "No database yet, so nothing was saved. The form works; point .env.local at Supabase.",
};

export async function saveBusiness(_prev: Saved | null, form: FormData): Promise<Saved> {
  // Checked before the database is even reached. Validation is a rule
  // about the data, not a side effect of storing it — and this way the
  // rules can be demonstrated before there is anywhere to store it.
  const name = text(form.get("businessName"), 120);
  if (!name) {
    return { ok: false, message: "A business name is the one thing an invoice cannot do without." };
  }

  const supabase = await client();
  if (!supabase) return NO_DATABASE;

  const { error } = await supabase.from("workspace_settings").update({
    business_name: name,
    trading_as: optional(form.get("tradingAs"), 120),
    email: optional(form.get("email"), 160),
    phone: optional(form.get("phone"), 40),
    website: optional(form.get("website"), 160),
    address: optional(form.get("address"), 400),
    vat_number: optional(form.get("vatNumber"), 40),
    company_number: optional(form.get("companyNumber"), 40),
    bank_name: optional(form.get("bankName"), 80),
    account_name: optional(form.get("accountName"), 80),
    account_number: optional(form.get("accountNumber"), 40),
    sort_code: optional(form.get("sortCode"), 12),
    payment_terms: optional(form.get("paymentTerms"), 400),
    invoice_footer: optional(form.get("invoiceFooter"), 400),
    logo_url: optional(form.get("logoUrl"), 400),
    brand_colour: hexColour(form.get("brandColour")),
    invoice_prefix: optional(form.get("invoicePrefix"), 8),
    updated_at: new Date().toISOString(),
  }).not("workspace_id", "is", null);

  if (error) return { ok: false, message: error.message };
  revalidatePath("/settings");
  return { ok: true, message: "Saved." };
}

export async function saveMoney(_prev: Saved | null, form: FormData): Promise<Saved> {
  const supabase = await client();
  if (!supabase) return NO_DATABASE;

  const { error } = await supabase.from("workspace_settings").update({
    currency: currency(form.get("currency")),
    tax_set_aside_pct: percent(form.get("taxPct")),
    updated_at: new Date().toISOString(),
  }).not("workspace_id", "is", null);

  if (error) return { ok: false, message: error.message };
  revalidatePath("/settings");
  return { ok: true, message: "Saved." };
}

/**
 * Rename the four stages. Their keys never change — code matches on
 * those, and a renamed key would quietly detach every milestone.
 */
export async function saveStages(_prev: Saved | null, form: FormData): Promise<Saved> {
  const supabase = await client();
  if (!supabase) return NO_DATABASE;

  const { data } = await supabase.from("stages").select("id, key");
  for (const stage of (data ?? []) as { id: string; key: string }[]) {
    const name = text(form.get(`stage-${stage.key}`), 40);
    if (!name) continue;
    const { error } = await supabase.from("stages").update({ name }).eq("id", stage.id);
    if (error) return { ok: false, message: error.message };
  }

  revalidatePath("/settings");
  revalidatePath("/projects");
  return { ok: true, message: "Saved." };
}


/**
 * How long each day is, how much of it is breaks, and what it is for.
 *
 * The planner reads these to decide whether a day can hold what is due
 * on it, so a number typed here is the difference between "that week
 * is fine" and "Wednesday is two hours over". Breaks are clamped to
 * the day: an hour of lunch in a nought-hour Sunday is not a thing.
 *
 * The area is the one that moves work about. Give Monday to design and
 * every design task heads for Monday, whatever day it is due — which
 * is the point, and also why the schedule says so on the task when it
 * has moved one.
 */
export async function saveWorkingDays(
  _prev: Saved | null,
  form: FormData,
): Promise<Saved> {
  const rows = Array.from({ length: 7 }, (_, i) => {
    const weekday = i + 1;
    const work = minutes(form.get(`work-${weekday}`));
    const brk = Math.min(work, minutes(form.get(`break-${weekday}`)));
    // "" is the open day in the select, which is a real answer and has
    // to reach the database as null rather than as an empty uuid.
    const area = String(form.get(`area-${weekday}`) ?? "").trim();
    return { weekday, work_mins: work, break_mins: brk, area_id: area || null };
  });

  const supabase = await client();
  if (!supabase) return NO_DATABASE;

  for (const row of rows) {
    const { error } = await supabase
      .from("working_days")
      .update({
        work_mins: row.work_mins,
        break_mins: row.break_mins,
        area_id: row.area_id,
      })
      .eq("weekday", row.weekday);
    if (error) return { ok: false, message: error.message };
  }

  revalidatePath("/settings");
  revalidatePath("/dashboard");
  return { ok: true, message: "Saved." };
}
