"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowDownLeft, ArrowLeftRight, BarChart3, ChevronDown, CircleHelp,
  Command, CreditCard, FileChartColumn, LayoutDashboard, Menu, Plus, Settings2, Wallet,
  X,
} from "lucide-react";
import { TransactionDialog, type TransactionItem } from "@/components/TransactionDialog";

const navigation = [
  { label: "Overview", href: "/", icon: LayoutDashboard },
  { label: "Transactions", href: "/transactions", icon: ArrowLeftRight },
  { label: "Analytics", href: "/analytics", icon: BarChart3 },
  { label: "Categories", href: "/categories", icon: CreditCard },
  { label: "Reports", href: "/reports", icon: FileChartColumn },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<TransactionItem | null>(null);
  const [dialogKey, setDialogKey] = useState(0);
  const [currency, setCurrency] = useState("INR");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dateText] = useState(() => new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" }).format(new Date()));

  useEffect(() => {
    fetch("/api/settings").then((response) => {
      if (!response.ok) throw new Error("Could not load preferences");
      return response.json();
    }).then((data) => {
      document.documentElement.dataset.theme = data.settings.theme;
      setCurrency(data.settings.currency);
    }).catch((error: unknown) => console.error("Could not load appearance preferences", error));
    const open = (event: Event) => {
      const transaction = (event as CustomEvent<TransactionItem | undefined>).detail;
      setEditing(transaction ?? null);
      setDialogKey((key) => key + 1);
      setDialogOpen(true);
    };
    window.addEventListener("open-transaction", open);
    const updateSettings = (event: Event) => {
      const settings = (event as CustomEvent<{ theme: string; currency: string }>).detail;
      document.documentElement.dataset.theme = settings.theme;
      setCurrency(settings.currency);
    };
    window.addEventListener("settings-updated", updateSettings);
    return () => {
      window.removeEventListener("open-transaction", open);
      window.removeEventListener("settings-updated", updateSettings);
    };
  }, []);

  function navigationLinks() {
    return navigation.map(({ label, href, icon: Icon }) => (
      <Link
        key={href}
        href={href}
        onClick={() => setMobileOpen(false)}
        className={`nav-link ${pathname === href ? "active" : ""}`}
      >
        <Icon size={18} strokeWidth={1.8} />
        <span>{label}</span>
        {label === "Overview" && <span className="nav-indicator" />}
      </Link>
    ));
  }

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileOpen ? "sidebar-open" : ""}`}>
        <Link className="brand" href="/" aria-label="Pennywise home">
          <span className="brand-mark"><Wallet size={19} strokeWidth={2.2} /></span>
          <span>pennywise<span className="brand-period">.</span></span>
        </Link>
        <div className="workspace-switch">
          <span className="workspace-avatar">P</span>
          <span className="workspace-copy"><strong>Personal space</strong><small>Local workspace</small></span>
          <ChevronDown size={15} />
        </div>
        <div className="sidebar-label">WORKSPACE</div>
        <nav className="main-nav" aria-label="Main navigation">{navigationLinks()}</nav>
        <div className="sidebar-label manage-label">MANAGE</div>
        <nav className="main-nav" aria-label="Manage navigation">
          <Link className={`nav-link ${pathname === "/settings" ? "active" : ""}`} href="/settings" onClick={() => setMobileOpen(false)}>
            <Settings2 size={18} strokeWidth={1.8} /><span>Settings</span>
          </Link>
          <Link className={`nav-link ${pathname === "/import" ? "active" : ""}`} href="/import" onClick={() => setMobileOpen(false)}>
            <ArrowDownLeft size={18} strokeWidth={1.8} /><span>Import data</span>
          </Link>
        </nav>
        <div className="sidebar-spacer" />
        <div className="sidebar-promo">
          <span className="promo-icon"><Command size={17} /></span>
          <strong>Your money, in focus.</strong>
          <p>Private by design. Your data stays right here on this device.</p>
        </div>
        <div className="profile-card">
          <span className="profile-avatar">T</span>
          <span className="profile-copy"><strong>Personal account</strong><small>Local only</small></span>
          <CircleHelp size={17} color="#798391" />
        </div>
      </aside>
      {mobileOpen && <button className="mobile-backdrop" onClick={() => setMobileOpen(false)} aria-label="Close navigation" />}
      <main className="main-panel">
        <header className="topbar">
          <button className="mobile-menu icon-button" onClick={() => setMobileOpen(!mobileOpen)} aria-label={mobileOpen ? "Close menu" : "Open menu"}>
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          <div className="topbar-context"><span className="context-dot" /> Your finances <span className="context-divider">/</span> <span className="context-date">{dateText}</span></div>
          <div className="topbar-actions">
            <span className="local-badge"><span /> Local & private</span>
            <button className="button button-primary button-small" onClick={() => { setEditing(null); setDialogKey((key) => key + 1); setDialogOpen(true); }}><Plus size={16} /> Add transaction</button>
          </div>
        </header>
        <div className="page-content">{children}</div>
      </main>
      <TransactionDialog
        key={dialogKey}
        open={dialogOpen}
        onClose={() => { setDialogOpen(false); setEditing(null); }}
        transaction={editing}
        currency={currency}
        onSaved={() => { setDialogOpen(false); setEditing(null); router.refresh(); }}
      />
    </div>
  );
}
