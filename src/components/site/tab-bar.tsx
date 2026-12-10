"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { TabBarList, type Tab } from "./tab-bar-parts";

/** Barra de abas com a aba atual marcada (aria-current="page"). */
export function TabBar({ tabs, cta }: { tabs: Tab[]; cta: ReactNode }) {
  const pathname = usePathname();
  return <TabBarList tabs={tabs} cta={cta} pathname={pathname} />;
}
