import Link from "next/link";
import { Bug, CircleCheck, ClipboardCheck, FolderKanban, ListChecks, MessageSquare, TriangleAlert, UserPlus, Users } from "lucide-react";

import { AdminAvatar } from "@/components/admin/admin-avatar";
import { PageHeader } from "@/components/admin/page-header";
import { StatCard } from "@/components/admin/stat-card";
import { buttonVariants } from "@/components/ui/button";
import { timeAgo } from "@/lib/admin-format";
import { getAdminFeedback, getAdminOverview, getAdminUsers } from "@/lib/data/admin";

export const metadata = { title: "Overview" };

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const dayLabel = (iso: string) => `${MONTHS[Number(iso.slice(5, 7)) - 1]} ${Number(iso.slice(8, 10))}`;

const CATEGORY_DOT = { bug: "bg-red-500", idea: "bg-amber-500", other: "bg-slate-400" } as const;
const CATEGORY_LABEL = { bug: "Bug", idea: "Idea", other: "Other" } as const;

export default async function AdminOverviewPage() {
  const [o, latest, newest] = await Promise.all([
    getAdminOverview(),
    getAdminFeedback({ status: null, category: null, limit: 5, offset: 0 }),
    getAdminUsers({ search: null, limit: 5, offset: 0 }),
  ]);

  const today = new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", dateStyle: "full" }).format(new Date());
  const max = Math.max(1, ...o.signupsByDay.map((d) => d.count));
  const signups14 = o.signupsByDay.reduce((sum, d) => sum + d.count, 0);
  const completion = o.totalTasks > 0 ? Math.round((o.tasksDone / o.totalTasks) * 100) : 0;
  const meters = [
    { label: "Last 24 hours", value: o.signedIn24h },
    { label: "Last 7 days", value: o.signedIn7d },
    { label: "Last 30 days", value: o.signedIn30d },
  ];

  return (
    <div>
      <PageHeader
        title="Overview"
        description={today}
        actions={
          <Link href="/admin/feedback?status=new" className={buttonVariants({ variant: "default", size: "default" })}>
            <MessageSquare />
            Open inbox
          </Link>
        }
      />

      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="New feedback" value={o.feedbackNew} hint={`${o.feedbackTotal} received in total`} icon={MessageSquare} tone={o.feedbackNew > 0 ? "warn" : "default"} href="/admin/feedback?status=new" />
          <StatCard label="Open bug reports" value={o.openBugs} hint="Not marked done yet" icon={Bug} tone={o.openBugs > 0 ? "danger" : "default"} href="/admin/feedback?category=bug" />
          <StatCard label="Reviews waiting" value={o.pendingReviews} hint="Sent to group admins" icon={ClipboardCheck} tone={o.pendingReviews > 0 ? "warn" : "default"} />
          <StatCard label="Overdue tasks" value={o.tasksOverdue} hint="Across all groups" icon={TriangleAlert} tone={o.tasksOverdue > 0 ? "danger" : "good"} />
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          <section className="rounded-xl border bg-card p-5 shadow-xs lg:col-span-2">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-sm font-medium">New sign-ups</h2>
                <p className="text-xs text-muted-foreground">Last 14 days</p>
              </div>
              <div className="text-right">
                <p className="text-2xl font-semibold tabular-nums">{signups14}</p>
                <p className="text-xs text-muted-foreground">{o.newUsers30d} in 30 days</p>
              </div>
            </div>

            <div className="relative mt-6">
              <div className="pointer-events-none absolute inset-0 flex flex-col justify-between">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="border-t border-dashed border-border" />
                ))}
              </div>
              <div className="relative flex h-40 items-end gap-1.5">
                {o.signupsByDay.map((d) => (
                  <div key={d.day} className="group flex h-full flex-1 items-end">
                    <div
                      className={`relative w-full rounded-t-md transition-colors ${d.count > 0 ? "bg-primary/80 group-hover:bg-primary" : "bg-muted"}`}
                      style={{ height: d.count > 0 ? `${Math.max(6, (d.count / max) * 100)}%` : "3px" }}
                    >
                      <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1.5 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-foreground px-2 py-1 text-xs text-background group-hover:block">
                        {dayLabel(d.day)}: {d.count} new
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="mt-2 flex gap-1.5">
              {o.signupsByDay.map((d) => (
                <span key={d.day} className="flex-1 text-center text-[10px] text-muted-foreground">
                  {Number(d.day.slice(8, 10))}
                </span>
              ))}
            </div>
          </section>

          <section className="rounded-xl border bg-card p-5 shadow-xs">
            <h2 className="text-sm font-medium">Sign-in activity</h2>
            <p className="text-xs text-muted-foreground">Out of {o.totalUsers} users</p>
            <div className="mt-5 space-y-5">
              {meters.map((m) => (
                <div key={m.label} className="space-y-1.5">
                  <div className="flex items-baseline justify-between text-sm">
                    <span>{m.label}</span>
                    <span className="font-medium tabular-nums">{m.value}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-muted">
                    <div className="h-full rounded-full bg-primary" style={{ width: `${o.totalUsers > 0 ? Math.round((m.value / o.totalUsers) * 100) : 0}%` }} />
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-5 text-xs text-muted-foreground">Counts real Google sign-ins. Someone who stays logged in is not counted again.</p>
          </section>
        </div>

        {/* Totals */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Total users" value={o.totalUsers} hint={`${o.newUsers7d} new this week`} icon={Users} href="/admin/users" />
          <StatCard label="Groups" value={o.totalGroups} hint={o.totalGroups > 0 ? `${(o.totalTasks / o.totalGroups).toFixed(1)} tasks per group` : undefined} icon={FolderKanban} href="/admin/groups" />
          <StatCard label="Tasks" value={o.totalTasks} hint={`${o.tasksDone} finished`} icon={ListChecks} />
          <StatCard label="Completion rate" value={`${completion}%`} hint="Done tasks out of all tasks" icon={CircleCheck} tone="good" />
        </div>

        {/* Recent */}
        <div className="grid gap-4 lg:grid-cols-2">
          <section className="rounded-xl border bg-card shadow-xs">
            <div className="flex items-center justify-between border-b px-5 py-3">
              <h2 className="text-sm font-medium">Latest feedback</h2>
              <Link href="/admin/feedback" className="text-xs text-muted-foreground hover:text-foreground">View all →</Link>
            </div>
            {latest.items.length === 0 ? (
              <p className="px-5 py-10 text-center text-sm text-muted-foreground">No feedback yet.</p>
            ) : (
              <ul className="divide-y">
                {latest.items.map((f) => (
                  <li key={f.id}>
                    <Link href="/admin/feedback" className="block px-5 py-3 transition-colors hover:bg-muted/40">
                      <p className="line-clamp-2 text-sm">{f.message}</p>
                      <p className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                        <span className={`size-2 rounded-full ${CATEGORY_DOT[f.category]}`} />
                        {CATEGORY_LABEL[f.category]} · {f.user?.name ?? "Deleted account"} · {timeAgo(f.createdAt)}
                        {f.status === "new" && <span className="rounded-full bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary">New</span>}
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-xl border bg-card shadow-xs">
            <div className="flex items-center justify-between border-b px-5 py-3">
              <h2 className="flex items-center gap-2 text-sm font-medium"><UserPlus className="size-4 text-muted-foreground" />Newest users</h2>
              <Link href="/admin/users" className="text-xs text-muted-foreground hover:text-foreground">View all →</Link>
            </div>
            {newest.users.length === 0 ? (
              <p className="px-5 py-10 text-center text-sm text-muted-foreground">No users yet.</p>
            ) : (
              <ul className="divide-y">
                {newest.users.map((u) => (
                  <li key={u.id} className="flex items-center gap-3 px-5 py-3">
                    <AdminAvatar name={u.name} url={u.avatarUrl} size={36} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{u.name}</p>
                      <p className="truncate text-xs text-muted-foreground">{u.email}</p>
                    </div>
                    <span className="whitespace-nowrap text-xs text-muted-foreground">Joined {timeAgo(u.createdAt)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}