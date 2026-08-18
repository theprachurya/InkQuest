import Link from "next/link";

export default function Home() {
  return (
    <>
      {/* TopAppBar */}
      <header className="w-full border-b-4 border-on-surface shadow-[6px_6px_0px_0px_rgba(28,27,27,1)] bg-surface z-50 relative">
        <div className="flex justify-between items-center px-8 py-4">
          <div className="flex items-center gap-4">
            <Link href="/" className="font-headline-lg text-headline-lg italic uppercase text-primary -rotate-2 hover:-rotate-1 hover:scale-105 transition-transform active:translate-x-1 active:translate-y-1 active:shadow-none">
              STUDY PLANNER
            </Link>
          </div>
          <nav className="hidden md:flex gap-6 items-center">
            <Link href="/notebooks" className="font-label-mono text-label-mono text-on-surface hover:-rotate-1 hover:scale-105 transition-transform active:translate-x-1 active:translate-y-1">
              Dashboard
            </Link>
            <Link href="/notebooks" className="font-label-mono text-label-mono text-primary font-bold hover:-rotate-1 hover:scale-105 transition-transform active:translate-x-1 active:translate-y-1 border-b-4 border-primary">
              Plans
            </Link>
          </nav>
          <div className="flex items-center gap-4">
            <Link href="/api/auth/signin">
              <button className="text-primary hover:-rotate-1 hover:scale-105 transition-transform active:translate-x-1 active:translate-y-1">
                <span className="material-symbols-outlined text-3xl">account_circle</span>
              </button>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content Canvas */}
      <main className="flex-grow flex flex-col items-center justify-center p-4 md:p-8 gap-12 mt-12 overflow-hidden">
        {/* Hero Section */}
        <section className="w-full max-w-6xl mx-auto flex flex-col items-center text-center gap-8 relative z-10 my-16">
          {/* Skewed Sticker Container */}
          <div className="bg-surface-bright border-4 border-black-border brutal-shadow p-8 md:p-16 transform -skew-x-2 -rotate-1 relative group w-full max-w-4xl">
            {/* Abstract decorative shape behind */}
            <div className="absolute -top-8 -left-8 w-24 h-24 bg-tertiary-fixed rounded-full border-4 border-black-border -z-10 group-hover:scale-110 transition-transform"></div>
            <div className="absolute -bottom-6 -right-6 w-32 h-32 bg-primary-fixed border-4 border-black-border transform rotate-12 -z-10 group-hover:-rotate-12 transition-transform"></div>
            
            <h1 className="font-display-xl text-5xl md:text-7xl uppercase text-on-surface mb-6 relative font-black leading-none">
              <span className="relative z-10 text-primary-container drop-shadow-[4px_4px_0px_#141414]">LEVEL UP</span>
              <br/> 
              YOUR STUDYING
            </h1>
            <p className="font-body-lg text-body-lg text-on-surface-variant max-w-2xl mx-auto mb-10 transform skew-x-2 rotate-1">
              Transform your learning into a streamlined workflow. Focus deeply, track your progress, and conquer your academic goals.
            </p>
            <Link href="/api/auth/signin">
              <button className="bg-primary-container text-on-primary-container border-4 border-black-border brutal-shadow font-headline-md text-headline-md px-10 py-4 uppercase tracking-wider hover:rotate-1 hover:scale-105 transition-transform active:scale-95 z-20 relative">
                  START PLANNING
              </button>
            </Link>
          </div>
        </section>

        {/* Features Bento Grid */}
        <section className="w-full max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8 z-10">
          {/* Feature 1: AI Generation */}
          <div className="bg-secondary-container text-on-secondary-container border-4 border-black-border brutal-shadow p-6 flex flex-col gap-4 transform rotate-1 hover:-rotate-1 transition-transform relative group h-full">
            <div className="w-16 h-16 bg-surface border-4 border-black-border flex items-center justify-center -mt-10 mx-auto transform -rotate-3 group-hover:rotate-12 transition-transform shadow-[4px_4px_0px_0px_#141414]">
              <span className="material-symbols-outlined text-4xl text-on-surface" style={{ fontVariationSettings: "'FILL' 1" }}>psychology</span>
            </div>
            <h3 className="font-headline-md text-headline-md uppercase text-center mt-2 border-b-4 border-on-surface pb-2">Smart Scheduling</h3>
            <p className="font-body-md text-body-md text-center flex-grow">
              Harness advanced AI to synthesize subjects and schedules into actionable study plans instantly.
            </p>
            <div className="mt-auto flex justify-center">
              <span className="bg-surface text-on-surface font-label-mono text-label-mono border-2 border-on-surface px-3 py-1 uppercase transform skew-x-3">Skill: AI Synthesis</span>
            </div>
          </div>

          {/* Feature 2: Pomodoro Boss Fights */}
          <div className="bg-tertiary-container text-on-tertiary-container border-4 border-black-border brutal-shadow p-6 flex flex-col gap-4 transform -rotate-2 hover:rotate-2 transition-transform relative group h-full md:-translate-y-4">
            <div className="w-16 h-16 bg-surface border-4 border-black-border flex items-center justify-center -mt-10 mx-auto transform rotate-6 group-hover:-rotate-12 transition-transform shadow-[4px_4px_0px_0px_#141414]">
              <span className="material-symbols-outlined text-4xl text-on-surface" style={{ fontVariationSettings: "'FILL' 1" }}>timer</span>
            </div>
            <h3 className="font-headline-md text-headline-md uppercase text-center mt-2 border-b-4 border-on-surface pb-2">Deep Focus Sessions</h3>
            <p className="font-body-md text-body-md text-center flex-grow">
              Face off against distraction demons. Set your focus timer and defeat tasks in intense, timed combat rounds.
            </p>
            <div className="mt-auto flex justify-center">
              <span className="bg-surface text-on-surface font-label-mono text-label-mono border-2 border-on-surface px-3 py-1 uppercase transform -skew-x-3">Skill: Time Attack</span>
            </div>
          </div>

          {/* Feature 3: Streak Heatmap */}
          <div className="bg-surface-bright text-on-surface border-4 border-black-border brutal-shadow p-6 flex flex-col gap-4 transform rotate-2 hover:-rotate-1 transition-transform relative group h-full">
            <div className="w-16 h-16 bg-primary-fixed border-4 border-black-border flex items-center justify-center -mt-10 mx-auto transform -rotate-6 group-hover:rotate-12 transition-transform shadow-[4px_4px_0px_0px_#141414]">
              <span className="material-symbols-outlined text-4xl text-on-surface" style={{ fontVariationSettings: "'FILL' 1" }}>local_fire_department</span>
            </div>
            <h3 className="font-headline-md text-headline-md uppercase text-center mt-2 border-b-4 border-on-surface pb-2">Streak Heatmap</h3>
            <p className="font-body-md text-body-md text-center flex-grow">
              Visualize your unyielding progress. Watch your map light up as you maintain daily study streaks and build momentum.
            </p>
            <div className="mt-auto flex justify-center w-full">
              <div className="w-full h-6 border-2 border-on-surface bg-surface-container relative overflow-hidden">
                <div className="absolute top-0 left-0 h-full w-[75%] bg-[var(--streak)] border-r-2 border-on-surface halftone-progress"></div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="w-full border-t-4 border-on-surface mt-auto bg-[url('https://www.transparenttextures.com/patterns/halftone-dots.png')] bg-surface-container-highest z-50">
        <div className="w-full py-8 px-8 flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="font-headline-md text-headline-md text-primary hover:text-primary hover:italic transition-colors duration-200">
            STUDY PLANNER
          </div>
          <div className="flex gap-6 items-center">
            <Link href="#" className="font-label-mono text-label-mono text-on-surface-variant hover:text-primary hover:italic transition-colors duration-200">Privacy Scroll</Link>
            <Link href="#" className="font-label-mono text-label-mono text-on-surface-variant hover:text-primary hover:italic transition-colors duration-200">Terms of Engagement</Link>
            <Link href="#" className="font-label-mono text-label-mono text-on-surface-variant hover:text-primary hover:italic transition-colors duration-200">Support Guild</Link>
          </div>
          <div className="font-label-mono text-label-mono text-on-surface">
            © 2024 STUDY PLANNER - MAXIMIZE YOUR POTENTIAL
          </div>
        </div>
      </footer>
    </>
  );
}
