"use client";

import { useActionState } from "react";
import Link from "next/link";
import { signup, type AuthState } from "@/app/auth/actions";
import { AuthShell, Field, FormMessage, SubmitButton } from "@/components/auth/ui";

export default function Page() {
  const [state, action, pending] = useActionState<AuthState, FormData>(signup, {});

  return (
    <AuthShell
      title="Set up your studio"
      subtitle="One account, one workspace."
      footer={
        <>
          Already have an account? <Link className="text-link" href="/login">Sign in</Link>
        </>
      }
    >
      <form action={action} className="space-y-5">
        <Field label="Email" name="email" type="email" autoComplete="email" required />
        <Field
          label="Password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          hint="At least eight characters."
        />
        <FormMessage state={state} />
        <SubmitButton pending={pending}>Create account</SubmitButton>
      </form>
    </AuthShell>
  );
}
