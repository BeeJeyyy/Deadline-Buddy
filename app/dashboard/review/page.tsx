import Link from "next/link";
import { ClipboardCheck } from "lucide-react";

import { LocalTime } from "@/components/shared/local-time";
import { PageHeader } from "@/components/shared/page-header";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Badge } from "@/components/ui/badge";
import { getDashboardData } from "@/lib/data/dashboard";
import { STATUS_LABEL, one, type SubmissionStatus } from "@/lib/reviews";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Reviews", robots: { index: false, follow: false } };

type Person = { full_name: string | null; email: string; avatar_url: string | null };
type GroupRef = { name: string; created_by: string };
type TaskRef = { title: string };

interface Row {
  id: string;
  status: SubmissionStatus;
  note: string | null;
  created_at: string;
  group: GroupRef | GroupRef[] | null;
  task: TaskRef | TaskRef[] | null;
  author: Person | Person[] | null;
}

const initialsOf = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((word) => word[0]!.toUpperCase()).join("") || "?";

export default async function ReviewInboxPage() {
  const { user } = await getDashboardData();
  const supabase = await createClient();

  const { data } = await supabase
    .from("task_submissions")
    .select("id, status, note, created_at, group:groups(name, created_by), task:tasks(title), author:profiles(full_name, email, avatar_url)")
    .order("created_at", { ascending: false })
    .limit(100);

  const rows = ((data ?? []) as Row[]).filter((row) => one(row.group)?.created_by === user.id);
  const waiting = rows.filter((row) => row.status === "pending");
  const answered = rows.filter((row) => row.status !== "pending").slice(0, 10);

  return (
    <>
      <PageHeader title="Reviews" />
      <div className="mx-auto w-full max-w-3xl space-y-8 px-4 py-5 sm:p-6 lg:p-7">
        <section aria-labelledby="waiting-heading" className="space-y-3">
          <h2 id="waiting-heading" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Waiting for you · {waiting.length}
          </h2>
          {waiting.length === 0 ? (
            <div className="space-y-2 rounded-2xl border border-dashed py-12 text-center">
              <ClipboardCheck className="mx-auto size-6 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">Nothing to review. When a member sends “Tapos na”, it shows up here.</p>
            </div>
          ) : (
            <ul className="space-y-2">
              {waiting.map((row) => (
                <ReviewItem key={row.id} row={row} />
              ))}
            </ul>
          )}
        </section>

        {answered.length > 0 && (
          <section aria-labelledby="answered-heading" className="space-y-3">
            <h2 id="answered-heading" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Recently reviewed
            </h2>
            <ul className="space-y-2">
              {answered.map((row) => (
                <ReviewItem key={row.id} row={row} />
              ))}
            </ul>
          </section>
        )}
      </div>
    </>
  );
}

function ReviewItem({ row }: { row: Row }) {
  const author = one(row.author);
  const task = one(row.task);
  const group = one(row.group);
  const name = author?.full_name?.trim() || author?.email.split("@")[0] || "A member";

  return (
    <li>
      <Link
        href={`/dashboard/review/${row.id}`}
        className="flex items-center gap-3 rounded-xl border px-4 py-3.5 transition-colors hover:bg-muted/50"
      >
        <UserAvatar user={{ initials: initialsOf(name), avatarUrl: author?.avatar_url ?? null }} className="size-10" />
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate font-medium">{task?.title ?? "Task"}</p>
          <p className="truncate text-xs text-muted-foreground">
            {name} · {group?.name} · <LocalTime iso={row.created_at} />
          </p>
          {row.note && <p className="mt-1 truncate text-sm text-muted-foreground">{row.note}</p>}
        </div>
        <Badge variant={row.status === "pending" ? "default" : "outline"} className="shrink-0 rounded-full">
          {STATUS_LABEL[row.status]}
        </Badge>
      </Link>
    </li>
  );
}