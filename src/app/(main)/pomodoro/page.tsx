"use client";

import { useState, useRef, useEffect } from "react";
import { SpeechBubble } from "@/components/comic/SpeechBubble";
import { Panel } from "@/components/comic/Panel";
import { useTimer } from "@/components/TimerProvider";
import { AMBIENT_TRACKS } from "@/lib/ambient";

export default function DeepFocusPage() {
  const [activeTab, setActiveTab] = useState<"pomodoro" | "stopwatch">("pomodoro");
  const {
    isActive,
    timeLeft,
    initialTime,
    sessionType,
    ambientTrack,
    ambientVolume,
    isMuted,
    spokenAlert,
    toggleTimer,
    switchPreset,
    selectAmbientTrack,
    setAmbientVolume,
    toggleMuted,
    setSpokenAlert,
  } = useTimer();

  const [stopwatchTime, setStopwatchTime] = useState(0);
  const [stopwatchActive, setStopwatchActive] = useState(false);
  const stopwatchRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => {
      if (stopwatchRef.current) clearInterval(stopwatchRef.current);
    };
  }, []);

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
    <div className="h-full flex flex-col items-center justify-center p-4 md:p-8 gap-10">
      <div>
        <SpeechBubble tailPosition="bottom-left" color="var(--zap)">
          <h1 className="text-4xl font-black uppercase text-ink">Deep Focus</h1>
        </SpeechBubble>
      </div>

      <div className="flex gap-4">
        <button
          onClick={() => setActiveTab("pomodoro")}
          className={`font-headline-md text-lg uppercase px-6 py-2 border-4 border-black-border -skew-x-2 transition-transform ${
            activeTab === "pomodoro"
              ? "bg-primary text-white brutal-shadow scale-105"
              : "bg-surface hover:bg-surface-variant text-on-surface"
          }`}
        >
          Pomodoro
        </button>
        <button
          onClick={() => setActiveTab("stopwatch")}
          className={`font-headline-md text-lg uppercase px-6 py-2 border-4 border-black-border -skew-x-2 transition-transform ${
            activeTab === "stopwatch"
              ? "bg-primary text-white brutal-shadow scale-105"
              : "bg-surface hover:bg-surface-variant text-on-surface"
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

          <Panel
            color="var(--paper)"
            className="relative flex items-center justify-center p-8 bg-surface-container-lowest brutal-shadow-card"
          >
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
          <Panel
            color="var(--paper)"
            className="w-full relative flex items-center justify-center py-20 bg-surface-container-lowest brutal-shadow-card"
          >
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

      {/* Ambient Soundscapes & Spoken Alert Controls */}
      <Panel color="var(--paper)" className="w-full max-w-2xl border-4 border-black-border brutal-shadow p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-4 border-black-border pb-3">
          <div>
            <h2 className="font-headline-md text-xl uppercase text-primary -skew-x-2">
              Ambient Soundscapes
            </h2>
            <p className="font-label-mono text-xs text-on-surface-variant">
              Background audio persists while you review plans or notes.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleMuted}
              className={`px-3 py-1.5 border-2 border-black-border font-label-mono text-xs uppercase font-bold ${
                isMuted ? "bg-error text-white" : "bg-surface text-on-surface hover:bg-surface-variant"
              }`}
            >
              {isMuted ? "Muted" : "Sound On"}
            </button>
            <button
              type="button"
              onClick={() => setSpokenAlert(!spokenAlert)}
              className={`px-3 py-1.5 border-2 border-black-border font-label-mono text-xs uppercase font-bold ${
                spokenAlert ? "bg-zap text-ink" : "bg-surface text-on-surface hover:bg-surface-variant"
              }`}
            >
              {spokenAlert ? "Voice Alert: On" : "Voice Alert: Off"}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {AMBIENT_TRACKS.map((track) => {
            const active = ambientTrack === track.id;
            return (
              <button
                key={track.id}
                type="button"
                onClick={() => selectAmbientTrack(track.id)}
                className={`p-3 text-left border-4 border-black-border transition-all -skew-x-1 ${
                  active
                    ? "bg-secondary text-white brutal-shadow scale-[1.02]"
                    : "bg-white text-ink hover:bg-surface-variant"
                }`}
              >
                <div className="font-headline-md text-sm uppercase">{track.label}</div>
                <div
                  className={`font-label-mono text-[11px] ${
                    active ? "text-white/90" : "text-on-surface-variant"
                  }`}
                >
                  {active ? "Playing (click to stop)" : track.subtitle}
                </div>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-4 pt-1">
          <label
            htmlFor="ambient-volume"
            className="font-label-mono text-xs uppercase font-bold text-on-surface-variant shrink-0"
          >
            Volume ({Math.round(ambientVolume * 100)}%)
          </label>
          <input
            id="ambient-volume"
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={ambientVolume}
            onChange={(e) => setAmbientVolume(parseFloat(e.target.value))}
            className="w-full accent-primary cursor-pointer"
          />
        </div>
      </Panel>
    </div>
  );
}
