import Link from "next/link";
import { ArrowLeft, Check } from "lucide-react";

import { CONTACT_EMAIL, LEGAL_UPDATED, SITE_NAME } from "@/lib/site";

interface LegalLayoutProps {
  title: string;
  intro: string;
  children: React.ReactNode;
}

export function LegalLayout({ title, intro, children }: LegalLayoutProps) {
  const needsContactEmail = CONTACT_EMAIL.endsWith("example.com") && process.env.NODE_ENV !== "production";

  return (
    <div className="min-h-svh bg-background text-foreground">
      <header className="border-b">
        <div className="mx-auto flex h-16 w-full max-w-3xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5 font-bold tracking-tight">
            <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Check className="size-4" />
            </span>
            {SITE_NAME}
          </Link>
          <Link href="/" className="flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground">
            <ArrowLeft className="size-4" /> Back to home
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
        {needsContactEmail && (
          <div role="alert" className="mb-8 rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm">
            <strong>Set your contact email.</strong> Open <code>lib/site.ts</code> and replace <code>CONTACT_EMAIL</code>. This
            note only shows while you are developing.
          </div>
        )}

        <h1 className="text-balance text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
        <p className="mt-3 text-sm text-muted-foreground">Last updated {LEGAL_UPDATED}</p>
        <p className="mt-6 text-balance text-lg text-muted-foreground">{intro}</p>

        <div className="mt-12 space-y-10">{children}</div>

        <p className="mt-14 border-t pt-6 text-sm text-muted-foreground">
          Questions? Write to{" "}
          <a href={`mailto:${CONTACT_EMAIL}`} className="font-medium text-foreground underline underline-offset-4">
            {CONTACT_EMAIL}
          </a>
          . Also see our{" "}
          <Link href="/privacy" className="underline underline-offset-4 hover:text-foreground">
            Privacy Policy
          </Link>{" "}
          and{" "}
          <Link href="/terms" className="underline underline-offset-4 hover:text-foreground">
            Terms of Service
          </Link>
          .
        </p>
      </main>
    </div>
  );
}

export function LegalSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3 leading-relaxed text-muted-foreground [&_a]:text-foreground [&_a]:underline [&_a]:underline-offset-4 [&_li]:pl-1 [&_strong]:font-semibold [&_strong]:text-foreground [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5">
      <h2 className="text-xl font-semibold tracking-tight text-foreground">{title}</h2>
      {children}
    </section>
  );
}