"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { initials } from "@/lib/format";
import type { SessionUser } from "@/lib/auth";
import { BrandMark } from "@/components/brand-mark";
import { Icon, type IconName } from "@/components/icons";

const primaryLinks: { href: string; label: string; icon: IconName }[] = [
  { href: "/dashboard", label: "Overview", icon: "grid" },
  { href: "/quotations", label: "Quotations", icon: "quote" },
  { href: "/customers", label: "Customers", icon: "users" },
  { href: "/events", label: "Events", icon: "calendar" },
  { href: "/catalog", label: "Service catalog", icon: "box" },
  { href: "/price-list", label: "Price List Editor", icon: "receipt" },
  { href: "/invoices", label: "Invoices", icon: "receipt" },
  { href: "/payments", label: "Payments", icon: "wallet" },
];
const managementLinks: { href: string; label: string; icon: IconName }[] = [
  { href: "/reports", label: "Reports", icon: "chart" },
  { href: "/team", label: "Team & access", icon: "team" },
  { href: "/settings", label: "Business settings", icon: "settings" },
];
const routeNames: Record<string, string> = {
  dashboard: "Overview", quotations: "Quotations", customers: "Customers", events: "Events", catalog: "Service catalog", "price-list": "Price List Editor",
  invoices: "Invoices", payments: "Payments", reports: "Reports", team: "Team & access", settings: "Business settings",
};

function Brand() {
  return (
    <div style={{ padding: "8px 10px 6px" }}>
      <BrandMark inverted compact />
    </div>
  );
}

export function AppShell({ user, children }: { user: SessionUser; children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const section = pathname.split("/")[1] || "dashboard";
  const today = new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" }).format(new Date());

  async function signOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
    router.refresh();
  }

  const links = (items: typeof primaryLinks) => items.map((item) => {
    const active = section === item.href.slice(1);
    return (
      <Link key={item.href} href={item.href} onClick={() => setMobileOpen(false)} className={`nav-link${active ? " active" : ""}`} aria-current={active ? "page" : undefined}>
        <span className="nav-icon"><Icon name={item.icon} size={16} /></span>
        <span>{item.label}</span>
      </Link>
    );
  });

  return (
    <div className="app-frame">
      {mobileOpen ? <button className="sidebar-backdrop" aria-label="Close navigation" onClick={() => setMobileOpen(false)} /> : null}
      <aside className={`sidebar${mobileOpen ? " mobile-open" : ""}`}>
        <Brand />
        <div className="nav-label">WORKSPACE</div>
        <nav className="nav-list" aria-label="Workspace navigation">{links(primaryLinks)}</nav>
        <div className="nav-label" style={{ marginTop: 25 }}>INSIGHTS &amp; ADMIN</div>
        <nav className="nav-list" aria-label="Administration navigation">{links(managementLinks)}</nav>
        <div className="sidebar-spacer" />
        <div className="sidebar-note">
          <div className="sidebar-note-label"><Icon name="sparkle" size={12} style={{ display: "inline", verticalAlign: "-2px", marginRight: 5 }} />Made for moments</div>
          <p className="sidebar-note-copy">A little extra sweetness for your next celebration.</p>
        </div>
        <div className="sidebar-user">
          <div className="user-avatar">{initials(user.name)}</div>
          <div className="user-meta"><strong>{user.name}</strong><span>{user.role}</span></div>
          <button className="logout-button" title="Sign out" aria-label="Sign out" onClick={signOut}><Icon name="logout" size={15} /></button>
        </div>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <button className="mobile-menu" aria-label="Open navigation" onClick={() => setMobileOpen(true)}><Icon name="menu" /></button>
          <div className="topbar-context"><span>Royal Treats</span><span className="topbar-divider">/</span><strong>{routeNames[section] ?? "Workspace"}</strong></div>
          <div className="topbar-right">
            <span className="topbar-date">{today}</span>
            <div className="topbar-profile"><div className="user-avatar">{initials(user.name)}</div><span className="topbar-profile-name">{user.name.split(" ")[0]}</span></div>
          </div>
        </header>
        <main className="page-content">{children}</main>
      </div>
    </div>
  );
}
