"use client";

import { useActionState } from "react";
import Link from "next/link";
import { requestPasswordReset, type AuthState } from "@/app/auth/actions";
import { AuthShell, Field, FormMessage, SubmitButton } from "@/components/auth/ui";

export default function Page() {
  const [state, action, pending] = useActionState<AuthState, FormData>(requestPasswordReset, {});

  return (
    <AuthShell
      title="Reset your password"
      subtitle="We will email you a link."
      footer={
        <>
          Remembered it? <Link className="text-link" href="/login">Sign in</Link>
        </>
      }
    >
      <form action={action} className="space-y-5">
        <Field label="Email" name="email" type="email" autoComplete="email" required />
        <FormMessage state={state} />
        <SubmitButton pending={pending}>Send the link</SubmitButton>
      </form>
    </AuthShell>
  );
}
