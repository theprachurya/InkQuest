"use client";

import Link from "next/link";
import { useParams, usePathname } from "next/navigation";

export default function QuestLayout({ children }: { children: React.ReactNode }) {
  const params = useParams();
  const questId = params.id as string;
  const pathname = usePathname();

  const tabs = [
    { href: `/notebooks/${questId}`, label: "Plan & Schedule" },
    { href: `/notebooks/${questId}/materials`, label: "Materials & Notes" },
    { href: `/notebooks/${questId}/flashcards`, label: "Flashcards (SM-2)" },
    { href: `/notebooks/${questId}/quiz`, label: "Practice Quiz" },
    { href: `/notebooks/${questId}/qa`, label: "AI Tutor Chat" },
  ];

  return (
    <div className="max-w-5xl mx-auto min-h-[calc(100vh-120px)] flex flex-col pt-4">
      <div className="flex justify-between items-end border-b-4 border-black-border pb-4 mb-4 shrink-0">
        <div>
          <Link
            href="/notebooks"
            className="font-label-mono text-label-mono text-on-surface-variant hover:text-primary transition-colors flex items-center gap-1 mb-2"
          >
            <span className="material-symbols-outlined text-sm">arrow_back</span>
            Back to Plans
          </Link>
          <h1 className="font-display-xl text-3xl md:text-5xl text-primary -skew-x-2 uppercase">
            Study Notebook
          </h1>
        </div>
      </div>

      <div className="flex flex-wrap gap-2.5 mb-6 shrink-0">
        {tabs.map((tab) => {
          const active = pathname === tab.href;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={`px-3.5 py-2 font-headline-md text-sm md:text-base uppercase border-4 border-black-border -skew-x-2 transition-transform ${
                active
                  ? "bg-primary text-on-primary brutal-shadow -translate-x-0.5 -translate-y-0.5"
                  : "bg-surface text-on-surface hover:bg-surface-variant"
              }`}
            >
              {tab.label}
            </Link>
          );
        })}
      </div>

      <div className="flex-grow flex flex-col">{children}</div>
    </div>
  );
}
