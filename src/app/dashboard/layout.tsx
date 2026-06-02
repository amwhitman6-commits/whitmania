"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Gamepad2,
  LayoutDashboard,
  FolderOpen,
  Plus,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
  { href: "/dashboard/games", icon: FolderOpen, label: "My Games" },
  { href: "/dashboard/games/new", icon: Plus, label: "Create Game" },
  { href: "/dashboard/analytics", icon: BarChart3, label: "Analytics" },
];

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen flex">
      {/* ───── Mobile overlay ───── */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* ───── Sidebar ───── */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-64 bg-surface border-r border-border-subtle flex flex-col transition-transform duration-200 lg:translate-x-0 lg:static lg:z-auto",
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        {/* Logo */}
        <div className="h-16 flex items-center justify-between px-5 border-b border-border-subtle">
          <Link href="/dashboard" className="flex items-center gap-2">
            <Gamepad2 className="w-6 h-6 text-neon-mint" />
            <span className="text-lg font-bold tracking-tight">
              <span className="text-neon-mint">Mastery</span>
              <span className="text-text-secondary ml-0.5">Arcade</span>
            </span>
          </Link>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-text-muted hover:text-text-primary"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 p-3 space-y-1">
          {navItems.map(({ href, icon: Icon, label }) => {
            const isActive =
              href === "/dashboard"
                ? pathname === "/dashboard"
                : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                onClick={() => setSidebarOpen(false)}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                  isActive
                    ? "bg-neon-mint/10 text-neon-mint"
                    : "text-text-secondary hover:bg-elevated hover:text-text-primary"
                )}
              >
                <Icon className="w-5 h-5" />
                {label}
              </Link>
            );
          })}
        </nav>

        {/* Bottom */}
        <div className="p-3 border-t border-border-subtle space-y-1">
          <button className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-text-secondary hover:bg-elevated hover:text-text-primary transition-colors w-full">
            <Settings className="w-5 h-5" />
            Settings
          </button>
          <Link
            href="/"
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-text-secondary hover:bg-elevated hover:text-text-primary transition-colors w-full"
          >
            <LogOut className="w-5 h-5" />
            Sign Out
          </Link>
        </div>

        {/* Teacher card */}
        <div className="p-4 border-t border-border-subtle">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-neon-mint/20 flex items-center justify-center text-neon-mint text-sm font-bold">
              AW
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">Demo Teacher</p>
              <p className="text-xs text-text-muted truncate">Demo Mode</p>
            </div>
          </div>
        </div>
      </aside>

      {/* ───── Main Content ───── */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar (mobile) */}
        <header className="h-16 flex items-center justify-between px-4 border-b border-border-subtle lg:hidden">
          <button
            onClick={() => setSidebarOpen(true)}
            className="text-text-secondary hover:text-text-primary"
          >
            <Menu className="w-6 h-6" />
          </button>
          <Link href="/dashboard" className="flex items-center gap-2">
            <Gamepad2 className="w-5 h-5 text-neon-mint" />
            <span className="font-bold text-sm">
              <span className="text-neon-mint">Mastery</span>
              <span className="text-text-secondary">Arcade</span>
            </span>
          </Link>
          <div className="w-6" /> {/* spacer */}
        </header>

        <main className="flex-1 overflow-y-auto">{children}</main>
      </div>
    </div>
  );
}
