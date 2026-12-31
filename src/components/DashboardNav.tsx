"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Icon } from "./Icon";
import { Mascot } from "./Mascot";
import { Avatar } from "./Ui";
import { SignOutButton } from "./SignOutButton";

type IconName = React.ComponentProps<typeof Icon>["name"];
type NavLink = {
  href: string;
  label: string;
  icon: IconName;
  count?: number;
  exact?: boolean;
  /** If set, the link shows only when the user has at least one of these roles. */
  roles?: string[];
};

export type NavUser = { name: string; primary_role: string; avatar_file_id: string | null; roles?: string[] };

export function userHasAnyRole(user: { primary_role?: string; roles?: string[] }, roles?: string[]): boolean {
  if (!roles || roles.length === 0) return true;
  const has = new Set([...(user.roles ?? []), ...(user.primary_role ? [user.primary_role] : [])]);
  return roles.some((role) => has.has(role));
}

const CREATIVE_ROLES = ["author", "designer", "promoter"];
const MARKETPLACE_ROLES = ["author", "editor", "designer", "promoter", "publisher", "reviewer"];

export function RailNav({
  user,
  unread,
  messages,
}: {
  user: NavUser;
  unread: number;
  messages: number;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const main: NavLink[] = [
    { href: "/dashboard", label: "Overview", icon: "compass", exact: true },
    { href: "/dashboard/books", label: "My books", icon: "book", roles: ["author"] },
    { href: "/dashboard/library", label: "Library", icon: "bookmark" },
    { href: "/dashboard/wallet", label: "Earnings", icon: "wallet", roles: ["author"] },
  ];
  const create: NavLink[] = [
    { href: "/dashboard/studio", label: "Creative Studio", icon: "studio", roles: CREATIVE_ROLES },
    { href: "/dashboard/studio/planner", label: "Marketing planner", icon: "calendar", roles: ["author", "promoter"] },
    { href: "/dashboard/marketplace", label: "Marketplace", icon: "store", roles: MARKETPLACE_ROLES },
  ];
  const connect: NavLink[] = [
    { href: "/dashboard/messages", label: "Messages", icon: "mail", count: messages },
    { href: "/dashboard/chat", label: "Mimo assistant", icon: "sparkles" },
    { href: "/dashboard/notifications", label: "Notifications", icon: "bell", count: unread },
  ];

  const visible = (link: NavLink) => userHasAnyRole(user, link.roles);
  const mainLinks = main.filter(visible);
  const createLinks = create.filter(visible);
  const connectLinks = connect.filter(visible);

  const isActive = (link: NavLink) => {
    if (link.href === "/dashboard/studio") {
      return pathname === link.href || (pathname.startsWith(link.href + "/") && !pathname.startsWith(link.href + "/planner"));
    }
    return link.exact ? pathname === link.href : pathname === link.href || pathname.startsWith(link.href + "/");
  };

  async function logout() {
    if (busy) return;
    setBusy(true);
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    router.push("/");
    router.refresh();
  }

  return (
    <aside className="rail" aria-label="Dashboard">
      <div className="rail-inner">
        <Link href="/" className="brand" style={{ fontSize: 20 }}>
          <svg viewBox="0 0 40 40" width="30" height="30" className="brand-mark" aria-hidden="true">
            <rect x="1.5" y="1.5" width="37" height="37" rx="11" fill="#3b2a1e" />
            <path d="M11 11.5h7.6c2.2 0 3.4 1 3.4 2.7v14.6c0-1.6-1.2-2.6-3.4-2.6H11Z" fill="#f6ead7" />
            <path d="M29 11.5h-7.6c-2.2 0-3.4 1-3.4 2.7v14.6c0-1.6 1.2-2.6 3.4-2.6H29Z" fill="#e8d2b4" />
            <path d="M20 14.2v14.6" stroke="#7b5b3f" strokeWidth="1.2" />
          </svg>
          <span>Book<span style={{ fontStyle: "italic", color: "var(--clay)" }}>Verse</span></span>
        </Link>
        <Link href="/dashboard/profile" className="row" style={{ gap: 9, padding: "6px 4px", borderRadius: 12 }}>
          <Avatar name={user.name} size={34} src={user.avatar_file_id ? `/api/files/${user.avatar_file_id}` : null} />
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 13, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{user.name}</div>
            <div className="tiny muted" style={{ textTransform: "capitalize" }}>{user.primary_role}</div>
          </div>
        </Link>

        <nav className="rail-nav">
          {mainLinks.map((link) => (
            <Link key={link.href} href={link.href} className={`rail-link ${isActive(link) ? "active" : ""}`}>
              <Icon name={link.icon} /> {link.label}
            </Link>
          ))}
          {createLinks.length > 0 && <div className="rail-group-label">Create</div>}
          {createLinks.map((link) => (
            <Link key={link.href} href={link.href} className={`rail-link ${isActive(link) ? "active" : ""}`}>
              <Icon name={link.icon} /> {link.label}
            </Link>
          ))}
          <div className="rail-group-label">Connect</div>
          {connectLinks.map((link) => (
            <Link key={link.href} href={link.href} className={`rail-link ${isActive(link) ? "active" : ""}`}>
              <Icon name={link.icon} /> {link.label}
              {Boolean(link.count) && <span className="count">{link.count! > 99 ? "99+" : link.count}</span>}
            </Link>
          ))}
          <Link href="/dashboard/profile" className={`rail-link ${isActive({ href: "/dashboard/profile", label: "", icon: "settings", exact: false }) ? "active" : ""}`}>
            <Icon name="settings" /> Profile &amp; roles
          </Link>
          <Link href="/dashboard/settings" className={`rail-link ${isActive({ href: "/dashboard/settings", label: "", icon: "eye", exact: false }) ? "active" : ""}`}>
            <Icon name="eye" /> Colours &amp; fonts
          </Link>
        </nav>

        <button type="button" onClick={logout} className="rail-link" style={{ border: 0, background: "transparent", textAlign: "left", marginTop: 4 }} disabled={busy}>
          <Icon name="logout" /> {busy ? "Signing out…" : "Sign out"}
        </button>
      </div>

      <div className="rail-foot">
        <Mascot size={58} mood="wave" />
        <div className="mimo-bubble" style={{ fontSize: 11.5, padding: "8px 11px", lineHeight: 1.4 }}>
          Need a hand with your next chapter?
        </div>
      </div>
    </aside>
  );
}

export function MobileTopBar({ name, unread, avatar }: { name: string; unread: number; avatar: string | null }) {
  return (
    <div className="mobile-bar">
      <Link href="/dashboard" className="row" style={{ gap: 8, fontWeight: 600 }}>
        <Mascot size={30} mood="idle" /> BookVerse
      </Link>
      <div className="row" style={{ gap: 8 }}>
        <Link href="/dashboard/settings" className="icon-btn" aria-label="Colours and fonts">
          <Icon name="eye" size={17} />
        </Link>
        <Link href="/dashboard/notifications" className="icon-btn" aria-label="Notifications" style={{ position: "relative" }}>
          <Icon name="bell" size={17} />
          {unread > 0 && <span style={{ position: "absolute", top: -2, right: -2, background: "var(--burgundy)", color: "#fff", borderRadius: 999, fontSize: 9, padding: "1px 5px" }}>{unread}</span>}
        </Link>
        <Link href="/dashboard/profile" aria-label={`Profile for ${name}`}>
          <Avatar name={name} size={32} src={avatar ? `/api/files/${avatar}` : null} />
        </Link>
        <SignOutButton className="icon-btn" />
      </div>
    </div>
  );
}

export function MobileDock({ roles, primaryRole }: { roles: string[]; primaryRole: string }) {
  const pathname = usePathname();
  const user = { roles, primary_role: primaryRole };
  const creative = userHasAnyRole(user, CREATIVE_ROLES);
  const author = userHasAnyRole(user, ["author"]);
  const links: NavLink[] = [
    { href: "/dashboard", label: "Home", icon: "compass", exact: true },
    { href: "/discover", label: "Discover", icon: "search" },
    creative
      ? { href: "/dashboard/studio", label: "Studio", icon: "studio" }
      : { href: "/dashboard/library", label: "Library", icon: "bookmark" },
    { href: "/dashboard/chat", label: "Mimo", icon: "sparkles" },
    author
      ? { href: "/dashboard/wallet", label: "Earnings", icon: "wallet" }
      : { href: "/dashboard/profile", label: "Profile", icon: "settings" },
  ];
  return (
    <nav className="mobile-dock" aria-label="Quick navigation">
      {links.map((link) => {
        const active = link.exact ? pathname === link.href : pathname.startsWith(link.href);
        return (
          <Link key={link.href} href={link.href} className={active ? "active" : ""}>
            <Icon name={link.icon} size={19} />
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
