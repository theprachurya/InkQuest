"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function TopNavBar() {
  const pathname = usePathname();

  const links = [
    { href: "/notebooks", label: "Plans", icon: "menu_book" },
    { href: "/mindmap", label: "Mind Map", icon: "account_tree" },
    { href: "/pomodoro", label: "Focus", icon: "timer" },
    { href: "/journal", label: "Log", icon: "import_contacts" },
    { href: "/streaks", label: "Analytics", icon: "monitoring" },
    { href: "/settings", label: "Config", icon: "settings" },
  ];

  return (
    <header className="sticky top-0 z-50 w-full bg-surface-container border-b-4 border-on-background shadow-[0px_4px_0px_0px_rgba(28,27,27,1)] flex items-center justify-between px-6 py-3">
      {/* Brand */}
      <Link href="/" className="flex items-center gap-2">
        <div className="font-display-xl text-3xl text-primary -skew-x-4">INKQUEST</div>
      </Link>

      {/* Desktop Nav */}
      <nav className="hidden xl:flex items-center gap-2">
        {links.map((link) => {
          const isActive = pathname?.startsWith(link.href);
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`flex items-center gap-2 px-4 py-2 font-headline-md text-lg uppercase transition-all -skew-x-2 border-4 border-transparent ${
                isActive
                  ? "bg-primary text-white border-on-background shadow-[4px_4px_0px_0px_rgba(28,27,27,1)]"
                  : "text-on-surface hover:bg-surface-variant hover:border-on-background"
              }`}
            >
              <span className="material-symbols-outlined text-xl">{link.icon}</span>
              {link.label}
            </Link>
          );
        })}
        <Link href="/notebooks/new" className="ml-4">
          <button className="bg-secondary text-white font-headline-md text-lg py-2 px-6 border-4 border-black-border brutal-shadow sticker-hover transition-all uppercase -skew-x-2">
            New Plan
          </button>
        </Link>
      </nav>

      {/* Mobile Nav (Bottom Bar) */}
      <nav className="xl:hidden fixed bottom-0 left-0 w-full z-50 flex justify-around items-center bg-surface-container-highest px-2 py-3 border-t-4 border-on-background shadow-[0px_-4px_0px_0px_rgba(28,27,27,1)]">
        {links.slice(0, 5).map((link) => {
          const isActive = pathname?.startsWith(link.href);
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`flex flex-col items-center justify-center p-2 transition-colors ${
                isActive ? "text-primary font-bold" : "text-on-surface"
              }`}
            >
              <span className="material-symbols-outlined text-2xl mb-1">{link.icon}</span>
              <span className="font-label-mono text-xs uppercase">{link.label}</span>
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
