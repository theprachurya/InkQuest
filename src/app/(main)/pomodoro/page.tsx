"use client";

import { useState, useRef } from "react";
import { SpeechBubble } from "@/components/comic/SpeechBubble";
import { Panel } from "@/components/comic/Panel";
import { useTimer } from "@/components/TimerProvider";

export default function DeepFocusPage() {
  const [activeTab, setActiveTab] = useState<"pomodoro" | "stopwatch">("pomodoro");
  const { isActive, timeLeft, initialTime, sessionType, toggleTimer, switchPreset } = useTimer();

  // Stopwatch state (local to page, or we could put it in context too, but usually stopwatch is session-based and we just want to track time)
  // The user asked for "Stopwatch tab to /pomodoro/page.tsx" and "Do you want the ability to save...". Since the user didn't respond to the stopwatch save question but approved the plan, I'll just make a simple local stopwatch for now.
  const [stopwatchTime, setStopwatchTime] = useState(0);
  const [stopwatchActive, setStopwatchActive] = useState(false);
  const stopwatchRef = useRef<NodeJS.Timeout | null>(null);

  const toggleStopwatch = () => {
    if (stopwatchActive) {
      if (stopwatchRef.current) clearInterval(stopwatchRef.current);
      setStopwatchActive(false);
    } else {
      setStopwatchActive(true);
      stopwatchRef.current = setInterval(() => {
        setStopwatchTime((t) => t + 1);
      }, 1000);
    }
  };

  const resetStopwatch = () => {
    if (stopwatchRef.current) clearInterval(stopwatchRef.current);
    setStopwatchActive(false);
    setStopwatchTime(0);
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, "0");
    const s = (seconds % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  const formatStopwatchTime = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60).toString().padStart(2, "0");
    const s = (seconds % 60).toString().padStart(2, "0");
    return h > 0 ? `${h}:${m}:${s}` : `${m}:${s}`;
  };

  const radius = 120;
  const circumference = 2 * Math.PI * radius;
  const progress = initialTime > 0 ? ((initialTime - timeLeft) / initialTime) * 100 : 0;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  return (
    <div className="h-full flex flex-col items-center justify-center p-4 md:p-8">
      <div className="mb-12">
        <SpeechBubble tailPosition="bottom-left" color="var(--zap)">
          <h1 className="text-4xl font-black uppercase text-ink">Deep Focus</h1>
        </SpeechBubble>
      </div>

      <div className="flex gap-4 mb-8">
        <button
          onClick={() => setActiveTab("pomodoro")}
          className={`font-headline-md text-lg uppercase px-6 py-2 border-4 border-black-border -skew-x-2 transition-transform ${
            activeTab === "pomodoro" ? "bg-primary text-white brutal-shadow scale-105" : "bg-surface hover:bg-surface-variant text-on-surface"
          }`}
        >
          Pomodoro
        </button>
        <button
          onClick={() => setActiveTab("stopwatch")}
          className={`font-headline-md text-lg uppercase px-6 py-2 border-4 border-black-border -skew-x-2 transition-transform ${
            activeTab === "stopwatch" ? "bg-primary text-white brutal-shadow scale-105" : "bg-surface hover:bg-surface-variant text-on-surface"
          }`}
        >
          Stopwatch
        </button>
      </div>

      {activeTab === "pomodoro" ? (
        <div className="flex flex-col items-center gap-8 w-full max-w-lg">
          <div className="flex flex-wrap justify-center gap-4">
            <button
              onClick={() => switchPreset(50, "focus")}
              className={`px-4 py-2 font-headline-md uppercase text-sm border-4 border-black-border -skew-x-2 transition-all ${
                sessionType === "focus" && initialTime === 50 * 60
                  ? "bg-pow text-white brutal-shadow"
                  : "bg-white text-ink hover:bg-surface-variant"
              }`}
            >
              50m Focus
            </button>
            <button
              onClick={() => switchPreset(25, "focus")}
              className={`px-4 py-2 font-headline-md uppercase text-sm border-4 border-black-border -skew-x-2 transition-all ${
                sessionType === "focus" && initialTime === 25 * 60
                  ? "bg-pow text-white brutal-shadow"
                  : "bg-white text-ink hover:bg-surface-variant"
              }`}
            >
              25m Focus
            </button>
            <button
              onClick={() => switchPreset(5, "break")}
              className={`px-4 py-2 font-headline-md uppercase text-sm border-4 border-black-border -skew-x-2 transition-all ${
                sessionType === "break" && initialTime === 5 * 60
                  ? "bg-combo text-white brutal-shadow"
                  : "bg-white text-ink hover:bg-surface-variant"
              }`}
            >
              5m Break
            </button>
            <button
              onClick={() => switchPreset(15, "break")}
              className={`px-4 py-2 font-headline-md uppercase text-sm border-4 border-black-border -skew-x-2 transition-all ${
                sessionType === "break" && initialTime === 15 * 60
                  ? "bg-combo text-white brutal-shadow"
                  : "bg-white text-ink hover:bg-surface-variant"
              }`}
            >
              15m Break
            </button>
          </div>

          <Panel color="var(--paper)" className="relative flex items-center justify-center p-8 bg-surface-container-lowest brutal-shadow-card">
            <svg className="w-64 h-64 md:w-80 md:h-80 transform -rotate-90">
              <circle
                cx="50%"
                cy="50%"
                r={radius}
                className="stroke-surface-variant fill-none"
                strokeWidth="16"
              />
              <circle
                cx="50%"
                cy="50%"
                r={radius}
                className={`fill-none transition-all duration-1000 ease-linear ${
                  sessionType === "focus" ? "stroke-primary" : "stroke-combo"
                }`}
                strokeWidth="16"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="font-display-xl text-6xl md:text-7xl font-black text-on-surface tracking-tighter -skew-x-2">
                {formatTime(timeLeft)}
              </span>
              <span className="font-label-mono text-sm uppercase text-on-surface-variant font-bold mt-2">
                {sessionType}
              </span>
            </div>
          </Panel>

          <button
            onClick={toggleTimer}
            className={`font-headline-md text-2xl uppercase px-12 py-4 border-4 border-black-border brutal-shadow sticker-hover transition-all -skew-x-2 flex items-center gap-2 ${
              isActive ? "bg-surface-variant text-on-surface-variant" : "bg-primary text-white"
            }`}
          >
            <span className="material-symbols-outlined text-3xl">
              {isActive ? "pause" : "play_arrow"}
            </span>
            {isActive ? "Pause" : "Start"}
          </button>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-8 w-full max-w-lg">
          <Panel color="var(--paper)" className="w-full relative flex items-center justify-center py-20 bg-surface-container-lowest brutal-shadow-card">
            <div className="flex flex-col items-center justify-center">
              <span className="font-display-xl text-7xl md:text-8xl font-black text-on-surface tracking-tighter -skew-x-2">
                {formatStopwatchTime(stopwatchTime)}
              </span>
              <span className="font-label-mono text-sm uppercase text-on-surface-variant font-bold mt-4">
                Elapsed Time
              </span>
            </div>
          </Panel>

          <div className="flex gap-4">
            <button
              onClick={toggleStopwatch}
              className={`font-headline-md text-2xl uppercase px-10 py-4 border-4 border-black-border brutal-shadow sticker-hover transition-all -skew-x-2 flex items-center gap-2 ${
                stopwatchActive ? "bg-surface-variant text-on-surface-variant" : "bg-primary text-white"
              }`}
            >
              <span className="material-symbols-outlined text-3xl">
                {stopwatchActive ? "pause" : "play_arrow"}
              </span>
              {stopwatchActive ? "Pause" : "Start"}
            </button>
            <button
              onClick={resetStopwatch}
              className="font-headline-md text-2xl uppercase px-8 py-4 border-4 border-black-border brutal-shadow sticker-hover transition-all -skew-x-2 flex items-center gap-2 bg-error text-white"
            >
              <span className="material-symbols-outlined text-3xl">replay</span>
              Reset
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
