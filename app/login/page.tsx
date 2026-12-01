"use client";

import { Suspense, useActionState } from "react";
import Link from "next/link";
import { NextField } from "@/components/auth/next-field";
import { login, type AuthState } from "@/app/auth/actions";
import { AuthShell, Field, FormMessage, SubmitButton } from "@/components/auth/ui";

export default function Page() {
  const [state, action, pending] = useActionState<AuthState, FormData>(login, {});

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to Enyn."
      footer={
        <>
          <Link className="text-link" href="/forgot-password">Forgotten your password?</Link>
          {" · "}
          <Link className="text-link" href="/signup">Create an account</Link>
        </>
      }
    >
      <form action={action} className="space-y-5">
        <Suspense fallback={null}>
          <NextField />
        </Suspense>
        <Field label="Email" name="email" type="email" autoComplete="email" required />
        <Field label="Password" name="password" type="password" autoComplete="current-password" required />
        <FormMessage state={state} />
        <SubmitButton pending={pending}>Sign in</SubmitButton>
      </form>
    </AuthShell>
  );
}
