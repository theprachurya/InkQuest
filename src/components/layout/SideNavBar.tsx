import Link from "next/link";
import { cn } from "../comic/Panel";

export function SideNavBar() {
  return (
    <>
      {/* TopAppBar (Mobile) */}
      <header className="flex justify-between items-center px-6 py-4 w-full sticky top-0 z-50 bg-background md:hidden border-b-4 border-on-background shadow-[6px_6px_0px_0px_rgba(28,27,27,1)]">
        <div className="font-headline-lg-mobile text-headline-lg-mobile italic -skew-x-6 text-primary uppercase">STUDY PLANNER</div>
        <div className="flex gap-4">
          <Link href="/settings" className="hover:-rotate-1 hover:scale-105 transition-transform active:translate-x-[6px] active:translate-y-[6px] active:shadow-none">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"></path><circle cx="12" cy="12" r="3"></circle></svg>
          </Link>
        </div>
      </header>

      {/* SideNavBar (Desktop) */}
      <nav className="hidden lg:flex flex-col w-64 fixed left-0 top-0 h-screen p-4 bg-surface-container border-r-4 border-on-background shadow-[6px_0px_0px_0px_rgba(28,27,27,1)] z-40">
        <div className="mb-8">
          <Link href="/">
            <h1 className="font-display-xl text-display-xl text-primary -skew-x-4 mb-4">STUDY<br/>PLANNER</h1>
          </Link>
          <div className="flex items-center gap-3 border-4 border-black-border p-2 bg-white brutal-shadow-card">
            <div className="w-12 h-12 border-2 border-black-border bg-tertiary-fixed overflow-hidden flex items-center justify-center">
              <div className="w-full h-full bg-pow"></div>
            </div>
            <div>
              <div className="font-headline-md text-headline-md leading-none text-on-background">STUDENT</div>
              <div className="font-label-mono text-label-mono text-on-surface-variant">Power User Plan</div>
            </div>
          </div>
        </div>
        
        <ul className="flex flex-col gap-4 font-headline-md text-headline-md">
          <li>
            <Link className="flex items-center gap-3 p-3 bg-secondary text-on-secondary border-4 border-on-background -skew-x-2 shadow-[4px_4px_0px_0px_rgba(28,27,27,1)] active:translate-y-1 active:shadow-none rounded-none transition-all" href="/notebooks">
              Study Plans
            </Link>
          </li>
          <li>
            <Link className="flex items-center gap-3 p-3 border-4 border-transparent text-on-surface-variant hover:bg-surface-variant hover:skew-x-2 transition-all rounded-none" href="/pomodoro">
              Deep Focus
            </Link>
          </li>
          <li>
            <Link className="flex items-center gap-3 p-3 border-4 border-transparent text-on-surface-variant hover:bg-surface-variant hover:skew-x-2 transition-all rounded-none" href="/mindmap">
              Mind Map
            </Link>
          </li>
          <li>
            <Link className="flex items-center gap-3 p-3 border-4 border-transparent text-on-surface-variant hover:bg-surface-variant hover:skew-x-2 transition-all rounded-none" href="/journal">
              Study Log
            </Link>
          </li>
          <li>
            <Link className="flex items-center gap-3 p-3 border-4 border-transparent text-on-surface-variant hover:bg-surface-variant hover:skew-x-2 transition-all rounded-none" href="/streaks">
              Analytics
            </Link>
          </li>
          <li>
            <Link className="flex items-center gap-3 p-3 border-4 border-transparent text-on-surface-variant hover:bg-surface-variant hover:skew-x-2 transition-all rounded-none" href="/settings">
              Config
            </Link>
          </li>
        </ul>
        <div className="mt-auto mb-6">
          <Link href="/notebooks/new">
            <button className="w-full bg-primary text-white font-headline-md text-headline-md py-3 px-4 border-4 border-black-border brutal-shadow sticker-hover transition-all">
                NEW PLAN!
            </button>
          </Link>
        </div>
      </nav>

      {/* BottomNavBar (Mobile) */}
      <nav className="lg:hidden fixed bottom-0 left-0 w-full z-50 flex justify-around items-center bg-surface-container-highest px-2 py-3 border-t-4 border-on-background shadow-[0px_-4px_0px_0px_rgba(28,27,27,1)]">
        <Link className="flex flex-col items-center justify-center text-on-surface p-2 hover:bg-primary-container hover:text-on-primary-container" href="/notebooks">
          <span className="font-label-mono text-label-mono uppercase">Plans</span>
        </Link>
        <Link className="flex flex-col items-center justify-center bg-tertiary text-on-tertiary border-2 border-on-background rounded-none py-1 px-3 scale-110 -rotate-2 active:scale-95" href="/pomodoro">
          <span className="font-label-mono text-label-mono uppercase">Focus</span>
        </Link>
        <Link className="flex flex-col items-center justify-center text-on-surface p-2 hover:bg-primary-container hover:text-on-primary-container" href="/journal">
          <span className="font-label-mono text-label-mono uppercase">Log</span>
        </Link>
        <Link className="flex flex-col items-center justify-center text-on-surface p-2 hover:bg-primary-container hover:text-on-primary-container" href="/settings">
          <span className="font-label-mono text-label-mono uppercase">Config</span>
        </Link>
      </nav>
    </>
  );
}
