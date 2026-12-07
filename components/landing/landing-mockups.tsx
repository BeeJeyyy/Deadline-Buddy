import { CalendarDays, Check, ClipboardCheck, ExternalLink, LayoutGrid, SlidersHorizontal, SquareCheckBig } from "lucide-react";

import { cn } from "@/lib/utils";


export function AppWindow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div
      role="img"
      aria-label={label}
      className="overflow-hidden rounded-2xl border bg-card text-left shadow-[0_24px_70px_-24px_rgb(0_0_0/0.3)]"
    >
      <div aria-hidden="true">
        <div className="flex items-center gap-1.5 border-b bg-muted/50 px-4 py-3">
          <span className="size-2.5 rounded-full bg-foreground/15" />
          <span className="size-2.5 rounded-full bg-foreground/15" />
          <span className="size-2.5 rounded-full bg-foreground/15" />
        </div>
        {children}
      </div>
    </div>
  );
}

function Avatar({ initials, className }: { initials: string; className?: string }) {
  return (
    <span
      className={cn(
        "flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-[8px] font-semibold text-primary-foreground",
        className,
      )}
    >
      {initials}
    </span>
  );
}

function Pill({ children, dark }: { children: React.ReactNode; dark?: boolean }) {
  return (
    <span
      className={cn(
        "rounded-full border px-2 py-0.5 text-[10px] font-medium",
        dark ? "border-transparent bg-primary text-primary-foreground" : "bg-background text-muted-foreground",
      )}
    >
      {children}
    </span>
  );
}


type MockCard = { title: string; due: string; who: string; high?: boolean; overdue?: boolean; done?: boolean };

const COLUMNS: { name: string; cards: MockCard[] }[] = [
  {
    name: "To do",
    cards: [
      { title: "Write the introduction", due: "Nov 20", who: "BJ", high: true },
      { title: "Prepare survey questions", due: "Nov 22", who: "MS" },
    ],
  },
  {
    name: "In progress",
    cards: [
      { title: "Draft Chapter 1", due: "Overdue · Nov 11", who: "BJ", overdue: true },
      { title: "Gather 20 references", due: "Nov 18", who: "JR" },
    ],
  },
  {
    name: "Done",
    cards: [
      { title: "Pick topic and split roles", due: "Nov 5", who: "MS", done: true },
      { title: "Set up the shared folder", due: "Nov 7", who: "JR", done: true },
    ],
  },
];

export function BoardMockup() {
  return (
    <div className="flex">
      <div className="hidden w-48 shrink-0 flex-col gap-1 border-r bg-muted/30 p-3 md:flex">
        <div className="mb-2 flex items-center gap-2 px-1 text-xs font-bold">
          <span className="flex size-6 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <Check className="size-3.5" />
          </span>
          Deadline Buddy
        </div>
        {[
          { icon: LayoutGrid, label: "Dashboard" },
          { icon: SquareCheckBig, label: "My tasks" },
          { icon: SlidersHorizontal, label: "Settings" },
        ].map(({ icon: Icon, label }) => (
          <div key={label} className="flex items-center gap-2 rounded-md px-2 py-1.5 text-[11px] font-medium text-muted-foreground">
            <Icon className="size-3.5" />
            {label}
          </div>
        ))}
        <p className="mt-3 px-2 text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Groups</p>
        <div className="rounded-md bg-primary px-2 py-1.5 text-[11px] font-medium text-primary-foreground">Thesis Capstone</div>
        <div className="px-2 py-1.5 text-[11px] text-muted-foreground">Biology Report</div>
        <div className="mt-auto rounded-lg border bg-background p-2">
          <p className="mb-1.5 flex items-center gap-1 text-[10px] font-semibold">
            <CalendarDays className="size-3" /> November
          </p>
          <div className="grid grid-cols-7 gap-0.5 text-center text-[8px] text-muted-foreground">
            {Array.from({ length: 28 }, (_, i) => {
              const day = i + 1;
              const due = day === 11 || day === 18 || day === 20 || day === 22;
              return (
                <span
                  key={day}
                  className={cn(
                    "rounded-sm py-0.5",
                    due && "bg-primary font-semibold text-primary-foreground",
                    day === 11 && "bg-destructive/20 text-destructive",
                  )}
                >
                  {day}
                </span>
              );
            })}
          </div>
        </div>
      </div>

      <div className="min-w-0 flex-1 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <p className="text-sm font-bold sm:text-base">Thesis Capstone</p>
            <div className="hidden gap-1 rounded-lg border p-0.5 text-[10px] font-medium sm:flex">
              <span className="rounded-md bg-primary px-2 py-1 text-primary-foreground">Board</span>
              <span className="px-2 py-1 text-muted-foreground">List</span>
              <span className="px-2 py-1 text-muted-foreground">Team</span>
            </div>
          </div>
          <div className="w-32 space-y-1">
            <p className="text-[9px] text-muted-foreground">2 of 6 tasks done</p>
            <div className="h-1 rounded-full bg-muted">
              <div className="h-1 w-1/3 rounded-full bg-primary" />
            </div>
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {COLUMNS.map((column, index) => (
            <div key={column.name} className={cn("space-y-2 rounded-xl border p-2.5", index > 0 && "max-sm:hidden")}>
              <p className="flex items-center gap-1.5 px-1 text-[11px] font-semibold">
                {column.name} <span className="font-normal text-muted-foreground">{column.cards.length}</span>
              </p>
              {column.cards.map((card) => (
                <div key={card.title} className="space-y-2 rounded-lg border bg-background p-2.5">
                  <p className={cn("text-[11px] font-medium leading-snug", card.done && "text-muted-foreground line-through")}>
                    {card.title}
                  </p>
                  <div className="flex items-center justify-between gap-1">
                    <div className="flex flex-wrap items-center gap-1">
                      <Pill dark={card.overdue}>{card.due}</Pill>
                      {card.high && <Pill>High</Pill>}
                    </div>
                    <Avatar initials={card.who} />
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}


type MockRow = { title: string; group: string; badge: string; dark?: boolean };

export function MyTasksMockup() {
  const sections: { label: string; rows: MockRow[] }[] = [
    {
      label: "Overdue · 1",
      rows: [{ title: "Draft Chapter 1", group: "Thesis Capstone", badge: "Overdue · Nov 11", dark: true }],
    },
    {
      label: "Due soon · 2",
      rows: [
        { title: "Gather 20 references", group: "Thesis Capstone", badge: "Nov 18" },
        { title: "Lab report: Part B", group: "Biology Report", badge: "Nov 21" },
      ],
    },
  ];

  return (
    <div className="space-y-4 p-4 sm:p-5">
      <div className="grid grid-cols-3 gap-2">
        {[
          ["3", "Open"],
          ["1", "Overdue"],
          ["2", "Due this week"],
        ].map(([value, label]) => (
          <div key={label} className="rounded-lg border p-2.5">
            <p className="text-lg font-bold leading-none">{value}</p>
            <p className="mt-1 text-[10px] text-muted-foreground">{label}</p>
          </div>
        ))}
      </div>
      {sections.map((section) => (
        <div key={section.label} className="space-y-1.5">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{section.label}</p>
          {section.rows.map((row) => (
            <div key={row.title} className="flex items-center gap-3 rounded-lg border bg-background px-3 py-2.5">
              <span className="size-4 shrink-0 rounded-full border-2" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium">{row.title}</p>
                <p className="truncate text-[10px] text-muted-foreground">{row.group}</p>
              </div>
              <Pill dark={row.dark}>{row.badge}</Pill>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}


export function ReviewMockup() {
  return (
    <div className="space-y-3 p-4 sm:p-5">
      <div className="space-y-4 rounded-xl border bg-background p-4">
        <div className="flex items-start gap-3">
          <Avatar initials="MS" className="size-8 text-[10px]" />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold">Maria Santos</p>
            <p className="text-[10px] text-muted-foreground">Sent this today · Thesis Capstone</p>
          </div>
          <Pill dark>Waiting for admin</Pill>
        </div>
        <div className="space-y-0.5">
          <p className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Task</p>
          <p className="text-sm font-semibold">Write the introduction</p>
        </div>
        <div className="space-y-0.5">
          <p className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Their note</p>
          <p className="text-xs">Tapos na po! Nasa link yung final draft. Thank you!</p>
        </div>
        <div className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[11px] font-medium">
          <ExternalLink className="size-3" /> Open their work
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-lg border bg-background py-2 text-center text-[11px] font-medium">Ask for changes</div>
        <div className="flex items-center justify-center gap-1.5 rounded-lg bg-primary py-2 text-[11px] font-medium text-primary-foreground">
          <ClipboardCheck className="size-3" /> Approve
        </div>
      </div>
    </div>
  );
}