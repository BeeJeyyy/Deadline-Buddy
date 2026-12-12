import { Search } from "lucide-react";

import { AdminAvatar } from "@/components/admin/admin-avatar";
import { PageHeader } from "@/components/admin/page-header";
import { Pagination } from "@/components/admin/pagination";
import { Input } from "@/components/ui/input";
import { formatDate, timeAgo } from "@/lib/admin-format";
import { getAdminUsers } from "@/lib/data/admin";

export const metadata = { title: "Users" };

const PAGE_SIZE = 25;

function activity(lastSignInAt: string | null) {
  if (!lastSignInAt) return { label: "Never", dot: "bg-slate-400" };
  const days = (Date.now() - new Date(lastSignInAt).getTime()) / 86_400_000;
  if (days <= 7) return { label: "Active", dot: "bg-emerald-500" };
  if (days <= 30) return { label: "Idle", dot: "bg-amber-500" };
  return { label: "Inactive", dot: "bg-slate-400" };
}

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const sp = await searchParams;
  const search = sp.q?.trim().slice(0, 100) || null;
  const page = Math.max(1, Number(sp.page) || 1);

  const { total, users } = await getAdminUsers({ search, limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE });

  return (
    <div>
      <PageHeader title="Users" description={`${total} ${total === 1 ? "person has" : "people have"} signed up${search ? ` matching “${search}”` : ""}.`} />

      <div className="overflow-hidden rounded-xl border bg-card shadow-xs">
        <div className="border-b p-3">
          <form action="/admin/users" className="relative max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input name="q" defaultValue={search ?? ""} placeholder="Search by name or email" className="h-9 pl-9" />
          </form>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-180 text-sm">
            <thead className="bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-medium">User</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Joined</th>
                <th className="px-4 py-3 font-medium">Last sign-in</th>
                <th className="px-4 py-3 font-medium">Groups</th>
                <th className="px-4 py-3 text-right font-medium">Tasks done</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {users.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-16 text-center text-muted-foreground">
                    {search ? `No users match “${search}”.` : "No users yet."}
                  </td>
                </tr>
              )}
              {users.map((u) => {
                const a = activity(u.lastSignInAt);
                return (
                  <tr key={u.id} className="transition-colors hover:bg-muted/30">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <AdminAvatar name={u.name} url={u.avatarUrl} size={36} />
                        <div className="min-w-0">
                          <p className="truncate font-medium">{u.name}</p>
                          <p className="truncate text-xs text-muted-foreground">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <span className="inline-flex items-center gap-1.5 text-xs">
                        <span className={`size-2 rounded-full ${a.dot}`} />
                        {a.label}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">{formatDate(u.createdAt)}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">{timeAgo(u.lastSignInAt)}</td>
                    <td className="whitespace-nowrap px-4 py-3">
                      {u.groupsJoined} joined
                      {u.groupsOwned > 0 && (
                        <span className="ml-2 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">owns {u.groupsOwned}</span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">
                      {u.tasksDone}
                      <span className="text-muted-foreground"> / {u.tasksAssigned}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <Pagination basePath="/admin/users" params={{ q: search }} page={page} pageSize={PAGE_SIZE} total={total} />
    </div>
  );
}