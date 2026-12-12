import Link from "next/link";

import { FeedbackList } from "@/components/admin/feedback-list";
import { PageHeader } from "@/components/admin/page-header";
import { Pagination } from "@/components/admin/pagination";
import { getAdminFeedback, getFeedbackCounts } from "@/lib/data/admin";
import type { FeedbackCategory, FeedbackStatus } from "@/types/admin";

export const metadata = { title: "Feedback" };

const PAGE_SIZE = 20;
const STATUSES: FeedbackStatus[] = ["new", "in_progress", "done"];
const CATEGORIES: FeedbackCategory[] = ["bug", "idea", "other"];

const STATUS_LABEL: Record<FeedbackStatus, string> = { new: "New", in_progress: "In progress", done: "Done" };
const CATEGORY_LABEL: Record<FeedbackCategory, string> = { bug: "Bugs", idea: "Ideas", other: "Other" };

export default async function AdminFeedbackPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; category?: string; page?: string }>;
}) {
  const sp = await searchParams;
  const status = STATUSES.find((s) => s === sp.status) ?? null;
  const category = CATEGORIES.find((c) => c === sp.category) ?? null;
  const page = Math.max(1, Number(sp.page) || 1);

  const [{ total, items }, counts] = await Promise.all([
    getAdminFeedback({ status, category, limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE }),
    getFeedbackCounts(),
  ]);

  const href = (next: { status?: string | null; category?: string | null }) => {
    const query = new URLSearchParams();
    const s = next.status !== undefined ? next.status : status;
    const c = next.category !== undefined ? next.category : category;
    if (s) query.set("status", s);
    if (c) query.set("category", c);
    const text = query.toString();
    return text ? `/admin/feedback?${text}` : "/admin/feedback";
  };

  const tab = (active: boolean) =>
    `-mb-px flex items-center gap-2 whitespace-nowrap border-b-2 px-1 pb-3 text-sm transition-colors ${
      active ? "border-primary font-medium text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"
    }`;
  const count = (active: boolean) =>
    `rounded-full px-1.5 py-0.5 text-xs tabular-nums ${active ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`;
  const chip = (active: boolean) =>
    `rounded-full border px-3 py-1 text-xs transition-colors ${active ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-muted"}`;

  return (
    <div>
      <PageHeader title="Feedback" description="Bug reports, ideas and messages from your users." />

      <div className="mb-5 flex flex-wrap items-end justify-between gap-3 border-b">
        <nav className="flex gap-6 overflow-x-auto">
          <Link href={href({ status: null })} className={tab(!status)}>
            All <span className={count(!status)}>{counts.all}</span>
          </Link>
          {STATUSES.map((s) => (
            <Link key={s} href={href({ status: s })} className={tab(status === s)}>
              {STATUS_LABEL[s]} <span className={count(status === s)}>{counts[s]}</span>
            </Link>
          ))}
        </nav>

        <div className="flex flex-wrap gap-2 pb-2.5">
          <Link href={href({ category: null })} className={chip(!category)}>All types</Link>
          {CATEGORIES.map((c) => (
            <Link key={c} href={href({ category: c })} className={chip(category === c)}>{CATEGORY_LABEL[c]}</Link>
          ))}
        </div>
      </div>

      <FeedbackList items={items} />

      <Pagination basePath="/admin/feedback" params={{ status, category }} page={page} pageSize={PAGE_SIZE} total={total} />
    </div>
  );
}