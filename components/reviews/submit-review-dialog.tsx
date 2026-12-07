"use client";

import { useState, useTransition } from "react";
import { CircleCheck } from "lucide-react";

import { submitForReview } from "@/app/dashboard/review/actions";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { TaskSubmission } from "@/lib/reviews";
import type { Task } from "@/types";
import { ShareMessage } from "./share-messages";

interface SubmitReviewDialogProps {
  task: Task | null;
  existing?: TaskSubmission;
  onClose: () => void;
}

export function SubmitReviewDialog({ task, existing, onClose }: SubmitReviewDialogProps) {
  const waiting = existing?.status === "pending";
  const [step, setStep] = useState<"form" | "share">(waiting ? "share" : "form");
  const [submissionId, setSubmissionId] = useState(waiting ? existing.id : "");
  const [note, setNote] = useState("");
  const [workUrl, setWorkUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const link = typeof window === "undefined" || !submissionId ? "" : `${window.location.origin}/dashboard/review/${submissionId}`;
  const message = task
    ? `Leader, tapos ko na yung “${task.title}”. Check mo nalang dito: ${link}\nThank you!`
    : "";

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!task) return;
    setError(null);

    startTransition(async () => {
      const result = await submitForReview(task.id, note, workUrl);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setSubmissionId(result.submissionId);
      setStep("share");
    });
  };

  return (
    <Dialog open={task !== null} onOpenChange={(open) => !open && !isPending && onClose()}>
      <DialogContent className="rounded-2xl sm:max-w-md">
        {step === "form" ? (
          <form onSubmit={submit} className="space-y-5">
            <DialogHeader>
              <DialogTitle className="text-xl font-bold">Tapos na?</DialogTitle>
              <DialogDescription>
                {existing?.status === "changes_requested"
                  ? "Send it again once you've made the changes."
                  : "Tell your group admin it's ready to check. Only the admin can see what you add here."}
              </DialogDescription>
            </DialogHeader>

            {existing?.status === "changes_requested" && existing.adminComment && (
              <p className="rounded-xl border bg-muted/40 p-3 text-sm">
                <span className="font-semibold">Admin asked: </span>
                {existing.adminComment}
              </p>
            )}

            <div className="space-y-2">
              <Label htmlFor="submit-note">Note for the admin (optional)</Label>
              <textarea
                id="submit-note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={500}
                rows={3}
                disabled={isPending}
                placeholder="e.g. Tapos na ang chapter 1 at 2."
                className="w-full resize-none rounded-xl border bg-background px-3 py-2.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="submit-link">Link to your work (optional)</Label>
              <Input
                id="submit-link"
                type="url"
                inputMode="url"
                value={workUrl}
                onChange={(e) => setWorkUrl(e.target.value)}
                placeholder="https://docs.google.com/…"
                disabled={isPending}
                className="h-11 rounded-xl"
              />
            </div>

            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button type="button" variant="outline" onClick={onClose} disabled={isPending}>
                Cancel
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending ? "Sending…" : "Send to admin"}
              </Button>
            </div>
          </form>
        ) : (
          <div className="space-y-5">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-xl font-bold">
                <CircleCheck className="size-5" /> {waiting && !note && !workUrl ? "Already sent" : "Sent to your admin"}
              </DialogTitle>
              <DialogDescription>
                Now tell your group. The link below opens for the admin only; everyone else just sees a notice that it&apos;s
                private.
              </DialogDescription>
            </DialogHeader>

            <ShareMessage initialText={message} />

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
              <Button variant="ghost" onClick={() => setStep("form")}>
                Edit note or link
              </Button>
              <Button variant="outline" onClick={onClose}>
                Done
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}