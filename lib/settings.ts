import "server-only";
import { connection } from "next/server";
import { db } from "./supabase/server";
import { getViewer } from "./session";

export type Settings = {
  businessName: string;
  tradingAs: string;
  email: string;
  phone: string;
  website: string;
  address: string;
  vatNumber: string;
  companyNumber: string;
  bankName: string;
  accountName: string;
  accountNumber: string;
  sortCode: string;
  paymentTerms: string;
  invoiceFooter: string;
  logoUrl: string;
  brandColour: string;
  invoicePrefix: string;
  currency: string;
  taxPct: number;
};

export type Stage = { id: string; key: string; name: string };

export type Area = { id: string; key: string; name: string };

export type WorkingDay = {
  weekday: number;
  label: string;
  workMins: number;
  breakMins: number;
  /**
   * The kind of work this day is for, or null for any.
   *
   * This is the setting the schedule is built on: a design task goes
   * to a design day. A day left open takes whatever is due.
   */
  areaId: string | null;
};

/** What a new workspace gets, so the signed-out form is not empty. */
const DEMO_AREAS: Area[] = [
  { id: "a1", key: "design", name: "Design" },
  { id: "a2", key: "development", name: "Development" },
  { id: "a3", key: "admin", name: "Admin" },
];

export const WEEKDAY_NAMES = [
  "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday",
];

export type SettingsPage = {
  /** Null when there is no database yet — the form shows, saving does not. */
  live: boolean;
  workspaceName: string;
  settings: Settings;
  stages: Stage[];
  areas: Area[];
  days: WorkingDay[];
};

const BLANK: Settings = {
  businessName: "", tradingAs: "", email: "", phone: "", website: "", address: "",
  vatNumber: "", companyNumber: "", bankName: "", accountName: "", accountNumber: "",
  sortCode: "", paymentTerms: "", invoiceFooter: "", logoUrl: "",
  brandColour: "#5850E8", invoicePrefix: "", currency: "GBP", taxPct: 25,
};

const DEMO: Settings = {
  ...BLANK,
  businessName: "Alex Morgan", tradingAs: "AM Studio",
  email: "hello@alexmorgan.studio", phone: "+44 7700 900100",
  website: "alexmorgan.studio", address: "12 Fossgate\nYork\nYO1 9TA",
  vatNumber: "", companyNumber: "", bankName: "Monzo",
  accountName: "A Morgan", accountNumber: "••••3921", sortCode: "04-00-04",
  paymentTerms: "Payment within 14 days, by bank transfer.",
  invoiceFooter: "Thank you — it is good to work with you.",
  invoicePrefix: "AM", taxPct: 25,
};

export async function loadSettings(): Promise<SettingsPage> {
  await connection();
  const viewer = await getViewer();

  if (!viewer) {
    return {
      live: false,
      workspaceName: "Your studio",
      settings: DEMO,
      stages: [
        { id: "s1", key: "discovery", name: "Discovery" },
        { id: "s2", key: "design", name: "Design" },
        { id: "s3", key: "build", name: "Build" },
        { id: "s4", key: "handover", name: "Handover" },
      ],
      areas: DEMO_AREAS,
      days: WEEKDAY_NAMES.map((label, i) => ({
        weekday: i + 1,
        label,
        workMins: i < 5 ? 420 : 0,
        breakMins: i < 5 ? 60 : 0,
        areaId: DEMO_AREAS[[0, 0, 1, 1, 2, -1, -1][i]]?.id ?? null,
      })),
    };
  }

  const supabase = await db();
  const [settings, stages, areas, days] = await Promise.all([
    supabase.from("workspace_settings").select("*").maybeSingle(),
    supabase.from("stages").select("id, key, name").order("order_index"),
    supabase.from("areas").select("id, key, name").order("order_index"),
    supabase.from("working_days").select("weekday, work_mins, break_mins, area_id")
      .order("weekday"),
  ]);

  /* eslint-disable @typescript-eslint/no-explicit-any */
  const s = (settings.data ?? {}) as any;
  return {
    live: true,
    workspaceName: viewer.workspaceName,
    settings: {
      businessName: s.business_name ?? "", tradingAs: s.trading_as ?? "",
      email: s.email ?? "", phone: s.phone ?? "", website: s.website ?? "",
      address: s.address ?? "", vatNumber: s.vat_number ?? "",
      companyNumber: s.company_number ?? "", bankName: s.bank_name ?? "",
      accountName: s.account_name ?? "", accountNumber: s.account_number ?? "",
      sortCode: s.sort_code ?? "", paymentTerms: s.payment_terms ?? "",
      invoiceFooter: s.invoice_footer ?? "", logoUrl: s.logo_url ?? "",
      brandColour: s.brand_colour ?? BLANK.brandColour,
      invoicePrefix: s.invoice_prefix ?? "",
      currency: s.currency ?? "GBP",
      taxPct: Number(s.tax_set_aside_pct ?? 25),
    },
    stages: ((stages.data ?? []) as any[]).map((st) => ({
      id: st.id, key: st.key, name: st.name,
    })),
    areas: ((areas.data ?? []) as any[]).map((a) => ({
      id: a.id, key: a.key, name: a.name,
    })),
    days: WEEKDAY_NAMES.map((label, i) => {
      const row = ((days.data ?? []) as any[]).find((d) => d.weekday === i + 1);
      return {
        weekday: i + 1,
        label,
        workMins: row?.work_mins ?? 0,
        breakMins: row?.break_mins ?? 0,
        areaId: row?.area_id ?? null,
      };
    }),
  };
  /* eslint-enable @typescript-eslint/no-explicit-any */
}
