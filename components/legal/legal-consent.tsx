import Link from "next/link";

import { cn } from "@/lib/utils";

export function LegalConsent({ className }: { className?: string }) {
  return (
    <p className={cn("text-center text-xs text-muted-foreground", className)}>
      By continuing, you agree to our{" "}
      <Link href="/terms" className="underline underline-offset-4 hover:text-foreground">
        Terms of Service
      </Link>{" "}
      and{" "}
      <Link href="/privacy" className="underline underline-offset-4 hover:text-foreground">
        Privacy Policy
      </Link>
      .
    </p>
  );
}