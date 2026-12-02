"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";

export function TopNavBar({
  userEmail,
  userName,
}: {
  userEmail?: string;
  userName?: string;
}) {
  const pathname = usePathname();

  const links = [
    { href: "/today", label: "Today", icon: "today" },
    { href: "/notebooks", label: "Plans", icon: "menu_book" },
    { href: "/assignments", label: "Tasks", icon: "checklist" },
    { href: "/grades", label: "Grades", icon: "calculate" },
    { href: "/mindmap", label: "Map", icon: "account_tree" },
    { href: "/pomodoro", label: "Focus", icon: "timer" },
    { href: "/journal", label: "Log", icon: "import_contacts" },
    { href: "/streaks", label: "Stats", icon: "monitoring" },
    { href: "/settings", label: "Config", icon: "settings" },
  ];

  return (
    <header className="sticky top-0 z-50 w-full bg-surface-container border-b-4 border-on-background shadow-[0px_4px_0px_0px_var(--ink)] flex items-center justify-between px-4 md:px-6 py-2.5 gap-2">
      <Link href="/today" className="flex items-center gap-2 shrink-0">
        <div className="font-display-xl text-2xl md:text-3xl text-primary -skew-x-4">INKQUEST</div>
      </Link>

      {/* Desktop Nav */}
      <nav className="hidden xl:flex items-center gap-1 flex-wrap">
        {links.map((link) => {
          const isActive = pathname?.startsWith(link.href);
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`flex items-center gap-1.5 px-3 py-1.5 font-headline-md text-sm uppercase transition-all -skew-x-2 border-2 ${
                isActive
                  ? "bg-primary text-white border-on-background shadow-[3px_3px_0px_0px_var(--ink)]"
                  : "border-transparent text-on-surface hover:bg-surface-variant hover:border-on-background"
              }`}
            >
              <span className="material-symbols-outlined text-lg">{link.icon}</span>
              {link.label}
            </Link>
          );
        })}
      </nav>

      <div className="flex items-center gap-2 shrink-0">
        <Link
          href="/notebooks/new"
          className="bg-secondary text-white font-headline-md text-sm py-1.5 px-3.5 border-2 border-black-border brutal-shadow sticker-hover transition-all uppercase -skew-x-2"
        >
          + Plan
        </Link>
        <button
          type="button"
          onClick={() => void signOut({ callbackUrl: "/" })}
          title={`Sign out (${userName || userEmail || "student"})`}
          className="bg-surface text-on-surface font-label-mono text-xs uppercase font-bold py-1.5 px-2.5 border-2 border-black-border hover:bg-error hover:text-white transition-colors"
        >
          Sign Out
        </button>
      </div>

      {/* Mobile / Tablet Bottom Nav */}
      <nav className="xl:hidden fixed bottom-0 left-0 w-full z-50 flex justify-around items-center bg-surface-container-highest px-1 py-2 border-t-4 border-on-background shadow-[0px_-4px_0px_0px_var(--ink)] overflow-x-auto">
        {links.slice(0, 6).map((link) => {
          const isActive = pathname?.startsWith(link.href);
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`flex flex-col items-center justify-center px-2 py-1 transition-colors shrink-0 ${
                isActive ? "text-primary font-bold" : "text-on-surface"
              }`}
            >
              <span className="material-symbols-outlined text-xl mb-0.5">{link.icon}</span>
              <span className="font-label-mono text-[10px] uppercase">{link.label}</span>
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
