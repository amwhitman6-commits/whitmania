// Resolves who is signed in on the server, so the sidebar shows the real
// teacher on first paint instead of "Demo Teacher" flicking over to a name.
//
// src/middleware.ts has already turned away anyone who isn't a teacher, so a
// missing user here means demo mode (no Supabase connected), not a break-in.

import { getServerUser } from "@/lib/supabase/server";
import DashboardShell, { type TeacherIdentity } from "./dashboard-shell";

function initialsFrom(name: string): string {
  const letters = name
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word[0])
    .join("");
  return (letters || "?").slice(0, 2).toUpperCase();
}

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getServerUser();

  let teacher: TeacherIdentity = {
    name: "Demo Teacher",
    subtitle: "Demo Mode",
    initials: "AW",
    avatarUrl: null,
  };

  if (user) {
    const meta = user.user_metadata ?? {};
    const name =
      (typeof meta.full_name === "string" && meta.full_name) ||
      (typeof meta.name === "string" && meta.name) ||
      user.email ||
      "Teacher";
    const avatarUrl =
      (typeof meta.avatar_url === "string" && meta.avatar_url) ||
      (typeof meta.picture === "string" && meta.picture) ||
      null;

    teacher = {
      name,
      subtitle: user.email ?? "Signed in",
      initials: initialsFrom(name),
      avatarUrl,
    };
  }

  return <DashboardShell teacher={teacher}>{children}</DashboardShell>;
}
