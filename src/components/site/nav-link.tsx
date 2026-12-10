"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_LINK_CLASS, isActivePath } from "./nav-styles";

/** Link do menu principal que marca a seção atual (aria-current + destaque). */
export function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <Link href={href} aria-current={isActivePath(pathname, href) ? "page" : undefined} className={NAV_LINK_CLASS}>
      {children}
    </Link>
  );
}
