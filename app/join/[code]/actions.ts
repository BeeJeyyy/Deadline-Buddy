"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

const AUTH_CALLBACK_PATH = "/auth/callback";

export async function signInWithGoogleForInvite(code: string) {
  const headerList = await headers();
  const host = headerList.get("x-forwarded-host") ?? headerList.get("host");
  const protocol = headerList.get("x-forwarded-proto") ?? (host?.startsWith("localhost") ? "http" : "https");
  const origin = headerList.get("origin") ?? `${protocol}://${host}`;

  (await cookies()).set("pending_invite", code, {
    path: "/",
    maxAge: 60 * 60,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${origin}${AUTH_CALLBACK_PATH}` },
  });

  if (error || !data.url) redirect(`/join/${encodeURIComponent(code)}`);
  redirect(data.url);
}