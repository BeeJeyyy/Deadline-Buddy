import type { Metadata } from "next";

import { AdminSidebar } from "@/components/admin/admin-sidebar";
import { getNewFeedbackCount, requireAdmin } from "@/lib/data/admin";

export const metadata: Metadata = {
  title: { default: "Admin · Deadline Buddy", template: "%s · Admin" },
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  const newFeedback = await getNewFeedbackCount();

  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const text = (value: unknown) => (typeof value === "string" && value.trim() ? value : null);
  const email = user.email ?? "";
  const name = text(meta.full_name) ?? text(meta.name) ?? (email.split("@")[0] || "Admin");
  const avatarUrl = text(meta.avatar_url) ?? text(meta.picture);

  return (
    <div className="min-h-screen bg-muted/30">
      <AdminSidebar user={{ name, email, avatarUrl }} newFeedback={newFeedback} />
      <div className="lg:pl-64">
        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}