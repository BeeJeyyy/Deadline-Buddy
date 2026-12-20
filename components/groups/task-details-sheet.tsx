"use client";

import { useEffect, useState, useTransition } from "react";
import { ExternalLink, Link2, ListChecks, MessageSquare, Plus, Send, Trash2 } from "lucide-react";

import {
  addChecklistItem,
  addTaskComment,
  addTaskLink,
  deleteChecklistItem,
  deleteTaskComment,
  deleteTaskLink,
  getTaskDetails,
  saveTaskDetails,
  toggleChecklistItem,
  type DetailsResult,
} from "@/app/dashboard/groups/task-detail-actions";
import { deleteTask } from "@/app/dashboard/groups/group-settings-actions";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { useIsMobile } from "@/hooks/use-mobile";
import { LIMITS, formatCommentTime, formatDueTime, linkLabel, metaFromDetails, type TaskDetails } from "@/lib/task-details";
import type { Task, User } from "@/types";

const dayFormat = new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric" });
const formatDay = (iso: string) => dayFormat.format(new Date(`${iso}T00:00:00`));

interface TaskDetailsSheetProps {
  task: Task | null;
  members: User[];
  currentUserId: string;
  isAdmin: boolean;
  canDelete: boolean;
  onClose: () => void;
  onDeleted: (taskId: string) => void;
  onChanged: (taskId: string, changes: Partial<Task>) => void;
}

export function TaskDetailsSheet({ task, members, currentUserId, isAdmin, canDelete, onClose, onDeleted, onChanged }: TaskDetailsSheetProps) {
  const isMobile = useIsMobile();

  return (
    <Sheet open={task !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side={isMobile ? "bottom" : "right"}
        className={isMobile ? "max-h-[92dvh] rounded-t-2xl" : "sm:max-w-lg"}
      >
        {task && (
          <TaskDetailsPanel
            key={task.id}
            task={task}
            assigneeName={members.find((m) => m.id === task.assigneeId)?.name ?? null}
            currentUserId={currentUserId}
            isAdmin={isAdmin}
            canDelete={canDelete}
            onDeleted={onDeleted}
            onChanged={onChanged}
          />
        )}
      </SheetContent>
    </Sheet>
  );
}

function TaskDetailsPanel({
  task,
  assigneeName,
  currentUserId,
  isAdmin,
  canDelete,
  onDeleted,
  onChanged,
}: {
  task: Task;
  assigneeName: string | null;
  currentUserId: string;
  isAdmin: boolean;
  canDelete: boolean;
  onDeleted: (taskId: string) => void;
  onChanged: TaskDetailsSheetProps["onChanged"];
}) {
  const [details, setDetails] = useState<TaskDetails | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [busy, startTransition] = useTransition();

  useEffect(() => {
    let cancelled = false;
    getTaskDetails(task.id)
      .then((result) => {
        if (cancelled) return;
        if (result.ok) setDetails(result.details);
        else setLoadError(result.error);
      })
      .catch(() => {
        if (!cancelled) setLoadError("Couldn’t load this task. Check your connection.");
      });
    return () => {
      cancelled = true;
    };
  }, [task.id, attempt]);

  const run = (action: () => Promise<DetailsResult>) =>
    new Promise<boolean>((resolve) => {
      setActionError(null);
      startTransition(async () => {
        const result = await action().catch((): DetailsResult => ({ ok: false, error: "Couldn’t reach the server. Try again." }));
        if (!result.ok) {
          setActionError(result.error);
          resolve(false);
          return;
        }
        setDetails(result.details);
        onChanged(task.id, metaFromDetails(result.details));
        resolve(true);
      });
    });

  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const removeTask = () => {
    setActionError(null);
    startTransition(async () => {
      const result = await deleteTask(task.id).catch((): { ok: false; error: string } => ({ ok: false, error: "Couldn’t reach the server. Try again." }));
      if (!result.ok) {
        setActionError(result.error);
        setConfirmingDelete(false);
        return;
      }
      onDeleted(task.id);
    });
  };

  const canManage = isAdmin || task.assigneeId === currentUserId;
  const when = [task.dueDate ? formatDay(task.dueDate) : null, task.dueTime ? formatDueTime(task.dueTime) : null].filter(Boolean).join(" · ");

  return (
    <>
      <SheetHeader className="pr-12 pt-4">
        <span aria-hidden="true" className="mx-auto mb-2 h-1.5 w-10 rounded-full bg-muted sm:hidden" />
        <SheetTitle className="text-lg leading-snug">{task.title}</SheetTitle>
        <SheetDescription>
          {assigneeName ? `Assigned to ${assigneeName}` : "Not assigned yet"}
          {when ? ` · Due ${when}` : " · No deadline"}
        </SheetDescription>
      </SheetHeader>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
        {loadError ? (
          <div role="alert" className="space-y-3 rounded-xl border border-dashed p-6 text-center">
            <p className="text-sm text-destructive">{loadError}</p>
            <Button
              variant="outline"
              onClick={() => {
                setLoadError(null);
                setAttempt((n) => n + 1);
              }}
            >
              Try again
            </Button>
          </div>
        ) : details ? (
          <TaskDetailsBody
            details={details}
            canOwn={isAdmin}
            canManage={canManage}
            currentUserId={currentUserId}
            busy={busy}
            error={actionError}
            onSave={(description, time) => run(() => saveTaskDetails(task.id, description, time))}
            onAddItem={(text) => run(() => addChecklistItem(task.id, text))}
            onToggleItem={(id, done) => run(() => toggleChecklistItem(id, done))}
            onDeleteItem={(id) => run(() => deleteChecklistItem(id))}
            onAddLink={(title, url) => run(() => addTaskLink(task.id, title, url))}
            onDeleteLink={(id) => run(() => deleteTaskLink(id))}
            onAddComment={(body) => run(() => addTaskComment(task.id, body))}
            onDeleteComment={(id) => run(() => deleteTaskComment(id))}
          />
        ) : (
          <div role="status" aria-busy="true" className="space-y-4">
            <span className="sr-only">Loading task details…</span>
            <Skeleton className="h-24 w-full rounded-xl" />
            <Skeleton className="h-6 w-1/3" />
            <Skeleton className="h-10 w-full rounded-xl" />
            <Skeleton className="h-10 w-full rounded-xl" />
          </div>
        )}

        {canDelete && (
          <section className="mt-8 border-t pt-4" aria-label="Delete task">
            {confirmingDelete ? (
              <div className="space-y-3">
                <p className="text-sm">Delete this task for everyone? Its checklist, links and comments go with it. This can’t be undone.</p>
                <div className="flex gap-2">
                  <Button type="button" variant="destructive" disabled={busy} onClick={removeTask}>
                    {busy ? "Deleting…" : "Delete task"}
                  </Button>
                  <Button type="button" variant="outline" disabled={busy} onClick={() => setConfirmingDelete(false)}>
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <Button type="button" variant="ghost" className="text-destructive hover:text-destructive" onClick={() => setConfirmingDelete(true)}>
                <Trash2 /> Delete task
              </Button>
            )}
          </section>
        )}
      </div>
    </>
  );
}

interface BodyProps {
  details: TaskDetails;
  canOwn: boolean;
  canManage: boolean;
  currentUserId: string;
  busy: boolean;
  error: string | null;
  onSave: (description: string, time: string) => Promise<boolean>;
  onAddItem: (text: string) => Promise<boolean>;
  onToggleItem: (id: string, done: boolean) => Promise<boolean>;
  onDeleteItem: (id: string) => Promise<boolean>;
  onAddLink: (title: string, url: string) => Promise<boolean>;
  onDeleteLink: (id: string) => Promise<boolean>;
  onAddComment: (body: string) => Promise<boolean>;
  onDeleteComment: (id: string) => Promise<boolean>;
}

const sectionTitle = "flex items-center gap-2 text-sm font-semibold";
const textarea =
  "w-full resize-none rounded-xl border bg-background px-3 py-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-60";

export function TaskDetailsBody(props: BodyProps) {
  const { details, canOwn, canManage, currentUserId, busy, error } = props;

  const [description, setDescription] = useState(details.description ?? "");
  const [time, setTime] = useState(details.dueTime ?? "");
  const [newItem, setNewItem] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [linkTitle, setLinkTitle] = useState("");
  const [comment, setComment] = useState("");

  const detailsChanged = description.trim() !== (details.description ?? "") || time !== (details.dueTime ?? "");
  const done = details.checklist.filter((item) => item.done).length;
  const total = details.checklist.length;

  return (
    <div className="space-y-7 pt-2">
      {error && (
        <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}

      <section className="space-y-3" aria-label="Description">
        <h3 className={sectionTitle}>Description</h3>
        {canOwn ? (
          <>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={LIMITS.description}
              rows={4}
              disabled={busy}
              placeholder="What needs to be done? Add any details your groupmate will need."
              aria-label="Description"
              className={textarea}
            />
            <div className="flex flex-wrap items-end gap-3">
              <label className="space-y-1.5 text-xs text-muted-foreground">
                Deadline time (optional)
                <div className="flex items-center gap-2">
                  <Input type="time" value={time} onChange={(e) => setTime(e.target.value)} disabled={busy} className="h-10 w-36" />
                  {time && (
                    <Button type="button" variant="ghost" size="sm" onClick={() => setTime("")} disabled={busy}>
                      Clear
                    </Button>
                  )}
                </div>
              </label>
              <Button
                type="button"
                className="ml-auto h-10"
                disabled={busy || !detailsChanged}
                onClick={() => void props.onSave(description, time)}
              >
                Save
              </Button>
            </div>
          </>
        ) : details.description ? (
          <p className="whitespace-pre-wrap wrap-break-word text-sm leading-relaxed">{details.description}</p>
        ) : (
          <p className="text-sm text-muted-foreground">No description yet.</p>
        )}
      </section>

      <section className="space-y-3" aria-label="Checklist">
        <div className="flex items-center justify-between">
          <h3 className={sectionTitle}>
            <ListChecks className="size-4" aria-hidden="true" /> Checklist
          </h3>
          {total > 0 && (
            <span className="text-xs tabular-nums text-muted-foreground">
              {done} of {total} done
            </span>
          )}
        </div>
        {total > 0 && (
          <div className="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
            <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${(done / total) * 100}%` }} />
          </div>
        )}
        {total === 0 && <p className="text-sm text-muted-foreground">{canManage ? "Break the task into small steps." : "No checklist yet."}</p>}
        <ul className="space-y-1">
          {details.checklist.map((item) => (
            <li key={item.id} className="flex items-start gap-3 rounded-lg px-1 py-1.5">
              <Checkbox
                checked={item.done}
                disabled={!canManage || busy}
                onCheckedChange={(checked) => void props.onToggleItem(item.id, Boolean(checked))}
                aria-label={`Mark “${item.text}” as ${item.done ? "not done" : "done"}`}
                className="mt-0.5 size-5 rounded-full"
              />
              <span className={`min-w-0 flex-1 wrap-break-word text-sm ${item.done ? "text-muted-foreground line-through" : ""}`}>{item.text}</span>
              {canManage && (
                <Button type="button" variant="ghost" size="icon-sm" aria-label={`Remove “${item.text}”`} disabled={busy} onClick={() => void props.onDeleteItem(item.id)}>
                  <Trash2 />
                </Button>
              )}
            </li>
          ))}
        </ul>
        {canManage && total < LIMITS.checklistItems && (
          <form
            className="flex gap-2"
            onSubmit={async (event) => {
              event.preventDefault();
              if (newItem.trim() && (await props.onAddItem(newItem))) setNewItem("");
            }}
          >
            <Input value={newItem} onChange={(e) => setNewItem(e.target.value)} maxLength={LIMITS.checklistItem} placeholder="Add a step" aria-label="New checklist item" disabled={busy} className="h-10" />
            <Button type="submit" variant="outline" className="h-10" disabled={busy || !newItem.trim()}>
              <Plus /> Add
            </Button>
          </form>
        )}
      </section>

      <section className="space-y-3" aria-label="Links">
        <h3 className={sectionTitle}>
          <Link2 className="size-4" aria-hidden="true" /> Links
        </h3>
        {details.links.length === 0 && <p className="text-sm text-muted-foreground">{canManage ? "Add the Google Doc, folder or reference for this task." : "No links yet."}</p>}
        <ul className="space-y-1">
          {details.links.map((link) => (
            <li key={link.id} className="flex items-center gap-2 rounded-lg border px-3 py-2">
              <a href={link.url} target="_blank" rel="noopener noreferrer" className="flex min-w-0 flex-1 items-center gap-2 text-sm font-medium hover:underline">
                <span className="truncate">{linkLabel(link)}</span>
                <ExternalLink className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
              </a>
              {canManage && (
                <Button type="button" variant="ghost" size="icon-sm" aria-label={`Remove link ${linkLabel(link)}`} disabled={busy} onClick={() => void props.onDeleteLink(link.id)}>
                  <Trash2 />
                </Button>
              )}
            </li>
          ))}
        </ul>
        {canManage && details.links.length < LIMITS.links && (
          <form
            className="space-y-2"
            onSubmit={async (event) => {
              event.preventDefault();
              if (linkUrl.trim() && (await props.onAddLink(linkTitle, linkUrl))) {
                setLinkUrl("");
                setLinkTitle("");
              }
            }}
          >
            <Input value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)} type="url" inputMode="url" placeholder="https://…" aria-label="Link address" disabled={busy} className="h-10" />
            <div className="flex gap-2">
              <Input value={linkTitle} onChange={(e) => setLinkTitle(e.target.value)} maxLength={LIMITS.linkTitle} placeholder="Name (optional)" aria-label="Link name" disabled={busy} className="h-10" />
              <Button type="submit" variant="outline" className="h-10" disabled={busy || !linkUrl.trim()}>
                <Plus /> Add
              </Button>
            </div>
          </form>
        )}
      </section>

      <section className="space-y-3" aria-label="Comments">
        <h3 className={sectionTitle}>
          <MessageSquare className="size-4" aria-hidden="true" /> Comments
          {details.comments.length > 0 && <span className="font-normal text-muted-foreground">{details.comments.length}</span>}
        </h3>
        {details.comments.length === 0 && <p className="text-sm text-muted-foreground">No comments yet. Ask a question or share an update.</p>}
        <ul className="space-y-4">
          {details.comments.map((c) => {
            const mine = c.author?.id === currentUserId;
            const name = c.author?.name ?? "Former member";
            return (
              <li key={c.id} className="flex gap-3">
                <Avatar size="sm" className="mt-0.5">
                  {c.author?.avatarUrl && <AvatarImage src={c.author.avatarUrl} alt="" referrerPolicy="no-referrer" />}
                  <AvatarFallback>{name.slice(0, 1).toUpperCase()}</AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-baseline gap-x-2 text-xs text-muted-foreground">
                    <span className="text-sm font-medium text-foreground">{mine ? "You" : name}</span>
                    {formatCommentTime(c.createdAt)}
                  </p>
                  <p className="mt-0.5 whitespace-pre-wrap wrap-break-word text-sm leading-relaxed">{c.body}</p>
                </div>
                {(mine || canOwn) && (
                  <Button type="button" variant="ghost" size="icon-sm" aria-label="Delete comment" disabled={busy} onClick={() => void props.onDeleteComment(c.id)}>
                    <Trash2 />
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
        <form
          className="flex items-end gap-2"
          onSubmit={async (event) => {
            event.preventDefault();
            if (comment.trim() && (await props.onAddComment(comment))) setComment("");
          }}
        >
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            maxLength={LIMITS.comment}
            rows={2}
            disabled={busy}
            placeholder="Write a comment"
            aria-label="New comment"
            className={textarea}
          />
          <Button type="submit" size="icon-lg" aria-label="Send comment" disabled={busy || !comment.trim()}>
            <Send />
          </Button>
        </form>
      </section>
    </div>
  );
}