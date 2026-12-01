"use client";

import Link from "next/link";
import { useParams, usePathname } from "next/navigation";

export default function QuestLayout({ children }: { children: React.ReactNode }) {
  const params = useParams();
  const questId = params.id as string;
  const pathname = usePathname();

  return (
    <div className="max-w-4xl mx-auto h-[calc(100vh-100px)] flex flex-col pt-8">
      {/* Header */}
      <div className="flex justify-between items-end border-b-4 border-black-border pb-4 mb-4 shrink-0">
        <div>
          <Link href="/notebooks" className="font-label-mono text-label-mono text-on-surface-variant hover:text-primary transition-colors flex items-center gap-1 mb-2">
            <span className="material-symbols-outlined text-sm">arrow_back</span>
            Back to Plans
          </Link>
          <h1 className="font-display-xl text-4xl md:text-5xl text-primary -skew-x-2 uppercase">
            Study Plan Details
          </h1>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-3 mb-6 shrink-0">
        <Link 
          href={`/notebooks/${questId}`}
          className={`px-4 py-2 font-headline-md text-headline-md uppercase border-4 border-black-border -skew-x-2 transition-transform ${pathname === `/notebooks/${questId}` ? 'bg-primary text-on-primary brutal-shadow translate-x-[-2px] translate-y-[-2px]' : 'bg-surface hover:bg-surface-variant'}`}
        >
          Plan & Video Recs
        </Link>
        <Link 
          href={`/notebooks/${questId}/flashcards`}
          className={`px-4 py-2 font-headline-md text-headline-md uppercase border-4 border-black-border -skew-x-2 transition-transform ${pathname === `/notebooks/${questId}/flashcards` ? 'bg-primary text-on-primary brutal-shadow translate-x-[-2px] translate-y-[-2px]' : 'bg-surface hover:bg-surface-variant'}`}
        >
          Flashcards (SM-2)
        </Link>
        <Link 
          href={`/notebooks/${questId}/qa`}
          className={`px-4 py-2 font-headline-md text-headline-md uppercase border-4 border-black-border -skew-x-2 transition-transform ${pathname === `/notebooks/${questId}/qa` ? 'bg-primary text-on-primary brutal-shadow translate-x-[-2px] translate-y-[-2px]' : 'bg-surface hover:bg-surface-variant'}`}
        >
          AI Tutor Chat
        </Link>
      </div>

      {/* Main Content Area */}
      <div className="flex-grow flex flex-col overflow-hidden">
        {children}
      </div>
    </div>
  );
}
