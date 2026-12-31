"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "./Icon";

const ITEMS = [
  { href: "/", label: "Home", icon: "book" as const },
  { href: "/discover", label: "Discover", icon: "compass" as const },
  { href: "/clubs", label: "Rooms", icon: "users" as const },
  { href: "/services", label: "Market", icon: "store" as const },
  { href: "/dashboard", label: "You", icon: "sparkles" as const },
];

export function TabBar() {
  const pathname = usePathname() || "/";
  return (
    <nav className="tabbar" aria-label="Mobile navigation">
      {ITEMS.map((item) => {
        const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={active ? "active" : ""}
            aria-current={active ? "page" : undefined}
          >
            <Icon name={item.icon} size={19} filled={active} />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
