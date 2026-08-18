"use client";

import React, { createContext, useContext, useState, useEffect, useRef } from "react";

type SessionType = "focus" | "break";

interface TimerContextType {
  isActive: boolean;
  timeLeft: number;
  sessionType: SessionType;
  initialTime: number;
  setIsActive: (val: boolean) => void;
  setTimeLeft: (val: number | ((prev: number) => number)) => void;
  setSessionType: (val: SessionType) => void;
  setInitialTime: (val: number) => void;
  switchPreset: (minutes: number, type: SessionType) => void;
  toggleTimer: () => void;
}

const TimerContext = createContext<TimerContextType | undefined>(undefined);

export function TimerProvider({ children }: { children: React.ReactNode }) {
  const [sessionType, setSessionType] = useState<SessionType>("focus");
  const [initialTime, setInitialTime] = useState(25 * 60);
  const [timeLeft, setTimeLeft] = useState(25 * 60);
  const [isActive, setIsActive] = useState(false);
  const lastTick = useRef<number>(Date.now());

  const switchPreset = (minutes: number, type: SessionType) => {
    setIsActive(false);
    setSessionType(type);
    const secs = minutes * 60;
    setInitialTime(secs);
    setTimeLeft(secs);
  };

  const toggleTimer = () => {
    if (!isActive) {
      lastTick.current = Date.now();
    }
    setIsActive(!isActive);
  };

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isActive && timeLeft > 0) {
      interval = setInterval(() => {
        const now = Date.now();
        const delta = Math.floor((now - lastTick.current) / 1000);
        if (delta > 0) {
          setTimeLeft((time) => {
            const next = time - delta;
            return next > 0 ? next : 0;
          });
          lastTick.current = now;
        }
      }, 1000);
    } else if (timeLeft === 0 && isActive) {
      setIsActive(false);

      // Save session to backend
      fetch("/api/pomodoro", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          durationMinutes: initialTime / 60,
          mode: sessionType,
          completed: true,
        }),
      }).catch(console.error);
    }
    return () => clearInterval(interval);
  }, [isActive, timeLeft, initialTime, sessionType]);

  return (
    <TimerContext.Provider
      value={{
        isActive,
        timeLeft,
        sessionType,
        initialTime,
        setIsActive,
        setTimeLeft,
        setSessionType,
        setInitialTime,
        switchPreset,
        toggleTimer,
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
