"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Bug, Clock, Inbox, Lightbulb, Mail, MailCheck, MailX, MessageCircle, StickyNote, Trash2 } from "lucide-react";

import { deleteFeedback, resendThankYou, updateFeedback } from "@/app/admin/actions";
import { AdminAvatar } from "@/components/admin/admin-avatar";
import { Button, buttonVariants } from "@/components/ui/button";
import { describeDevice, formatDateTime } from "@/lib/admin-format";
import type { AdminFeedback, FeedbackCategory, FeedbackStatus } from "@/types/admin";

const CATEGORY: Record<FeedbackCategory, { label: string; icon: typeof Bug; pill: string; accent: string }> = {
  bug: { label: "Bug", icon: Bug, pill: "bg-red-500/10 text-red-600 dark:text-red-400", accent: "border-l-red-500" },
  idea: { label: "Idea", icon: Lightbulb, pill: "bg-amber-500/10 text-amber-600 dark:text-amber-400", accent: "border-l-amber-500" },
  other: { label: "Other", icon: MessageCircle, pill: "bg-muted text-muted-foreground", accent: "border-l-slate-400" },
};

const STATUSES: { value: FeedbackStatus; label: string; dot: string; pill: string }[] = [
  { value: "new", label: "New", dot: "bg-blue-500", pill: "bg-blue-500/10 text-blue-600 dark:text-blue-400" },
  { value: "in_progress", label: "In progress", dot: "bg-amber-500", pill: "bg-amber-500/10 text-amber-600 dark:text-amber-400" },
  { value: "done", label: "Done", dot: "bg-emerald-500", pill: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" },
];

export function FeedbackList({ items }: { items: AdminFeedback[] }) {
  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center rounded-xl border border-dashed bg-card px-6 py-16 text-center">
        <span className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <Inbox className="size-6" />
        </span>
        <p className="mt-4 font-medium">Nothing here</p>
        <p className="mt-1 text-sm text-muted-foreground">No feedback matches these filters.</p>
      </div>
    );
  }
  return (
    <ul className="space-y-4">
      {items.map((item) => (
        <FeedbackCard key={item.id} item={item} />
      ))}
    </ul>
  );
}

function FeedbackCard({ item }: { item: AdminFeedback }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [status, setStatus] = useState<FeedbackStatus>(item.status);
  const [note, setNote] = useState(item.adminNote ?? "");
  const [showNote, setShowNote] = useState(Boolean(item.adminNote));
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const category = CATEGORY[item.category];
  const CategoryIcon = category.icon;
  const statusInfo = STATUSES.find((s) => s.value === status) ?? STATUSES[0];
  const noteChanged = note.trim() !== (item.adminNote ?? "");

  function save(nextStatus: FeedbackStatus) {
    setError(null);
    setSaved(false);
    startTransition(async () => {
      const result = await updateFeedback(item.id, nextStatus, note);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setStatus(nextStatus);
      setSaved(true);
      router.refresh();
    });
  }

  function remove() {
    setError(null);
    startTransition(async () => {
      const result = await deleteFeedback(item.id);
      if (!result.ok) {
        setError(result.error);
        setConfirming(false);
        return;
      }
      router.refresh();
    });
  }

  function resend() {
    setError(null);
    startTransition(async () => {
      const result = await resendThankYou(item.id);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  }

  const mailto = item.user?.email
    ? `mailto:${item.user.email}?subject=${encodeURIComponent("Re: your Deadline Buddy feedback")}&body=${encodeURIComponent(`Hi ${item.user.name.split(" ")[0]},\n\nThanks for your feedback:\n"${item.message}"\n\n`)}`
    : null;

  return (
    <li className={`overflow-hidden rounded-xl border border-l-4 bg-card shadow-xs ${category.accent}`}>
      <div className="flex gap-3 p-4 sm:p-5">
        <AdminAvatar name={item.user?.name ?? "?"} url={item.user?.avatarUrl ?? null} size={40} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span className="text-xs text-muted-foreground">Sent by</span>
            <span className="text-sm font-medium">{item.user?.name ?? "Deleted account"}</span>
            {item.user?.email && <span className="text-xs text-muted-foreground">{item.user.email}</span>}
            <span className="text-xs text-muted-foreground sm:ml-auto">{formatDateTime(item.createdAt)}</span>
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${category.pill}`}>
              <CategoryIcon className="size-3" />
              {category.label}
            </span>
            <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ${statusInfo.pill}`}>
              <span className={`size-1.5 rounded-full ${statusInfo.dot}`} />
              {statusInfo.label}
            </span>
          </div>

          <p className="mt-3 whitespace-pre-wrap wrap-break-word text-sm leading-relaxed">{item.message}</p>

          <div className="mt-3 flex flex-wrap gap-2 text-xs text-muted-foreground">
            {item.page && <span className="rounded-md bg-muted px-2 py-1">Page: {item.page}</span>}
            <span className="rounded-md bg-muted px-2 py-1">{describeDevice(item.userAgent)}</span>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
            {item.ackStatus === "sent" && (
              <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                <MailCheck className="size-3.5" />
                Thank-you email sent {formatDateTime(item.ackSentAt)}
              </span>
            )}
            {item.ackStatus === "pending" && (
              <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                <Clock className="size-3.5" />
                Thank-you email will go out within a minute
              </span>
            )}
            {item.ackStatus === "skipped" && (
              <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                <Mail className="size-3.5" />
                No thank-you email (sent before this feature, or too old to email)
              </span>
            )}
            {item.ackStatus === "failed" && (
              <>
                <span className="inline-flex items-center gap-1.5 text-red-600 dark:text-red-400">
                  <MailX className="size-3.5" />
                  Thank-you email failed
                </span>
                <Button type="button" variant="outline" size="xs" disabled={pending} onClick={resend}>
                  Try again
                </Button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2 border-t bg-muted/30 px-4 py-2.5 sm:px-5">
        <div className="inline-flex rounded-lg border bg-background p-0.5">
          {STATUSES.map((s) => (
            <button
              key={s.value}
              type="button"
              disabled={pending}
              onClick={() => save(s.value)}
              className={`flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1 text-xs transition-colors disabled:opacity-60 ${
                status === s.value ? "bg-muted font-medium text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <span className={`size-1.5 rounded-full ${s.dot}`} />
              {s.label}
            </button>
          ))}
        </div>

        <div className="ml-auto flex flex-wrap items-center gap-1">
          <Button type="button" variant="ghost" size="sm" onClick={() => setShowNote((v) => !v)}>
            <StickyNote />
            {item.adminNote ? "Note" : "Add note"}
          </Button>
          {mailto && (
            <a href={mailto} className={buttonVariants({ variant: "ghost", size: "sm" })}>
              <Mail />
              Reply
            </a>
          )}
          {confirming ? (
            <>
              <span className="px-1 text-xs text-muted-foreground">Delete for good?</span>
              <Button type="button" variant="destructive" size="sm" disabled={pending} onClick={remove}>
                Delete
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={() => setConfirming(false)}>
                Cancel
              </Button>
            </>
          ) : (
            <Button type="button" variant="ghost" size="sm" onClick={() => setConfirming(true)}>
              <Trash2 />
              <span className="sr-only">Delete</span>
            </Button>
          )}
        </div>
      </div>

      {showNote && (
        <div className="space-y-2 border-t px-4 py-3 sm:px-5">
          <textarea
            value={note}
            onChange={(event) => {
              setNote(event.target.value);
              setSaved(false);
            }}
            maxLength={1000}
            rows={3}
            placeholder="Private note. Only you can see this."
            className="w-full resize-y rounded-lg border bg-background px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          />
          <div className="flex items-center gap-3">
            <Button type="button" size="sm" disabled={pending || !noteChanged} onClick={() => save(status)}>
              Save note
            </Button>
            {saved && <span className="text-xs text-muted-foreground">Saved</span>}
            <span className="ml-auto text-xs text-muted-foreground">{note.length}/1000</span>
          </div>
        </div>
      )}

      {error && <p className="border-t px-4 py-2 text-xs text-red-600 dark:text-red-400 sm:px-5">{error}</p>}
    </li>
  );
}