import { PageHeader } from "@/components/admin/page-header";
import { Pagination } from "@/components/admin/pagination";
import { formatDate } from "@/lib/admin-format";
import { getAdminGroups } from "@/lib/data/admin";

export const metadata = { title: "Groups" };

const PAGE_SIZE = 25;

export default async function AdminGroupsPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const { total, groups } = await getAdminGroups({ limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE });

  return (
    <div>
      <PageHeader title="Groups" description={`${total} ${total === 1 ? "group" : "groups"} created so far.`} />

      <div className="overflow-hidden rounded-xl border bg-card shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full min-w-180 text-sm">
            <thead className="bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-medium">Group</th>
                <th className="px-4 py-3 font-medium">Owner</th>
                <th className="px-4 py-3 font-medium">Created</th>
                <th className="px-4 py-3 font-medium">Members</th>
                <th className="px-4 py-3 font-medium">Progress</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {groups.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-16 text-center text-muted-foreground">No groups yet.</td>
                </tr>
              )}
              {groups.map((g) => {
                const percent = g.tasks > 0 ? Math.round((g.tasksDone / g.tasks) * 100) : 0;
                return (
                  <tr key={g.id} className="transition-colors hover:bg-muted/30">
                    <td className="px-4 py-3 font-medium">{g.name}</td>
                    <td className="px-4 py-3">
                      <p>{g.ownerName ?? "Unknown"}</p>
                      <p className="text-xs text-muted-foreground">{g.ownerEmail}</p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">{formatDate(g.createdAt)}</td>
                    <td className="px-4 py-3 tabular-nums">{g.members}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-2 w-28 overflow-hidden rounded-full bg-muted">
                          <div className="h-full rounded-full bg-primary" style={{ width: `${percent}%` }} />
                        </div>
                        <span className="whitespace-nowrap text-xs tabular-nums text-muted-foreground">
                          {percent}% · {g.tasksDone}/{g.tasks}
                        </span>
                        {g.tasksOverdue > 0 && (
                          <span className="whitespace-nowrap rounded-full bg-red-500/10 px-2 py-0.5 text-xs font-medium text-red-600 dark:text-red-400">
                            {g.tasksOverdue} overdue
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <Pagination basePath="/admin/groups" params={{}} page={page} pageSize={PAGE_SIZE} total={total} />
    </div>
  );
}