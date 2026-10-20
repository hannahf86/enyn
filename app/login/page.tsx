// Login page
// Email + password sign in. Links out to signup and password reset.
"use client";

import { useActionState } from "react";
import Link from "next/link";
import { login, type AuthState } from "@/app/auth/actions";
import { AuthShell } from "@/components/auth/auth-shell";
import { Field, FormMessage, SubmitButton } from "@/components/auth/ui";

export default function LoginPage() {
  const [state, action, pending] = useActionState<AuthState, FormData>(login, {});

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to your Enyn account"
      footer={
        <>
          Don&apos;t have an account?{" "}
          <Link className="font-medium text-foreground underline" href="/signup">
            Sign up
          </Link>
        </>
      }
    >
      <form action={action} className="space-y-4">
        <Field label="Email" name="email" type="email" autoComplete="email" required />
        <Field
          label="Password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
        <div className="-mt-2 text-right">
          <Link
            href="/forgot-password"
            className="text-xs text-zinc-600 underline dark:text-zinc-400"
          >
            Forgot password?
          </Link>
        </div>
        <FormMessage state={state} />
        <SubmitButton pending={pending}>Sign in</SubmitButton>
      </form>
    </AuthShell>
  );
}
