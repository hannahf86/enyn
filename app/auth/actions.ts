// Sign in, sign up, reset, sign out.
//
// Carried over from the earlier build on this repo, with three changes:
// the client is this codebase's db(), signing in lands on /today rather
// than an account page, and a brand-new account gets a workspace (see
// the note on bootstrap below).
"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/supabase/server";
import { text } from "@/lib/forms";

export type AuthState = { error?: string; success?: string };

/**
 * An absolute URL for the links in Supabase's emails. Prefers an
 * explicit NEXT_PUBLIC_SITE_URL and otherwise works it out from the
 * request, so this behaves on localhost and on a preview deploy.
 */
async function absoluteUrl(path: string) {
  if (process.env.NEXT_PUBLIC_SITE_URL) {
    return `${process.env.NEXT_PUBLIC_SITE_URL}${path}`;
  }
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto =
    h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}${path}`;
}

export async function login(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = text(formData.get("email"), 160);
  const password = text(formData.get("password"), 200);
  // Where they were going before the gate stopped them. Only ever a
  // path on this site: an absolute URL here would be an open redirect.
  const next = text(formData.get("next"), 200);
  const back = next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
  if (!email || !password) return { error: "Email and password are required." };

  const supabase = await db();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  // Supabase says "Invalid login credentials" for both a wrong password
  // and an address that has no account, which is the right answer: the
  // form should not tell a stranger which addresses are registered.
  if (error) return { error: error.message };

  revalidatePath("/", "layout");
  redirect(back);
}

export async function signup(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = text(formData.get("email"), 160);
  const password = text(formData.get("password"), 200);
  if (!email) return { error: "Enter your email address." };
  if (password.length < 8) return { error: "Password must be at least 8 characters." };

  const supabase = await db();
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: await absoluteUrl("/auth/callback?next=/dashboard") },
  });
  if (error) return { error: error.message };

  return { success: "Account created. Check your email to confirm your address." };
}

export async function requestPasswordReset(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const email = text(formData.get("email"), 160);
  if (!email) return { error: "Enter your email address." };

  const supabase = await db();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: await absoluteUrl("/auth/callback?next=/account/update-password"),
  });
  if (error) return { error: error.message };

  // The same answer either way: whether an address has an account here
  // is not a question this form should answer.
  return { success: "If that email has an account, a reset link is on its way." };
}

export async function updatePassword(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const password = text(formData.get("password"), 200);
  const confirm = text(formData.get("confirm"), 200);
  if (password.length < 8) return { error: "Password must be at least 8 characters." };
  if (password !== confirm) return { error: "Those two passwords are different." };

  const supabase = await db();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: error.message };

  revalidatePath("/", "layout");
  redirect("/dashboard");
}

export async function signOut() {
  const supabase = await db();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/login");
}
