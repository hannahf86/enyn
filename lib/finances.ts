import "server-only";
import { connection } from "next/server";
import { db } from "./supabase/server";
import { getViewer } from "./session";
import { demoFinances } from "./demo";
import { daysSince, isoDate, londonParts, startOfDay } from "./dates";

export type InvoiceRow = {
  id: string;
  number: string;
  client: string;
  amount: number;
  status: "draft" | "sent" | "paid" | "written_off";
  due: string | null;
  /** Days past due, when it is. Nothing stores "overdue" — it is a date and today. */
  late: number;
  chases: number;
};

export type QuoteRow = {
  id: string;
  number: string;
  client: string;
  title: string;
  amount: number;
  status: string;
  validUntil: string | null;
};

export type ExpenseRow = {
  id: string;
  description: string;
  supplier: string | null;
  amount: number;
  date: string;
  recurring: string | null;
  receipt: boolean;
};

export type Week = { label: string; income: number; outgoings: number };

export type Finances = {
  monthLabel: string;
  income: number;
  outgoings: number;
  owed: number;
  taxPct: number;
  weeks: Week[];
  invoices: InvoiceRow[];
  quotes: QuoteRow[];
  expenses: ExpenseRow[];
  currency: string;
};

/** Which week of the month a date falls in, 0-based. */
function weekOf(day: string): number {
  return Math.min(4, Math.floor((Number(day.slice(8, 10)) - 1) / 7));
}

export async function loadFinances(): Promise<Finances> {
  await connection();
  const now = new Date();
  const viewer = await getViewer();
  if (!viewer) return demoFinances(now);

  const supabase = await db();
  const { y, m } = londonParts(now);
  const monthStart = `${y}-${String(m).padStart(2, "0")}-01`;
  const today = isoDate(startOfDay(now));

  const [invoices, quotes, expenses, settings] = await Promise.all([
    supabase.from("invoices")
      .select("id, number, amount, status, due_date, paid_date, chase_count, clients(name)")
      .order("number", { ascending: false }),
    supabase.from("quotes")
      .select("id, number, title, amount, status, valid_until, clients(name)")
      .in("status", ["draft", "sent"]).order("created_at", { ascending: false }),
    supabase.from("expenses")
      .select("id, description, supplier, amount, spent_on, recurring, receipt_path")
      .order("spent_on", { ascending: false }).limit(20),
    supabase.from("workspace_settings").select("tax_set_aside_pct, currency").maybeSingle(),
  ]);

  /* eslint-disable @typescript-eslint/no-explicit-any */
  const invoiceRows = (invoices.data ?? []) as any[];
  const expenseRows = (expenses.data ?? []) as any[];
  const set = (settings.data ?? null) as any;

  const weeks: Week[] = Array.from({ length: 5 }, (_, i) => ({
    label: `Week ${i + 1}`, income: 0, outgoings: 0,
  }));
  for (const i of invoiceRows) {
    if (i.status === "paid" && i.paid_date >= monthStart) {
      weeks[weekOf(i.paid_date)].income += Number(i.amount);
    }
  }
  for (const e of expenseRows) {
    if (e.spent_on >= monthStart) weeks[weekOf(e.spent_on)].outgoings += Number(e.amount);
  }

  return {
    monthLabel: new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/London", month: "long", year: "numeric",
    }).format(now),
    income: weeks.reduce((n, w) => n + w.income, 0),
    outgoings: weeks.reduce((n, w) => n + w.outgoings, 0),
    owed: invoiceRows
      .filter((i) => i.status === "sent")
      .reduce((n, i) => n + Number(i.amount), 0),
    taxPct: Number(set?.tax_set_aside_pct ?? 25),
    weeks,
    invoices: invoiceRows.map((i): InvoiceRow => ({
      id: i.id, number: i.number, client: i.clients?.name ?? "—",
      amount: Number(i.amount), status: i.status, due: i.due_date,
      late: i.status === "sent" && i.due_date && i.due_date < today
        ? daysSince(new Date(`${i.due_date}T12:00:00Z`), now) : 0,
      chases: i.chase_count ?? 0,
    })),
    quotes: ((quotes.data ?? []) as any[]).map((q): QuoteRow => ({
      id: q.id, number: q.number, client: q.clients?.name ?? "—",
      title: q.title, amount: Number(q.amount), status: q.status,
      validUntil: q.valid_until,
    })),
    expenses: expenseRows.map((e): ExpenseRow => ({
      id: e.id, description: e.description, supplier: e.supplier,
      amount: Number(e.amount), date: e.spent_on, recurring: e.recurring,
      receipt: Boolean(e.receipt_path),
    })),
    currency: set?.currency ?? "GBP",
  };
  /* eslint-enable @typescript-eslint/no-explicit-any */
}
