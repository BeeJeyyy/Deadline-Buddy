"use server";

import { headers } from "next/headers";
import { after } from "next/server";

import { friendlyError } from "@/lib/reviews";
import { createClient } from "@/lib/supabase/server";

export type FeedbackCategory = "bug" | "idea" | "other";
export type FeedbackResult =
  | { ok: true; cooldownSeconds?: number }
  | { ok: false; error: string; cooldownSeconds?: number };

/** Seconds until this person may send feedback again (0 = they can send now). Needs 017_feedback_cooldown.sql. */
async function readCooldown(supabase: Awaited<ReturnType<typeof createClient>>): Promise<number> {
  const { data, error } = await supabase.rpc("feedback_cooldown_seconds");
  if (error || typeof data !== "number") return 0; // not set up yet: behave as if there is no wait
  return data;
}

/**
 * Tells the email script "someone just sent feedback, send the thank-you now", so it goes out in seconds instead of
 * waiting for the script's once-a-minute timer. If it is not set up, or fails, nothing breaks: the timer still sends it.
 * Needs FEEDBACK_MAILER_URL and FEEDBACK_MAILER_SECRET in .env.local (server only, never NEXT_PUBLIC_).
 */
async function kickMailer() {
  const url = process.env.FEEDBACK_MAILER_URL;
  const secret = process.env.FEEDBACK_MAILER_SECRET;
  if (!url || !secret) return;
  try {
    await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "text/plain" },
      body: JSON.stringify({ secret }),
      signal: AbortSignal.timeout(20_000),
    });
  } catch (error) {
    console.error("Could not reach the feedback mailer (the timer will still send it):", error);
  }
}

/** Used by the dialog when it opens, so it can show the countdown. */
export async function getFeedbackCooldown(): Promise<number> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return 0;
  return readCooldown(supabase);
}

export async function sendFeedback(category: FeedbackCategory, message: string, page: string | null): Promise<FeedbackResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Please sign in again." };

  const userAgent = (await headers()).get("user-agent");
  const { error } = await supabase.rpc("send_feedback", {
    p_category: category,
    p_message: message,
    p_page: page,
    p_user_agent: userAgent,
  });

  if (error) {
    console.error("send_feedback failed:", error);
    if (error.code === "PGRST202" || error.code === "42883") {
      return { ok: false, error: "Feedback isn’t set up in the database yet. Run the 014_feedback.sql migration." };
    }
    // "Please wait 4:32 before sending more feedback." comes from the cooldown rule: pass the seconds along for the timer.
    const waiting = typeof error.message === "string" && error.message.startsWith("Please wait");
    return {
      ok: false,
      error: friendlyError(error, "Couldn’t send your feedback. Please try again."),
      cooldownSeconds: waiting ? await readCooldown(supabase) : undefined,
    };
  }
  after(kickMailer); // runs after the response is sent, so the person doesn't wait for it
  return { ok: true, cooldownSeconds: await readCooldown(supabase) };
}