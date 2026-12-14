"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, ClipboardCheck, LayoutGrid, SlidersHorizontal, SquareCheckBig, type LucideIcon } from "lucide-react";

interface Tab {
  href: string;
  label: string;
  icon: LucideIcon;
  match: (pathname: string) => boolean;
  badge?: number;
  badgeClassName?: string;
}

const NEUTRAL_BADGE = "bg-primary text-primary-foreground";
const ALERT_BADGE = "bg-destructive text-white";

interface MobileTabBarProps {
  myTaskCount: number;
  reviewCount: number;
  isGroupOwner: boolean;
}

export function MobileTabBar({ myTaskCount, reviewCount, isGroupOwner }: MobileTabBarProps) {
  const pathname = usePathname();

  const tabs: Tab[] = [
    {
      href: "/dashboard",
      label: "Home",
      icon: LayoutGrid,
      match: (p) => p === "/dashboard" || p.startsWith("/dashboard/groups"),
    },
    { href: "/dashboard/tasks", label: "My tasks", icon: SquareCheckBig, match: (p) => p.startsWith("/dashboard/tasks"), badge: myTaskCount, badgeClassName: NEUTRAL_BADGE },
    { href: "/dashboard/calendar", label: "Calendar", icon: CalendarDays, match: (p) => p.startsWith("/dashboard/calendar") },
    ...(isGroupOwner
      ? [{ href: "/dashboard/review", label: "Reviews", icon: ClipboardCheck, match: (p: string) => p.startsWith("/dashboard/review"), badge: reviewCount, badgeClassName: ALERT_BADGE }]
      : []),
    { href: "/dashboard/settings", label: "Settings", icon: SlidersHorizontal, match: (p) => p.startsWith("/dashboard/settings") },
  ];

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/85 backdrop-blur-xl supports-[backdrop-filter]:bg-background/70 md:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <ul className="mx-auto flex max-w-md items-stretch justify-around px-1">
        {tabs.map((tab) => {
          const active = tab.match(pathname);
          const count = tab.badge ?? 0;
          return (
            <li key={tab.href} className="min-w-0 flex-1">
              <Link
                href={tab.href}
                aria-current={active ? "page" : undefined}
                aria-label={count > 0 ? `${tab.label}, ${count}` : tab.label}
                className={`flex min-h-14 select-none flex-col items-center justify-center gap-0.5 px-1 pb-1.5 pt-2 transition-[color,transform] active:scale-95 ${
                  active ? "text-primary" : "text-muted-foreground"
                }`}
              >
                <TabContent tab={tab} active={active} count={count} />
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function TabContent({ tab, active, count }: { tab: Tab; active: boolean; count: number }) {
  const { pending } = useLinkStatus();
  const Icon = tab.icon;
  return (
    <>
      <span className="relative">
        <Icon className={`size-6 ${pending ? "animate-pulse" : ""}`} strokeWidth={active ? 2.4 : 1.8} aria-hidden="true" />
        {count > 0 && (
          <span
            aria-hidden="true"
            className={`absolute -right-3 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-semibold leading-none ${tab.badgeClassName ?? NEUTRAL_BADGE}`}
          >
            {count > 99 ? "99+" : count}
          </span>
        )}
      </span>
      <span className="max-w-full truncate text-[10px] font-medium leading-tight">{tab.label}</span>
    </>
  );
}