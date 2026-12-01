"use client";

import { useActionState } from "react";
import { updatePassword, type AuthState } from "@/app/auth/actions";
import { AuthShell, Field, FormMessage, SubmitButton } from "@/components/auth/ui";

export default function Page() {
  const [state, action, pending] = useActionState<AuthState, FormData>(updatePassword, {});

  return (
    <AuthShell
      title="Choose a new password"
      subtitle="You are signed in from the link in your email."
    >
      <form action={action} className="space-y-5">
        <Field label="New password" name="password" type="password" autoComplete="new-password" required hint="At least eight characters." />
        <Field label="And again" name="confirm" type="password" autoComplete="new-password" required />
        <FormMessage state={state} />
        <SubmitButton pending={pending}>Save password</SubmitButton>
      </form>
    </AuthShell>
  );
}
