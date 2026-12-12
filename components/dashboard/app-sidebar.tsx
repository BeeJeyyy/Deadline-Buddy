"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Check, ClipboardCheck, LayoutGrid, LogOut, MessageSquarePlus, Plus, SlidersHorizontal, SquareCheckBig } from "lucide-react";

import { UserAvatar } from "@/components/shared/user-avatar";
import { Button } from "@/components/ui/button";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupAction,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { signOut } from "@/app/dashboard/actions";
import { FeedbackDialog } from "@/components/feedback/feedback-dialog";
import { LinkPending } from "@/components/dashboard/link-pending";
import { NewGroupDialog } from "@/components/dashboard/new-group-dialog";
import { SidebarCalendar } from "@/components/dashboard/sidebar-calendar";
import type { Group, Task, User, WeekStart } from "@/types";

interface AppSidebarProps {
  user: User;
  groups: Group[];
  myTaskCount: number;
  myTasks: Task[];
  nowIso: string;
  weekStartsOn: WeekStart;
  showCalendar: boolean;
  isGroupOwner: boolean;
  reviewCount: number;
}

const DASHBOARD_ITEM = { label: "Dashboard", href: "/dashboard", icon: LayoutGrid } as const;
const MY_TASKS_ITEM = { label: "My tasks", href: "/dashboard/tasks", icon: SquareCheckBig } as const;
const REVIEWS_ITEM = { label: "Reviews", href: "/dashboard/review", icon: ClipboardCheck } as const;
const SETTINGS_ITEM = { label: "Settings", href: "/dashboard/settings", icon: SlidersHorizontal } as const;

const ACTIVE_STYLES =
  "aria-[current=page]:bg-primary aria-[current=page]:text-primary-foreground aria-[current=page]:hover:bg-primary aria-[current=page]:hover:text-primary-foreground";

function isNavActive(pathname: string, href: string) {
  if (href === "/dashboard") return pathname === href;
  return pathname.startsWith(href);
}

export function AppSidebar({
  user,
  groups,
  myTaskCount,
  myTasks,
  nowIso,
  weekStartsOn,
  showCalendar,
  isGroupOwner,
  reviewCount,
}: AppSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [newGroupOpen, setNewGroupOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const { isMobile, setOpenMobile } = useSidebar();
  const navItems = [DASHBOARD_ITEM, MY_TASKS_ITEM, ...(isGroupOwner ? [REVIEWS_ITEM] : []), SETTINGS_ITEM];
  const badgeFor = (label: string) => (label === "My tasks" ? myTaskCount : label === "Reviews" ? reviewCount : 0);

  const closeDrawer = () => {
    if (isMobile) setOpenMobile(false);
  };
  useEffect(() => {
    setOpenMobile(false);
  }, [pathname, setOpenMobile]);

  const dim = newGroupOpen ? "pointer-events-none select-none opacity-50 blur-[3px]" : "";

  return (
    <Sidebar>
      <SidebarHeader className={`px-4 pt-5 transition-[filter,opacity] duration-200 ${dim}`}>
        <div className="flex items-center gap-3">
          <div className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Check className="size-5" />
          </div>
          <span className="text-lg font-bold tracking-tight">Deadline Buddy</span>
        </div>
      </SidebarHeader>

      <SidebarContent className={`px-2 transition-[filter,opacity] duration-200 ${dim}`}>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {navItems.map(({ label, href, icon: Icon }) => {
                const active = isNavActive(pathname, href);
                return (
                  <SidebarMenuItem key={href}>
                    <SidebarMenuButton
                      render={<Link href={href} aria-current={active ? "page" : undefined} onClick={closeDrawer} />}
                      isActive={active}
                      className={ACTIVE_STYLES + " h-10 rounded-lg font-medium"}
                    >
                      <Icon />
                      <span>{label}</span>
                      <LinkPending />
                    </SidebarMenuButton>
                    {badgeFor(label) > 0 && (
                      <SidebarMenuBadge className={active ? "text-primary-foreground" : undefined}>
                        {badgeFor(label)}
                      </SidebarMenuBadge>
                    )}
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel className="text-xs font-semibold uppercase tracking-wider">
            Groups
          </SidebarGroupLabel>
          <SidebarGroupAction aria-label="Create group" title="Create group" onClick={() => setNewGroupOpen(true)}>
            <Plus className="cursor-pointer" />
          </SidebarGroupAction>
          <SidebarGroupContent>
            <SidebarMenu>
              {groups.map((group) => {
                const href = `/dashboard/groups/${group.id}`;
                const active = pathname === href;
                return (
                  <SidebarMenuItem key={group.id}>
                    <SidebarMenuButton
                      render={<Link href={href} aria-current={active ? "page" : undefined} onClick={closeDrawer} />}
                      isActive={active}
                      className={ACTIVE_STYLES + " h-10 rounded-lg text-muted-foreground lg:h-9"}
                    >
                      <span className="min-w-0 flex-1 truncate">{group.name}</span>
                      <LinkPending />
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {showCalendar && (
          <SidebarGroup className="mt-auto border-t pt-3">
            <SidebarGroupLabel className="text-xs font-semibold uppercase tracking-wider">Deadlines</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarCalendar
                tasks={myTasks}
                groups={groups}
                nowIso={nowIso}
                weekStartsOn={weekStartsOn}
                onNavigate={closeDrawer}
              />
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>

      <SidebarFooter className={`p-4 transition-[filter,opacity] duration-200 ${dim}`}>
        <Button
          variant="ghost"
          className="h-9 w-full justify-start gap-2 text-muted-foreground"
          onClick={() => setFeedbackOpen(true)}
        >
          <MessageSquarePlus /> Send feedback
        </Button>
        <div className="flex items-center gap-3 border-t pt-4">
          <UserAvatar user={user} className="size-9" fallbackClassName="text-xs" />
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate text-sm font-semibold">{user.name}</p>
            <p className="truncate text-xs text-muted-foreground">{user.email}</p>
          </div>
          <form action={signOut}>
            <Button type="submit" variant="ghost" size="icon" aria-label="Sign out">
              <LogOut />
            </Button>
          </form>
        </div>
      </SidebarFooter>

      <FeedbackDialog
        open={feedbackOpen}
        onOpenChange={(open) => {
          setFeedbackOpen(open);
          if (!open) closeDrawer();
        }}
      />

      <NewGroupDialog
        open={newGroupOpen}
        onOpenChange={setNewGroupOpen}
        onCreated={(group) => router.push(`/dashboard/groups/${group.id}`)}
      />
    </Sidebar>
  );
}