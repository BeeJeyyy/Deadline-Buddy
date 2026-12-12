"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, CalendarCheck, FolderKanban, LayoutDashboard, LogOut, MessageSquare, Users } from "lucide-react";

import { signOutAdmin } from "@/app/admin-login/actions";
import { AdminAvatar } from "@/components/admin/admin-avatar";

const LINKS = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/admin/feedback", label: "Feedback", icon: MessageSquare, exact: false },
  { href: "/admin/users", label: "Users", icon: Users, exact: false },
  { href: "/admin/groups", label: "Groups", icon: FolderKanban, exact: false },
];

export function AdminSidebar({
  user,
  newFeedback,
}: {
  user: { name: string; email: string; avatarUrl: string | null };
  newFeedback: number;
}) {
  const pathname = usePathname();
  const isActive = (href: string, exact: boolean) => (exact ? pathname === href : pathname.startsWith(href));

  const badge = (href: string) =>
    href === "/admin/feedback" && newFeedback > 0 ? (
      <span className="ml-auto rounded-full bg-primary px-1.5 py-0.5 text-[11px] font-medium leading-none text-primary-foreground">
        {newFeedback}
      </span>
    ) : null;

  const logo = (
    <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
      <CalendarCheck className="size-5" />
    </span>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r bg-card lg:flex">
        <div className="flex h-16 items-center gap-3 border-b px-5">
          {logo}
          <div className="leading-tight">
            <p className="text-sm font-semibold">Deadline Buddy</p>
            <p className="text-xs text-muted-foreground">Admin console</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          <p className="px-3 pb-1 pt-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">Manage</p>
          {LINKS.map(({ href, label, icon: Icon, exact }) => {
            const active = isActive(href, exact);
            return (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
                  active ? "bg-muted font-medium text-foreground" : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                }`}
              >
                <Icon className={`size-4 ${active ? "text-primary" : ""}`} />
                {label}
                {badge(href)}
              </Link>
            );
          })}
        </nav>

        <div className="space-y-2 border-t p-3">
          <Link
            href="/dashboard"
            className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground"
          >
            <ArrowLeft className="size-4" />
            Back to app
          </Link>
          <div className="flex items-center gap-3 rounded-lg bg-muted/50 p-2.5">
            <AdminAvatar name={user.name} url={user.avatarUrl} size={32} />
            <div className="min-w-0 flex-1 leading-tight">
              <p className="truncate text-sm font-medium">{user.name}</p>
              <p className="truncate text-xs text-muted-foreground">{user.email}</p>
            </div>
            <form action={signOutAdmin}>
              <button
                type="submit"
                title="Sign out"
                className="flex size-8 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-background hover:text-foreground"
              >
                <LogOut className="size-4" />
                <span className="sr-only">Sign out</span>
              </button>
            </form>
          </div>
        </div>
      </aside>

      {/* Mobile / tablet top bar */}
      <header className="sticky top-0 z-30 border-b bg-card/95 backdrop-blur lg:hidden">
        <div className="flex h-14 items-center gap-3 px-4">
          {logo}
          <p className="text-sm font-semibold">Admin console</p>
          <div className="ml-auto flex items-center gap-1">
            <Link href="/dashboard" title="Back to app" className="flex size-9 items-center justify-center rounded-md text-muted-foreground hover:bg-muted">
              <ArrowLeft className="size-4" />
              <span className="sr-only">Back to app</span>
            </Link>
            <form action={signOutAdmin}>
              <button type="submit" title="Sign out" className="flex size-9 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:bg-muted">
                <LogOut className="size-4" />
                <span className="sr-only">Sign out</span>
              </button>
            </form>
          </div>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-2">
          {LINKS.map(({ href, label, icon: Icon, exact }) => {
            const active = isActive(href, exact);
            return (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-sm transition-colors ${
                  active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"
                }`}
              >
                <Icon className="size-4" />
                {label}
                {href === "/admin/feedback" && newFeedback > 0 && (
                  <span className={`rounded-full px-1.5 text-[11px] font-medium ${active ? "bg-primary-foreground/20" : "bg-primary text-primary-foreground"}`}>{newFeedback}</span>
                )}
              </Link>
            );
          })}
        </nav>
      </header>
    </>
  );
}