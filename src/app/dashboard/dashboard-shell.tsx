"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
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
import { getSupabase } from "@/lib/supabase/client";
import { ThemeToggle } from "@/components/theme-toggle";

const navItems = [
  { href: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
  { href: "/dashboard/games", icon: FolderOpen, label: "My Games" },
  { href: "/dashboard/games/new", icon: Plus, label: "Create Game" },
  { href: "/dashboard/analytics", icon: BarChart3, label: "Analytics" },
];

/** Whoever is signed in, resolved on the server so the sidebar never flashes. */
export interface TeacherIdentity {
  name: string;
  subtitle: string;
  initials: string;
  avatarUrl: string | null;
}

/**
 * The sidebar is painted in the constant Dusk tokens rather than in `ink`.
 * `ink` flips to near-white in the dark theme, which would turn the sidebar
 * into a bright slab at night; `surface` stays a deep green in both themes and
 * still separates from the dark page ground by a hairline.
 */
export default function DashboardShell({
  teacher,
  children,
}: {
  teacher: TeacherIdentity;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    setSigningOut(true);
    const sb = getSupabase();
    if (sb) await sb.auth.signOut();
    // refresh() throws away the cached server render of this layout, so the
    // teacher's name doesn't linger on screen after they've signed out.
    router.replace("/login");
    router.refresh();
  }

  const sidebarItem =
    "flex items-center gap-3 px-3 py-2.5 rounded-[2px] text-sm font-medium text-dim hover:bg-raised hover:text-chalk transition-colors w-full";

  return (
    <div className="min-h-screen flex">
      {/* ───── Mobile overlay ───── */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-ground/60 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* ───── Sidebar ───── */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-64 bg-surface border-r border-raised flex flex-col transition-transform duration-200 lg:translate-x-0 lg:static lg:z-auto",
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        {/* Logo */}
        <div className="h-16 flex items-center justify-between px-5 border-b border-raised">
          <Link href="/dashboard" className="flex items-center gap-2">
            <Gamepad2 className="w-6 h-6 text-correct" />
            <span className="text-lg font-bold tracking-tight">
              <span className="text-chalk">Mastery</span>
              <span className="text-dim ml-0.5">Arcade</span>
            </span>
          </Link>
          <button
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation"
            className="lg:hidden text-dim hover:text-chalk"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Nav — the active item carries a rule as well as a colour. */}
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
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-[2px] text-sm font-medium transition-colors",
                  isActive
                    ? "bg-raised text-correct border-l-2 border-correct pl-[10px]"
                    : "text-dim hover:bg-raised hover:text-chalk"
                )}
              >
                <Icon className="w-5 h-5" />
                {label}
              </Link>
            );
          })}
        </nav>

        {/* Bottom */}
        <div className="p-3 border-t border-raised space-y-1">
          <div className="[&_button]:text-dim [&_button:hover]:bg-raised [&_button:hover]:text-chalk">
            <ThemeToggle />
          </div>
          <button className={sidebarItem}>
            <Settings className="w-5 h-5" />
            Settings
          </button>
          <button
            onClick={handleSignOut}
            disabled={signingOut}
            className={cn(sidebarItem, "disabled:opacity-50")}
          >
            <LogOut className="w-5 h-5" />
            {signingOut ? "Signing out…" : "Sign Out"}
          </button>
        </div>

        {/* Teacher card */}
        <div className="p-4 border-t border-raised">
          <div className="flex items-center gap-3">
            {teacher.avatarUrl ? (
              // Google's own avatar host. Plain <img> on purpose: a 36px picture
              // isn't worth a remote-image config or per-render optimization.
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={teacher.avatarUrl}
                alt=""
                referrerPolicy="no-referrer"
                className="w-9 h-9 rounded-full object-cover"
              />
            ) : (
              <div className="w-9 h-9 rounded-full bg-raised flex items-center justify-center text-correct text-sm font-bold">
                {teacher.initials}
              </div>
            )}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-chalk truncate">
                {teacher.name}
              </p>
              <p className="text-xs text-dim truncate">{teacher.subtitle}</p>
            </div>
          </div>
        </div>
      </aside>

      {/* ───── Main Content ───── */}
      <div className="flex-1 flex flex-col min-w-0 bg-paper">
        {/* Top bar (mobile) */}
        <header className="h-16 flex items-center justify-between px-4 border-b border-rule lg:hidden">
          <button
            onClick={() => setSidebarOpen(true)}
            aria-label="Open navigation"
            className="text-muted hover:text-ink"
          >
            <Menu className="w-6 h-6" />
          </button>
          <Link href="/dashboard" className="flex items-center gap-2">
            <Gamepad2 className="w-5 h-5 text-leaf-deep" />
            <span className="font-bold text-sm">
              <span className="text-ink">Mastery</span>
              <span className="text-muted ml-0.5">Arcade</span>
            </span>
          </Link>
          <div className="w-6" /> {/* spacer */}
        </header>

        <main className="flex-1 overflow-y-auto">{children}</main>
      </div>
    </div>
  );
}
