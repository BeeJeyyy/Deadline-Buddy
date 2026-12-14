import { getNavData } from "@/lib/data/nav";
import { MobileTabBar } from "./mobile-tab-bar";

export async function MobileNav() {
  const nav = await getNavData();
  return <MobileTabBar {...nav} />;
}