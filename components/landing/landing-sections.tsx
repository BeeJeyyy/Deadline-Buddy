import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  Check,
  ChevronDown,
  ClipboardCheck,
  FileText,
  LayoutDashboard,
  Link2,
  ListChecks,
  LogIn,
  MessageCircle,
  Moon,
  ShieldCheck,
  Smartphone,
  Sparkles,
  UserCog,
  Users,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { LOGIN_HREF, NAV_LINKS } from "@/lib/landing";
import { AppWindow, BoardMockup, MyTasksMockup, ReviewMockup } from "./landing-mockups";

const container = "mx-auto w-full max-w-6xl px-4 sm:px-6";

function SectionHeading({ id, eyebrow, title, children }: { id?: string; eyebrow: string; title: string; children?: React.ReactNode }) {
  return (
    <div id={id} className="mx-auto max-w-2xl scroll-mt-24 text-center">
      <p className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">{eyebrow}</p>
      <h2 className="mt-3 text-balance text-3xl font-bold tracking-tight sm:text-4xl">{title}</h2>
      {children && <p className="mt-4 text-balance text-base text-muted-foreground sm:text-lg">{children}</p>}
    </div>
  );
}

/* ── Hero ────────────────────────────────────────────────────────── */

export function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-[radial-gradient(60%_50%_at_50%_0%,var(--muted),transparent_70%)]" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] bg-[size:56px_56px] opacity-60 [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)]" />
      </div>

      <div className={`${container} pb-16 pt-14 text-center sm:pt-20 lg:pb-24`}>
        <a
          href="#features"
          className="mx-auto inline-flex items-center gap-2 rounded-full border bg-background/80 px-3.5 py-1.5 text-xs font-medium text-muted-foreground shadow-sm backdrop-blur transition-colors hover:text-foreground"
        >
          <Sparkles className="size-3.5" />
          New: review requests and PDF progress reports
          <ArrowRight className="size-3.5" />
        </a>

        <h1 className="mx-auto mt-6 max-w-3xl text-balance text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
          Group projects, finally <span className="underline decoration-foreground/25 decoration-4 underline-offset-8">on time</span>.
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-balance text-base text-muted-foreground sm:text-lg">
          One place for your group to split tasks, track deadlines, and see who has finished what. No more chasing
          groupmates in the chat.
        </p>

        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Button size="lg" className="h-12 w-full rounded-xl px-6 text-base sm:w-auto" nativeButton={false} render={<Link href={LOGIN_HREF} />}>
            <LogIn /> Get started with Google
          </Button>
          <Button
            size="lg"
            variant="outline"
            className="h-12 w-full rounded-xl px-6 text-base sm:w-auto"
            nativeButton={false}
            render={<a href="#how-it-works" />}
          >
            See how it works
          </Button>
        </div>
        <p className="mt-4 text-xs text-muted-foreground">No extra password to remember. Works on phone, tablet and laptop.</p>

        <div className="mx-auto mt-14 max-w-5xl">
          <AppWindow label="A group board showing tasks in To do, In progress and Done columns, with due dates and assignees">
            <BoardMockup />
          </AppWindow>
        </div>
      </div>
    </section>
  );
}

/* ── Features ────────────────────────────────────────────────────── */

const FEATURES = [
  {
    icon: LayoutDashboard,
    title: "Board, List and Team views",
    text: "See every task as a board, a checklist, or by teammate. Switch views in one tap.",
  },
  {
    icon: CalendarDays,
    title: "A calendar that shows what's due",
    text: "Your sidebar calendar highlights due, overdue and finished days. Hover a date to see which tasks.",
  },
  {
    icon: ListChecks,
    title: "My tasks, across every group",
    text: "Only the tasks assigned to you, each labeled with its group, so nothing gets lost when you have many.",
  },
  {
    icon: Link2,
    title: "Invite with one link",
    text: "Share a link. Groupmates can preview the group before signing in, then join with their Google account.",
  },
  {
    icon: ClipboardCheck,
    title: "“Tapos na” reviews",
    text: "Members send finished work to the leader privately. The leader approves it or asks for changes.",
  },
  {
    icon: FileText,
    title: "PDF progress reports",
    text: "Download who finished what and when, with a summary of the whole group. Ready to hand in.",
  },
];

const ALSO = [
  { icon: ShieldCheck, label: "Leader and member roles" },
  { icon: MessageCircle, label: "Ready-made messages for your group chat" },
  { icon: LogIn, label: "Sign in with Google" },
  { icon: Smartphone, label: "Works on any screen" },
  { icon: Moon, label: "Light and dark mode" },
];

export function Features() {
  return (
    <section id="features" className="scroll-mt-16 border-t bg-muted/30 py-20 sm:py-24">
      <div className={container}>
        <SectionHeading eyebrow="Features" title="Everything a group project needs, nothing it doesn't">
          Built around how student groups actually work: one leader, a few members, and a deadline.
        </SectionHeading>

        <ul className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <li key={title} className="rounded-2xl border bg-background p-6 transition-shadow hover:shadow-md">
              <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                <Icon className="size-5" />
              </span>
              <h3 className="mt-5 font-semibold">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p>
            </li>
          ))}
        </ul>

        <ul className="mt-10 flex flex-wrap items-center justify-center gap-2">
          {ALSO.map(({ icon: Icon, label }) => (
            <li key={label} className="flex items-center gap-2 rounded-full border bg-background px-3.5 py-1.5 text-sm text-muted-foreground">
              <Icon className="size-4" />
              {label}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ── How it works ────────────────────────────────────────────────── */

const STEPS = [
  { title: "Create a group", text: "Name your project and share the invite link with your groupmates." },
  { title: "Assign tasks and deadlines", text: "The leader splits the work, sets due dates and priorities, and assigns each task." },
  { title: "Track, review, finish", text: "Members update their tasks and send “Tapos na”. The leader checks and approves." },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-16 py-20 sm:py-24">
      <div className={container}>
        <SectionHeading eyebrow="How it works" title="From first message to final submission in three steps" />

        <ol className="mt-14 grid gap-6 md:grid-cols-3">
          {STEPS.map((step, index) => (
            <li key={step.title} className="relative rounded-2xl border p-6">
              <span className="flex size-9 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                {index + 1}
              </span>
              <h3 className="mt-5 font-semibold">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ── Showcase: two product moments ───────────────────────────────── */

function ShowcaseRow({
  eyebrow,
  title,
  text,
  points,
  reverse,
  children,
}: {
  eyebrow: string;
  title: string;
  text: string;
  points: string[];
  reverse?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
      <div className={reverse ? "lg:order-2" : undefined}>
        <p className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">{eyebrow}</p>
        <h3 className="mt-3 text-balance text-2xl font-bold tracking-tight sm:text-3xl">{title}</h3>
        <p className="mt-4 text-muted-foreground">{text}</p>
        <ul className="mt-6 space-y-3">
          {points.map((point) => (
            <li key={point} className="flex items-start gap-3 text-sm">
              <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                <Check className="size-3" />
              </span>
              {point}
            </li>
          ))}
        </ul>
      </div>
      <div className={reverse ? "lg:order-1" : undefined}>{children}</div>
    </div>
  );
}

export function Showcase() {
  return (
    <section className="border-t bg-muted/30 py-20 sm:py-24">
      <div className={`${container} space-y-24`}>
        <ShowcaseRow
          eyebrow="Stay focused"
          title="Everyone sees exactly what's theirs"
          text="No more scrolling a group chat to remember your part. Your tasks live in one list, grouped by what needs you first."
          points={["Overdue and due-soon tasks come first", "Each task shows which group it belongs to", "Only your own tasks, never your groupmates'"]}
        >
          <AppWindow label="The My tasks page, showing an overdue task and two tasks due soon">
            <MyTasksMockup />
          </AppWindow>
        </ShowcaseRow>

        <ShowcaseRow
          reverse
          eyebrow="Keep it honest"
          title="Review work before it counts as done"
          text="When a member finishes, they send a private “Tapos na” with a note and a link to their work. Only the leader can open it."
          points={["Approve, or ask for changes with a comment", "The leader jumps straight to that member's tasks to verify", "Approving credits the member in your progress report"]}
        >
          <AppWindow label="A review request: a member's note and link, with Approve and Ask for changes buttons">
            <ReviewMockup />
          </AppWindow>
        </ShowcaseRow>
      </div>
    </section>
  );
}

/* ── Roles ───────────────────────────────────────────────────────── */

const ROLES = [
  {
    icon: UserCog,
    title: "For leaders",
    points: [
      "Create groups and invite groupmates with a link",
      "Assign tasks, due dates and priorities",
      "Send a ready-made reminder to your group chat",
      "Review submissions, approve or ask for changes",
      "Download a PDF report of the whole group",
    ],
  },
  {
    icon: Users,
    title: "For members",
    points: [
      "See only your tasks, across every group",
      "Move your tasks forward as you work",
      "Send “Tapos na” with a note and a link to your work",
      "Read the leader's feedback right on your task",
      "Keep an eye on deadlines in your sidebar calendar",
    ],
  },
];

export function Roles() {
  return (
    <section className="py-20 sm:py-24">
      <div className={container}>
        <SectionHeading eyebrow="Roles" title="Clear roles, so everyone knows their part" />
        <div className="mt-14 grid gap-4 md:grid-cols-2">
          {ROLES.map(({ icon: Icon, title, points }) => (
            <div key={title} className="rounded-2xl border p-6 sm:p-8">
              <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                <Icon className="size-5" />
              </span>
              <h3 className="mt-5 text-lg font-semibold">{title}</h3>
              <ul className="mt-4 space-y-3">
                {points.map((point) => (
                  <li key={point} className="flex items-start gap-3 text-sm text-muted-foreground">
                    <Check className="mt-0.5 size-4 shrink-0 text-foreground" />
                    {point}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ── FAQ ─────────────────────────────────────────────────────────── */

const FAQS = [
  {
    q: "Do I need to create a password?",
    a: "No. You sign in with your Google account, so there is nothing extra to remember.",
  },
  {
    q: "How do my groupmates join?",
    a: "The group leader shares an invite link. Groupmates can preview the group first, then sign in with Google to join. If a link ends up with the wrong people, the leader can reset it.",
  },
  {
    q: "Who can see my tasks?",
    a: "Only the members of your group. Private “Tapos na” requests are visible to you and your group's leader, nobody else.",
  },
  {
    q: "Can I use it on my phone?",
    a: "Yes. Deadline Buddy works in the browser on phones, tablets and laptops, and you can add it to your home screen.",
  },
  {
    q: "Can I keep a record of who did what?",
    a: "Yes. Download a PDF progress report with completed tasks, who finished them, and when.",
  },
];

export function Faq() {
  return (
    <section id="faq" className="scroll-mt-16 border-t bg-muted/30 py-20 sm:py-24">
      <div className={container}>
        <SectionHeading eyebrow="FAQ" title="Questions, answered" />
        <div className="mx-auto mt-12 max-w-2xl divide-y rounded-2xl border bg-background">
          {FAQS.map((item) => (
            <details key={item.q} className="group px-5 py-4 sm:px-6">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium [&::-webkit-details-marker]:hidden">
                {item.q}
                <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ── Final call to action and footer ─────────────────────────────── */

export function FinalCta() {
  return (
    <section className="py-20 sm:py-24">
      <div className={container}>
        <div className="rounded-3xl bg-primary px-6 py-14 text-center text-primary-foreground sm:px-12 sm:py-16">
          <h2 className="mx-auto max-w-2xl text-balance text-3xl font-bold tracking-tight sm:text-4xl">
            Ready to stop chasing groupmates?
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-balance text-primary-foreground/70">
            Create your first group in under a minute. All you need is a Google account.
          </p>
          <Button
            size="lg"
            variant="secondary"
            className="mt-8 h-12 rounded-xl px-6 text-base"
            nativeButton={false}
            render={<Link href={LOGIN_HREF} />}
          >
            <LogIn /> Get started with Google
          </Button>
        </div>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="border-t">
      <div className={`${container} flex flex-col items-center justify-between gap-6 py-10 sm:flex-row`}>
        <Link href="/" className="flex items-center gap-2.5 font-bold tracking-tight">
          <span className="flex size-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Check className="size-3.5" />
          </span>
          Deadline Buddy
        </Link>

        <nav aria-label="Footer">
          <ul className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
            {NAV_LINKS.map((link) => (
              <li key={link.href}>
                <a href={link.href} className="transition-colors hover:text-foreground">
                  {link.label}
                </a>
              </li>
            ))}
            <li>
              <Link href={LOGIN_HREF} className="transition-colors hover:text-foreground">
                Sign in
              </Link>
            </li>
            <li>
              <Link href="/privacy" className="transition-colors hover:text-foreground">
                Privacy
              </Link>
            </li>
            <li>
              <Link href="/terms" className="transition-colors hover:text-foreground">
                Terms
              </Link>
            </li>
          </ul>
        </nav>

        <p className="text-sm text-muted-foreground">© {new Date().getFullYear()} Deadline Buddy</p>
      </div>
    </footer>
  );
}