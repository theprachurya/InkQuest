"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import {
  AMBIENT_TRACKS,
  playCompletionAlert,
  startProceduralNoise,
  type AmbientTrackId,
} from "@/lib/ambient";

type SessionType = "focus" | "break";

interface TimerContextType {
  isActive: boolean;
  timeLeft: number;
  sessionType: SessionType;
  initialTime: number;
  ambientTrack: AmbientTrackId;
  ambientVolume: number;
  isMuted: boolean;
  spokenAlert: boolean;
  setIsActive: (val: boolean) => void;
  setTimeLeft: (val: number | ((prev: number) => number)) => void;
  setSessionType: (val: SessionType) => void;
  setInitialTime: (val: number) => void;
  switchPreset: (minutes: number, type: SessionType) => void;
  toggleTimer: () => void;
  selectAmbientTrack: (track: AmbientTrackId) => void;
  setAmbientVolume: (vol: number) => void;
  toggleMuted: () => void;
  setSpokenAlert: (enabled: boolean) => void;
}

const TimerContext = createContext<TimerContextType | undefined>(undefined);

export function TimerProvider({ children }: { children: React.ReactNode }) {
  const [sessionType, setSessionType] = useState<SessionType>("focus");
  const [initialTime, setInitialTime] = useState(25 * 60);
  const [timeLeft, setTimeLeft] = useState(25 * 60);
  const [isActive, setIsActive] = useState(false);

  const [ambientTrack, setAmbientTrack] = useState<AmbientTrackId>("off");
  const [ambientVolume, setAmbientVolumeState] = useState(0.5);
  const [isMuted, setIsMuted] = useState(false);
  const [spokenAlert, setSpokenAlert] = useState(true);

  const lastTickRef = useRef<number>(0);
  const completedFiredRef = useRef<boolean>(false);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const synthRef = useRef<{ setVolume: (v: number) => void; stop: () => void } | null>(null);

  const stopAllAudio = useCallback(() => {
    if (audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current.src = "";
      audioElRef.current = null;
    }
    if (synthRef.current) {
      synthRef.current.stop();
      synthRef.current = null;
    }
  }, []);

  const switchPreset = useCallback((minutes: number, type: SessionType) => {
    completedFiredRef.current = false;
    setIsActive(false);
    setSessionType(type);
    const secs = minutes * 60;
    setInitialTime(secs);
    setTimeLeft(secs);
  }, []);

  const toggleTimer = useCallback(() => {
    setIsActive((prev) => {
      if (!prev) {
        completedFiredRef.current = false;
        lastTickRef.current = Date.now();
      }
      return !prev;
    });
  }, []);

  const selectAmbientTrack = useCallback(
    (track: AmbientTrackId) => {
      setAmbientTrack((prev) => (prev === track ? "off" : track));
    },
    [],
  );

  const setAmbientVolume = useCallback((vol: number) => {
    const clamped = Math.max(0, Math.min(1, vol));
    setAmbientVolumeState(clamped);
  }, []);

  const toggleMuted = useCallback(() => {
    setIsMuted((prev) => !prev);
  }, []);

  // Manage ambient audio playback cleanly across route changes
  useEffect(() => {
    stopAllAudio();
    if (ambientTrack === "off") return;

    const effectiveVolume = isMuted ? 0 : ambientVolume;

    if (ambientTrack === "pinknoise" || ambientTrack === "brownnoise") {
      synthRef.current = startProceduralNoise(ambientTrack, effectiveVolume);
    } else {
      const meta = AMBIENT_TRACKS.find((t) => t.id === ambientTrack);
      if (meta?.src) {
        const audio = new Audio(meta.src);
        audio.loop = true;
        audio.volume = effectiveVolume;
        audioElRef.current = audio;
        void audio.play().catch((err) => {
          console.error("Ambient playback failed:", err);
        });
      }
    }

    return () => {
      stopAllAudio();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ambientTrack, stopAllAudio]);

  // Apply volume/mute updates without restarting playback
  useEffect(() => {
    const effectiveVolume = isMuted ? 0 : ambientVolume;
    if (audioElRef.current) {
      audioElRef.current.volume = effectiveVolume;
    }
    if (synthRef.current) {
      synthRef.current.setVolume(effectiveVolume);
    }
  }, [ambientVolume, isMuted]);

  // Global event bridge so Spacebar shortcut toggles timer cleanly
  useEffect(() => {
    const onToggleEvent = () => toggleTimer();
    window.addEventListener("inkquest:toggle-timer", onToggleEvent);
    return () => window.removeEventListener("inkquest:toggle-timer", onToggleEvent);
  }, [toggleTimer]);

  // Drift-free pure countdown tick (never performs side effects inside setState updater)
  useEffect(() => {
    if (!isActive) return;

    lastTickRef.current = Date.now();
    const interval = window.setInterval(() => {
      const now = Date.now();
      const delta = Math.floor((now - lastTickRef.current) / 1000);
      if (delta <= 0) return;

      lastTickRef.current += delta * 1000;
      setTimeLeft((prev) => Math.max(0, prev - delta));
    }, 250);

    return () => {
      window.clearInterval(interval);
    };
  }, [isActive]);

  // Guarded completion effect outside updater so React StrictMode double-invocations never double-log sessions
  useEffect(() => {
    if (!isActive || timeLeft > 0 || completedFiredRef.current) return;
    completedFiredRef.current = true;
    const raf = window.requestAnimationFrame(() => setIsActive(false));
    if (!isMuted) {
      playCompletionAlert(sessionType, spokenAlert);
    }
    void fetch("/api/pomodoro", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        durationMinutes: Math.round(initialTime / 60),
        mode: sessionType,
        completed: true,
      }),
    }).catch(console.error);
    return () => window.cancelAnimationFrame(raf);
  }, [isActive, timeLeft, initialTime, sessionType, isMuted, spokenAlert]);

  return (
    <TimerContext.Provider
      value={{
        isActive,
        timeLeft,
        sessionType,
        initialTime,
        ambientTrack,
        ambientVolume,
        isMuted,
        spokenAlert,
        setIsActive,
        setTimeLeft,
        setSessionType,
        setInitialTime,
        switchPreset,
        toggleTimer,
        selectAmbientTrack,
        setAmbientVolume,
        toggleMuted,
        setSpokenAlert,
      }}
    >
      {children}
    </TimerContext.Provider>
  );
}

export function useTimer() {
  const context = useContext(TimerContext);
  if (context === undefined) {
    throw new Error("useTimer must be used within a TimerProvider");
  }
  return context;
}
