// Update password page
// Reached from the password-reset link (an active recovery session is required,
// which the callback route establishes) or from the account page.
"use client";

import { useActionState } from "react";
import { updatePassword, type AuthState } from "@/app/auth/actions";
import { AuthShell } from "@/components/auth/auth-shell";
import { Field, FormMessage, SubmitButton } from "@/components/auth/ui";

export default function UpdatePasswordPage() {
  const [state, action, pending] = useActionState<AuthState, FormData>(
    updatePassword,
    {},
  );

  return (
    <AuthShell title="Set a new password" subtitle="Choose a password of at least 8 characters">
      <form action={action} className="space-y-4">
        <Field
          label="New password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
        />
        <Field
          label="Confirm password"
          name="confirm"
          type="password"
          autoComplete="new-password"
          required
        />
        <FormMessage state={state} />
        <SubmitButton pending={pending}>Update password</SubmitButton>
      </form>
    </AuthShell>
  );
}
