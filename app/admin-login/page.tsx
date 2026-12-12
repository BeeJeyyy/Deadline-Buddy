import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BarChart3, CalendarCheck, CircleAlert, Inbox, ShieldCheck, Users } from "lucide-react";

import { GoogleSignInButton } from "@/components/admin/google-sign-in-button";
import { buttonVariants } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";

import { signInWithGoogle, signOutAdmin } from "./actions";

export const metadata: Metadata = {
  title: "Admin sign in · Deadline Buddy",
  robots: { index: false, follow: false },
};

const FEATURES = [
  { icon: Inbox, text: "Read and triage feedback from your users" },
  { icon: Users, text: "See who signed up and who is still active" },
  { icon: BarChart3, text: "Track groups, tasks and growth at a glance" },
];

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; denied?: string }>;
}) {
  const sp = await searchParams;

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  let isAdmin = false;
  if (auth.user) {
    const { data } = await supabase.rpc("is_site_admin");
    isAdmin = data === true;
  }
  if (isAdmin) redirect("/admin");

  const errorText =
    sp.error === "signin"
      ? "Sign-in didn't finish. Please try again."
      : sp.error === "check"
        ? "We couldn't verify your access right now. Please try again."
        : null;

  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-2">
      {/* Brand panel */}
      <div className="relative hidden overflow-hidden bg-primary p-12 text-primary-foreground lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -right-24 -top-24 size-96 rounded-full bg-primary-foreground/10" />
        <div className="pointer-events-none absolute -bottom-32 -left-16 size-96 rounded-full bg-primary-foreground/5" />

        <div className="relative flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-xl bg-primary-foreground text-primary">
            <CalendarCheck className="size-5" />
          </span>
          <span className="text-lg font-semibold">Deadline Buddy</span>
        </div>

        <div className="relative max-w-md space-y-8">
          <div className="space-y-3">
            <h2 className="text-4xl font-semibold leading-tight tracking-tight">Run Deadline Buddy from one place.</h2>
            <p className="text-primary-foreground/70">The admin console is for the people who look after the app.</p>
          </div>
          <ul className="space-y-4">
            {FEATURES.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-sm">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-foreground/10">
                  <Icon className="size-4" />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-primary-foreground/60">Restricted area · activity may be monitored</p>
      </div>

      {/* Sign-in panel */}
      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-sm space-y-6">
          <div className="flex items-center gap-3 lg:hidden">
            <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <CalendarCheck className="size-5" />
            </span>
            <span className="text-lg font-semibold">Deadline Buddy</span>
          </div>

          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border bg-muted/50 px-2.5 py-1 text-xs font-medium text-muted-foreground">
              <ShieldCheck className="size-3.5" />
              Admin console
            </span>
            <h1 className="text-2xl font-semibold tracking-tight">{auth.user ? "No admin access" : "Welcome back"}</h1>
            <p className="text-sm text-muted-foreground">
              {auth.user
                ? "This account isn't on the admin list."
                : "Sign in with the Google account that was approved as an administrator."}
            </p>
          </div>

          {errorText && (
            <div className="flex items-start gap-2 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-600 dark:text-red-400">
              <CircleAlert className="mt-0.5 size-4 shrink-0" />
              {errorText}
            </div>
          )}

          {auth.user ? (
            <div className="space-y-4">
              <div className="rounded-lg border bg-muted/40 p-3 text-sm">
                <p className="text-muted-foreground">Signed in as</p>
                <p className="break-all font-medium">{auth.user.email}</p>
              </div>
              <form action={signOutAdmin}>
                <button type="submit" className={`${buttonVariants({ variant: "default", size: "lg" })} h-11 w-full`}>
                  Use a different account
                </button>
              </form>
              <Link href="/dashboard" className={`${buttonVariants({ variant: "outline", size: "lg" })} h-11 w-full`}>
                Back to my dashboard
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              <form action={signInWithGoogle}>
                <GoogleSignInButton />
              </form>
              <p className="text-center text-xs text-muted-foreground">
                Only approved administrators can enter. Other accounts are turned away.
              </p>
            </div>
          )}

          <div className="border-t pt-4 text-center">
            <Link href="/" className="text-sm text-muted-foreground hover:text-foreground">
              ← Back to Deadline Buddy
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}