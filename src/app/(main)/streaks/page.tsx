"use client";

import { useState, useEffect } from "react";

import { Panel } from "@/components/comic/Panel";

interface StreaksStats {
  wellnessScore: number;
  focusSessions: number;
  focusMinutes: number;
  breakCount: number;
}

export default function StreaksPage() {
  const [stats, setStats] = useState<StreaksStats | null>(null);
  const [heatmap, setHeatmap] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchStats() {
      try {
        const res = await fetch('/api/streaks');
        if (res.ok) {
          const data = await res.json();
          setStats(data.stats);
          setHeatmap(data.heatmap);
        }
      } catch (err) {
        console.error('Failed to fetch streaks', err);
      } finally {
        setLoading(false);
      }
    }
    fetchStats();
  }, []);

  // Generate simple 28-day grid for the heatmap
  const pastDays = Array.from({ length: 28 }).map((_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (27 - i));
    return d.toISOString().split("T")[0];
  });

  return (
    <div className="min-h-[calc(100vh-100px)] p-8 relative flex flex-col items-center">
      
      <div className="max-w-4xl w-full relative z-10 flex flex-col gap-12">
        <header className="mb-4 flex flex-col md:flex-row justify-between md:items-end">
          <h1 className="font-display-xl text-5xl md:text-6xl text-primary -skew-x-2 uppercase border-b-4 border-black-border pb-4 inline-block">
            Study Analytics
          </h1>
          <a 
            href="/api/export" 
            target="_blank"
            download="study_quest_export.csv"
            className="mt-4 md:mt-0 font-label-mono uppercase border-4 border-black-border bg-tertiary text-on-tertiary px-4 py-2 brutal-shadow sticker-hover flex items-center gap-2 max-w-fit"
          >
            <span className="material-symbols-outlined text-lg">download</span>
            Export Data CSV
          </a>
        </header>

        {loading ? (
          <Panel color="var(--surface)" className="text-center py-12">
            <h2 className="font-headline-lg text-2xl uppercase animate-pulse">Calculating...</h2>
          </Panel>
        ) : (
          <div className="space-y-12">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Wellness Score Card */}
              <Panel color="var(--primary)" className="text-white transform -rotate-1 brutal-shadow border-4 border-black-border p-6 flex flex-col items-center justify-center relative overflow-hidden">
                <div className="absolute top-2 left-2 w-full h-full border-4 border-black-border opacity-20 pointer-events-none"></div>
                <h2 className="font-headline-md text-2xl uppercase mb-4 text-center">Wellness Score</h2>
                <div className="font-display-xl text-[120px] leading-none text-center drop-shadow-[6px_6px_0px_#141414]" style={{ WebkitTextStroke: "2px #141414" }}>
                  {stats?.wellnessScore || 0}
                </div>
                <div className="font-label-mono text-sm font-bold mt-4 uppercase bg-ink text-white px-3 py-1 -skew-x-2">Max 100 points per day</div>
              </Panel>

              {/* Today's Focus Card */}
              <Panel color="var(--surface)" className="text-on-surface transform rotate-1 brutal-shadow border-4 border-black-border p-6 relative">
                <h2 className="font-headline-md text-2xl uppercase mb-6 border-b-4 border-black-border pb-2">Today&apos;s Focus</h2>
                <div className="flex flex-col gap-6 text-xl font-bold font-body-lg">
                  <div className="flex justify-between border-b-2 border-dashed border-black-border pb-2">
                    <span className="uppercase">Focus Sessions</span>
                    <span className="bg-ink text-white px-2 py-1 font-label-mono text-sm">{stats?.focusSessions || 0}</span>
                  </div>
                  <div className="flex justify-between border-b-2 border-dashed border-black-border pb-2">
                    <span className="uppercase">Focus Minutes</span>
                    <span className="bg-ink text-white px-2 py-1 font-label-mono text-sm">{stats?.focusMinutes || 0}</span>
                  </div>
                  <div className="flex justify-between border-b-2 border-dashed border-black-border pb-2">
                    <span className="uppercase">Breaks Taken</span>
                    <span className="bg-ink text-white px-2 py-1 font-label-mono text-sm">{stats?.breakCount || 0}</span>
                  </div>
                </div>
              </Panel>
            </div>

            {/* Streak Heatmap Panel */}
            <Panel color="var(--paper)" className="brutal-shadow border-4 border-black-border p-6">
              <h2 className="font-headline-md text-3xl uppercase mb-8 border-b-4 border-black-border pb-2 inline-block -skew-x-2 bg-zap text-ink px-4 py-1">28-Day Consistency Heatmap</h2>
              <div className="grid grid-cols-7 gap-3">
                {pastDays.map(day => {
                  const minutes = heatmap[day] || 0;
                  // Color intensity based on minutes studied
                  let bg = "bg-surface-container";
                  if (minutes > 0 && minutes <= 25) bg = "bg-[#B0E57C]"; // Lighter green
                  else if (minutes > 25 && minutes <= 60) bg = "bg-[#79D62F]"; // Mid green
                  else if (minutes > 60) bg = "bg-[#39FF14]"; // Neon streak green

                  return (
                    <div 
                      key={day} 
                      title={`${day}: ${minutes} minutes`}
                      className={`aspect-square border-4 border-black-border ${bg} flex flex-col items-center justify-center font-bold text-xs transform hover:scale-110 hover:-rotate-3 transition-transform shadow-[2px_2px_0px_0px_#141414] cursor-crosshair`}
                    >
                      <span className="font-label-mono text-[10px] sm:text-xs text-ink">{minutes > 0 ? `${minutes}m` : ""}</span>
                    </div>
                  );
                })}
              </div>
              <div className="flex justify-between mt-4 font-label-mono text-sm uppercase font-bold text-on-surface-variant px-2">
                <span>4 Weeks Ago</span>
                <span>Today</span>
              </div>
            </Panel>
          </div>
        )}
      </div>
    </div>
  );
}
