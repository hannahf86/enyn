import Link from "next/link";
import { AuthShell } from "@/components/auth/ui";

export default function Page() {
  return (
    <AuthShell
      title="That link did not work"
      subtitle="Email links expire, and each one can only be used once."
    >
      <p className="text-body text-muted">
        Ask for a new one and it should be along shortly.
      </p>
      <p className="mt-5 text-body">
        <Link className="text-link" href="/forgot-password">
          Send another link
        </Link>
        {" · "}
        <Link className="text-link" href="/login">
          Back to sign in
        </Link>
      </p>
    </AuthShell>
  );
}
