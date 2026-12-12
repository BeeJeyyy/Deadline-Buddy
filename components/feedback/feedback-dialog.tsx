"use client";

import { useEffect, useState, useTransition } from "react";
import { usePathname } from "next/navigation";
import { CircleCheck, Clock } from "lucide-react";

import { getFeedbackCooldown, sendFeedback, type FeedbackCategory } from "@/app/dashboard/feedback-actions";
import { SegmentedControl } from "@/components/shared/segmented-control";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const MAX_LENGTH = 1000;

const CATEGORIES = [
  { value: "bug", label: "Bug" },
  { value: "idea", label: "Idea" },
  { value: "other", label: "Other" },
] as const;

const PLACEHOLDERS: Record<FeedbackCategory, string> = {
  bug: "What went wrong? What did you expect to happen?",
  idea: "What would make Deadline Buddy better for your group?",
  other: "Tell us anything.",
};

/** 272 → "4:32", 3600 → "1:00:00" */
function formatCountdown(totalSeconds: number) {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, "0")}:${seconds}` : `${minutes}:${seconds}`;
}

interface FeedbackDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function FeedbackDialog({ open, onOpenChange }: FeedbackDialogProps) {
  const pathname = usePathname();
  const [category, setCategory] = useState<FeedbackCategory>("idea");
  const [message, setMessage] = useState("");
  const [includePage, setIncludePage] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [isPending, startTransition] = useTransition();

  // Cooldown: the moment (in ms) when this person may send again, and a clock that ticks while we wait.
  const [deadline, setDeadline] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const remaining = deadline === null ? 0 : Math.max(0, Math.ceil((deadline - now) / 1000));

  const startCooldown = (seconds: number) => {
    const current = Date.now();
    setNow(current);
    setDeadline(seconds > 0 ? current + seconds * 1000 : null);
  };

  // Every time the dialog opens, ask the database how long is left.
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    getFeedbackCooldown()
      .then((seconds) => {
        if (!cancelled) startCooldown(seconds);
      })
      .catch(() => {
        /* can't check: show the form, the database still enforces the wait */
      });
    return () => {
      cancelled = true;
    };
  }, [open]);

  // Tick while there is something to wait for. Stops by itself at 0:00.
  useEffect(() => {
    if (deadline === null) return;
    const id = setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (current >= deadline) setDeadline(null);
    }, 500);
    return () => clearInterval(id);
  }, [deadline]);

  const close = (next: boolean) => {
    if (isPending) return;
    onOpenChange(next);
    if (!next) {
      setTimeout(() => {
        setSent(false);
        setMessage("");
        setError(null);
      }, 200);
    }
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await sendFeedback(category, message, includePage ? pathname : null);
      if (!result.ok) {
        if (result.cooldownSeconds && result.cooldownSeconds > 0) {
          startCooldown(result.cooldownSeconds); // the countdown screen explains it, no red error needed
        } else {
          setError(result.error);
        }
        return;
      }
      setSent(true);
      startCooldown(result.cooldownSeconds ?? 0);
    });
  };

  const cooling = remaining > 0 && !sent;

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="rounded-2xl sm:max-w-md">
        {sent ? (
          <div className="space-y-5 py-2 text-center">
            <CircleCheck className="mx-auto size-10" />
            <DialogHeader className="items-center text-center">
              <DialogTitle className="text-xl font-bold">Thank you!</DialogTitle>
              <DialogDescription>We read every message. It helps us make the app better for your group.</DialogDescription>
            </DialogHeader>
            {remaining > 0 && <p className="text-xs text-muted-foreground">You can send another message in {formatCountdown(remaining)}.</p>}
            <Button onClick={() => close(false)} className="h-11 w-full rounded-xl">
              Close
            </Button>
          </div>
        ) : cooling ? (
          <div className="space-y-5 py-2 text-center">
            <Clock className="mx-auto size-10" />
            <DialogHeader className="items-center text-center">
              <DialogTitle className="text-xl font-bold">Please wait a moment</DialogTitle>
              <DialogDescription>
                You just sent us feedback. To keep Deadline Buddy fast for everyone, you can send another message in:
              </DialogDescription>
            </DialogHeader>
            <p role="timer" aria-live="off" className="text-4xl font-bold tabular-nums">
              {formatCountdown(remaining)}
            </p>
            <Button onClick={() => close(false)} className="h-11 w-full rounded-xl">
              Close
            </Button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-5">
            <DialogHeader>
              <DialogTitle className="text-xl font-bold">Send feedback</DialogTitle>
              <DialogDescription>Found a bug or have an idea? Tell us. It only takes a minute.</DialogDescription>
            </DialogHeader>

            <SegmentedControl kind="options" label="Type of feedback" options={CATEGORIES} value={category} onChange={setCategory} className="w-full [&>button]:flex-1" />

            <div className="space-y-2">
              <label htmlFor="feedback-message" className="sr-only">
                Your message
              </label>
              <textarea
                id="feedback-message"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                maxLength={MAX_LENGTH}
                rows={5}
                autoFocus
                disabled={isPending}
                placeholder={PLACEHOLDERS[category]}
                className="w-full resize-none rounded-xl border bg-background px-3 py-2.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <label className="flex cursor-pointer items-center gap-2">
                  <input type="checkbox" checked={includePage} onChange={(e) => setIncludePage(e.target.checked)} className="size-4 accent-primary" />
                  Include the page I&apos;m on
                </label>
                <span aria-live="polite">
                  {message.length}/{MAX_LENGTH}
                </span>
              </div>
            </div>

            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button type="button" variant="outline" onClick={() => close(false)} disabled={isPending}>
                Cancel
              </Button>
              <Button type="submit" disabled={isPending || message.trim() === ""}>
                {isPending ? "Sending…" : "Send feedback"}
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}