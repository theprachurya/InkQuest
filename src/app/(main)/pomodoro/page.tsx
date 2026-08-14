"use client";

import { useState, useEffect, useRef } from "react";
import { Panel } from "@/components/comic/Panel";

export default function FocusModePage() {
  const [sessionType, setSessionType] = useState<"focus" | "break">("focus");
  const [initialTime, setInitialTime] = useState(25 * 60);
  const [timeLeft, setTimeLeft] = useState(25 * 60);
  const [isActive, setIsActive] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showExitModal, setShowExitModal] = useState(false);
  const [ttsEnabled, setTtsEnabled] = useState(true);

  // Ambient Sound States
  const [lofiVol, setLofiVol] = useState(50);
  const [rainVol, setRainVol] = useState(0);
  const [cafeVol, setCafeVol] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);

  // Web Speech API Voice synthesis helper
  const speakVoice = (text: string) => {
    if (!ttsEnabled || typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.05;
    utterance.pitch = 1.1;
    window.speechSynthesis.speak(utterance);
  };

  const switchPreset = (minutes: number, type: "focus" | "break") => {
    setIsActive(false);
    setSessionType(type);
    const secs = minutes * 60;
    setInitialTime(secs);
    setTimeLeft(secs);
  };

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isActive && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft((time) => time - 1);
      }, 1000);
    } else if (timeLeft === 0 && isActive) {
      setIsActive(false);

      // Voice Alert
      if (sessionType === "focus") {
        speakVoice("POW! Boss defeated! Great focus, hero. Time for a well-deserved break!");
      } else {
        speakVoice("ZAP! Break is complete! Ready to embark on your next battle?");
      }

      // Save session to backend
      fetch("/api/pomodoro", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          durationMinutes: initialTime / 60,
          mode: sessionType,
          completed: true,
        }),
      })
        .then((res) => res.json())
        .then((data) => {
          console.log("Pomodoro session saved:", data);
        })
        .catch(console.error);
    }
    return () => clearInterval(interval);
  }, [isActive, timeLeft, initialTime, sessionType]);

  useEffect(() => {
    const handleFullscreenChange = () => {
      if (!document.fullscreenElement && isFullscreen) {
        setIsFullscreen(false);
        setShowExitModal(true);
      } else if (document.fullscreenElement) {
        setIsFullscreen(true);
        setShowExitModal(false);
      }
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, [isFullscreen]);

  const toggleTimer = () => {
    if (!isActive) {
      speakVoice(sessionType === "focus" ? "Quest begun! Focus now!" : "Relaxing break started.");
    }
    setIsActive(!isActive);
  };

  const toggleFullscreen = async () => {
    if (!document.fullscreenElement) {
      try {
        await containerRef.current?.requestFullscreen();
      } catch (err) {
        console.error("Error attempting to enable fullscreen:", err);
      }
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      }
    }
  };

  const minutes = Math.floor(timeLeft / 60)
    .toString()
    .padStart(2, "0");
  const seconds = (timeLeft % 60).toString().padStart(2, "0");

  return (
    <div
      ref={containerRef}
      className={`w-full min-h-[calc(100vh-100px)] flex flex-col items-center justify-center relative bg-surface overflow-hidden border-4 border-black-border shadow-[8px_8px_0px_0px_rgba(20,20,20,1)] ${
        isFullscreen ? "h-screen min-h-screen bg-background p-8" : ""
      }`}
    >
      {/* Screen Border Decoration */}
      <div className="pointer-events-none absolute inset-4 md:inset-8 border-4 border-black-border z-10 opacity-50"></div>

      {/* Top Controls */}
      <div className="absolute top-6 right-6 z-30 flex items-center gap-3">
        <button
          onClick={() => setTtsEnabled(!ttsEnabled)}
          title={ttsEnabled ? "TTS Voice Enabled" : "TTS Voice Muted"}
          className={`sticker-hover border-4 border-black-border w-12 h-12 flex items-center justify-center brutal-shadow ${
            ttsEnabled ? "bg-streak text-ink" : "bg-surface-variant text-on-surface-variant"
          }`}
        >
          <span className="material-symbols-outlined font-bold">
            {ttsEnabled ? "volume_up" : "volume_off"}
          </span>
        </button>

        <button
          onClick={toggleFullscreen}
          title={isFullscreen ? "Exit Fullscreen" : "Enter Fullscreen Focus"}
          className="sticker-hover bg-background text-on-background border-4 border-black-border w-12 h-12 flex items-center justify-center brutal-shadow"
        >
          <span className="material-symbols-outlined font-bold">
            {isFullscreen ? "fullscreen_exit" : "fullscreen"}
          </span>
        </button>
      </div>

      {/* Main Content Container */}
      <div className="relative z-20 flex flex-col items-center justify-center w-full max-w-4xl px-8 space-y-6 md:space-y-8 mt-10 pb-12">
        {/* Preset Selector */}
        <div className="flex flex-wrap justify-center gap-3">
          <button
            onClick={() => switchPreset(25, "focus")}
            className={`font-headline-md uppercase px-4 py-2 border-4 border-black-border -skew-x-2 transition-transform ${
              initialTime === 25 * 60 && sessionType === "focus"
                ? "bg-pow text-white brutal-shadow scale-105"
                : "bg-surface hover:bg-surface-variant"
            }`}
          >
            25m Focus
          </button>
          <button
            onClick={() => switchPreset(50, "focus")}
            className={`font-headline-md uppercase px-4 py-2 border-4 border-black-border -skew-x-2 transition-transform ${
              initialTime === 50 * 60 && sessionType === "focus"
                ? "bg-pow text-white brutal-shadow scale-105"
                : "bg-surface hover:bg-surface-variant"
            }`}
          >
            50m Boss Raid
          </button>
          <button
            onClick={() => switchPreset(5, "break")}
            className={`font-headline-md uppercase px-4 py-2 border-4 border-black-border -skew-x-2 transition-transform ${
              initialTime === 5 * 60 && sessionType === "break"
                ? "bg-streak text-ink brutal-shadow scale-105"
                : "bg-surface hover:bg-surface-variant"
            }`}
          >
            5m Short Rest
          </button>
          <button
            onClick={() => switchPreset(15, "break")}
            className={`font-headline-md uppercase px-4 py-2 border-4 border-black-border -skew-x-2 transition-transform ${
              initialTime === 15 * 60 && sessionType === "break"
                ? "bg-streak text-ink brutal-shadow scale-105"
                : "bg-surface hover:bg-surface-variant"
            }`}
          >
            15m Long Rest
          </button>
        </div>

        {/* Top Status Chip */}
        <div
          className={`font-label-mono text-label-mono uppercase tracking-widest px-6 py-2 border-4 border-black-border shadow-[4px_4px_0px_0px_#141414] -skew-x-3 ${
            sessionType === "focus"
              ? "bg-secondary text-on-secondary"
              : "bg-streak text-ink font-bold"
          }`}
        >
          {isActive
            ? sessionType === "focus"
              ? "QUEST IN PROGRESS..."
              : "RESTING AT THE TAVERN..."
            : "READY TO BATTLE"}
        </div>

        {/* Timer Display */}
        <div className="relative group cursor-pointer" onClick={toggleTimer}>
          <h1
            className="font-display-xl text-[100px] md:text-[200px] text-primary -skew-y-2 transform transition-transform duration-300 group-hover:-skew-y-1 group-hover:scale-105 leading-none select-none"
            style={{
              textShadow:
                "6px 6px 0px #141414, -1px -1px 0 #141414, 1px -1px 0 #141414, -1px 1px 0 #141414, 1px 1px 0 #141414",
            }}
          >
            {minutes}
            <span className={isActive ? "animate-pulse text-pow" : ""}>:</span>
            {seconds}
          </h1>
        </div>

        {/* Action Area */}
        <div className="flex gap-4">
          <button
            onClick={toggleTimer}
            className="sticker-hover relative z-10 bg-tertiary-container text-on-tertiary-container border-4 border-black-border px-8 py-4 font-headline-md text-headline-md brutal-shadow -skew-x-2 transition-all duration-150 uppercase"
          >
            {isActive ? "PAUSE QUEST" : "START BATTLE"}
          </button>
          <button
            onClick={() => {
              setIsActive(false);
              setTimeLeft(initialTime);
            }}
            className="font-headline-md uppercase px-6 py-4 border-4 border-black-border bg-surface text-on-surface hover:bg-surface-variant -skew-x-2 brutal-shadow"
          >
            RESET
          </button>
        </div>

        {/* Ambient Mixer */}
        <Panel color="var(--paper)" className="w-full max-w-md mt-4 border-4 border-black-border brutal-shadow">
          <h3 className="font-headline-md text-xl uppercase mb-4 border-b-4 border-black-border pb-2">
            Ambient Sound Mixer
          </h3>
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-4">
              <span className="material-symbols-outlined text-3xl text-pow">headphones</span>
              <div className="flex-1 flex flex-col">
                <div className="flex justify-between items-center mb-1">
                  <label className="font-label-mono text-xs uppercase font-bold">Lo-Fi Beats</label>
                  <span className="font-label-mono text-xs font-bold">{lofiVol}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={lofiVol}
                  onChange={(e) => setLofiVol(Number(e.target.value))}
                  className="w-full accent-pow cursor-pointer"
                />
              </div>
            </div>

            <div className="flex items-center gap-4">
              <span className="material-symbols-outlined text-3xl text-bam">rainy</span>
              <div className="flex-1 flex flex-col">
                <div className="flex justify-between items-center mb-1">
                  <label className="font-label-mono text-xs uppercase font-bold">Rain Storm</label>
                  <span className="font-label-mono text-xs font-bold">{rainVol}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={rainVol}
                  onChange={(e) => setRainVol(Number(e.target.value))}
                  className="w-full accent-bam cursor-pointer"
                />
              </div>
            </div>

            <div className="flex items-center gap-4">
              <span className="material-symbols-outlined text-3xl text-zap">local_cafe</span>
              <div className="flex-1 flex flex-col">
                <div className="flex justify-between items-center mb-1">
                  <label className="font-label-mono text-xs uppercase font-bold">Café Murmur</label>
                  <span className="font-label-mono text-xs font-bold">{cafeVol}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={cafeVol}
                  onChange={(e) => setCafeVol(Number(e.target.value))}
                  className="w-full accent-zap cursor-pointer"
                />
              </div>
            </div>
          </div>
        </Panel>
      </div>

      {/* Custom Exit Modal (ComicToast) */}
      {showExitModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm">
          <div className="bg-[var(--combo)] max-w-md w-full relative z-[100] text-white shadow-[12px_12px_0px_0px_#141414] border-4 border-black-border p-8 mx-4">
            <h2 className="font-display-xl text-4xl mb-4 uppercase -skew-x-2 text-white">
              Retreating?
            </h2>
            <p className="font-body-lg mb-6 font-bold">
              You've left Focus Mode. Take a breath, hero, but don't abandon the quest for too long!
            </p>
            <div className="flex justify-end gap-4">
              <button
                onClick={() => setShowExitModal(false)}
                className="bg-white text-ink px-4 py-2 border-4 border-black-border font-headline-md uppercase -skew-x-2 brutal-shadow sticker-hover hover:bg-pow hover:text-white transition-colors"
              >
                Understood
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
