// Forgot password page
// Sends a password-reset email. The link lands on /auth/callback, which
// establishes a session and forwards to /account/update-password.
"use client";

import { useActionState } from "react";
import Link from "next/link";
import { requestPasswordReset, type AuthState } from "@/app/auth/actions";
import { AuthShell } from "@/components/auth/auth-shell";
import { Field, FormMessage, SubmitButton } from "@/components/auth/ui";

export default function ForgotPasswordPage() {
  const [state, action, pending] = useActionState<AuthState, FormData>(
    requestPasswordReset,
    {},
  );

  return (
    <AuthShell
      title="Reset your password"
      subtitle="We'll email you a link to set a new one"
      footer={
        <Link className="font-medium text-foreground underline" href="/login">
          Back to sign in
        </Link>
      }
    >
      <form action={action} className="space-y-4">
        <Field label="Email" name="email" type="email" autoComplete="email" required />
        <FormMessage state={state} />
        <SubmitButton pending={pending}>Send reset link</SubmitButton>
      </form>
    </AuthShell>
  );
}
