// Signup page
// Creates an account and triggers the email confirmation flow.
"use client";

import { useActionState } from "react";
import Link from "next/link";
import { signup, type AuthState } from "@/app/auth/actions";
import { AuthShell } from "@/components/auth/auth-shell";
import { Field, FormMessage, SubmitButton } from "@/components/auth/ui";

export default function SignupPage() {
  const [state, action, pending] = useActionState<AuthState, FormData>(signup, {});

  return (
    <AuthShell
      title="Create your account"
      subtitle="Start using Enyn"
      footer={
        <>
          Already have an account?{" "}
          <Link className="font-medium text-foreground underline" href="/login">
            Sign in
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
          autoComplete="new-password"
          required
        />
        <FormMessage state={state} />
        <SubmitButton pending={pending}>Sign up</SubmitButton>
      </form>
    </AuthShell>
  );
}
