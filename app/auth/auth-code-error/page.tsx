// Auth error page
// Shown when an email confirmation or password-reset link is invalid or expired.
import Link from "next/link";
import { AuthShell } from "@/components/auth/auth-shell";

export default function AuthCodeErrorPage() {
  return (
    <AuthShell
      title="Link expired"
      subtitle="That sign-in link is invalid or has already been used."
      footer={
        <Link className="font-medium text-foreground underline" href="/login">
          Back to sign in
        </Link>
      }
    >
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        Request a new link from the sign in or forgot-password screen and try
        again.
      </p>
    </AuthShell>
  );
}
