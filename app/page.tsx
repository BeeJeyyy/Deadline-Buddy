import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { LandingNavbar } from "@/components/landing/landing-navbar";
import { Faq, FinalCta, Features, Footer, Hero, HowItWorks, Roles, Showcase } from "@/components/landing/landing-sections";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Deadline Buddy: group projects, finally on time",
  description:
    "One place for your group to split tasks, track deadlines, and see who has finished what. Built for student groups.",
  openGraph: {
    title: "Deadline Buddy: group projects, finally on time",
    description: "Split tasks, track deadlines and review work together. Sign in with Google.",
    type: "website",
  },
};

export default async function LandingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) redirect("/start");

  return (
    <div className="min-h-svh bg-background text-foreground">
      <LandingNavbar />
      <main>
        <Hero />
        <Features />
        <HowItWorks />
        <Showcase />
        <Roles />
        <Faq />
        <FinalCta />
      </main>
      <Footer />
    </div>
  );
}