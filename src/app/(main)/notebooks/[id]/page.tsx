"use client";

import { useState, useEffect, useMemo } from "react";
import { useParams } from "next/navigation";
import dynamic from "next/dynamic";
import { Panel } from "@/components/comic/Panel";
import {
  blockCompletionKey,
  computePlanAnalytics,
  type NotebookRecord,
  type ScheduleBlock,
} from "@/lib/planner";
import dayGridPlugin from "@fullcalendar/daygrid";
import timeGridPlugin from "@fullcalendar/timegrid";

const FullCalendar = dynamic(
  () => import("@fullcalendar/react").then((mod) => mod.default),
  { ssr: false, loading: () => <div className="p-8 text-center font-headline-md">Loading Calendar...</div> },
);

interface VideoItem {
  videoId: string;
  title: string;
  channel: string;
  thumbnail: string;
}

export default function PlanPage() {
  const params = useParams();
  const questId = params.id as string;

  const [notebook, setNotebook] = useState<NotebookRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<"list" | "calendar" | "raw">("list");
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [loadingVideos, setLoadingVideos] = useState(false);
  const [activeVideoSubject, setActiveVideoSubject] = useState<string>("");
  const [repairing, setRepairing] = useState(false);
  const [completedBlocks, setCompletedBlocks] = useState<string[]>([]);

  useEffect(() => {
    async function loadNotebook() {
      try {
        const res = await fetch(`/api/notebooks/${questId}`);
        if (res.ok) {
          const data = (await res.json()) as { notebook?: NotebookRecord };
          if (data.notebook) {
            setNotebook(data.notebook);
            setCompletedBlocks(
              Array.isArray(data.notebook.completedBlocks) ? data.notebook.completedBlocks : [],
            );
            if (data.notebook.subjects?.length > 0) {
              setActiveVideoSubject(data.notebook.subjects[0]);
            }
          }
        }
      } catch (err) {
        console.error("Failed to load notebook:", err);
      } finally {
        setLoading(false);
      }
    }
    void loadNotebook();
  }, [questId]);

  async function fetchVideos(topic: string) {
    setLoadingVideos(true);
    try {
      const res = await fetch(`/api/videos?topic=${encodeURIComponent(topic)}`);
      if (res.ok) {
        const data = (await res.json()) as { videos?: VideoItem[] };
        setVideos(data.videos || []);
      }
    } catch (err) {
      console.error("Failed to fetch videos:", err);
    } finally {
      setLoadingVideos(false);
    }
  }

  async function handleRepairPlan() {
    setRepairing(true);
    try {
      const res = await fetch("/api/plan/repair", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notebookId: questId }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          schedule?: NotebookRecord["generatedSchedule"];
          guide?: string;
        };
        setNotebook((prev) =>
          prev
            ? {
                ...prev,
                generatedSchedule: data.schedule ?? prev.generatedSchedule,
                generatedGuide: data.guide || prev.generatedGuide,
              }
            : prev,
        );
      } else {
        alert("Failed to repair schedule");
      }
    } catch (err) {
      console.error(err);
      alert("Error repairing schedule");
    } finally {
      setRepairing(false);
    }
  }

  async function toggleTaskCompleted(key: string) {
    const previous = completedBlocks;
    const exists = previous.includes(key);
    const optimistic = exists ? previous.filter((k) => k !== key) : [...previous, key];
    setCompletedBlocks(optimistic);

    try {
      const res = await fetch(`/api/notebooks/${questId}/toggle-block`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ blockKey: key }),
      });
      if (res.ok) {
        const data = (await res.json()) as { completedBlocks?: string[] };
        if (Array.isArray(data.completedBlocks)) {
          setCompletedBlocks(data.completedBlocks);
        }
      } else {
        setCompletedBlocks(previous);
      }
    } catch {
      setCompletedBlocks(previous);
    }
  }

  const scheduleObj = useMemo(() => {
    if (
      notebook &&
      typeof notebook.generatedSchedule === "object" &&
      notebook.generatedSchedule !== null &&
      !Array.isArray(notebook.generatedSchedule)
    ) {
      return notebook.generatedSchedule;
    }
    return {};
  }, [notebook]);

  const analytics = useMemo(
    () => computePlanAnalytics(scheduleObj, completedBlocks),
    [scheduleObj, completedBlocks],
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Panel color="var(--paper)">
          <h2 className="font-headline-lg text-2xl uppercase animate-pulse">Loading Study Plan...</h2>
        </Panel>
      </div>
    );
  }

  if (!notebook) {
    return (
      <Panel color="var(--paper)" className="text-center py-12">
        <h2 className="font-display-xl text-3xl text-primary -skew-x-2 uppercase mb-4">Plan Not Found</h2>
        <p className="font-body-md">This study plan could not be retrieved from the database.</p>
      </Panel>
    );
  }

  const dates = Object.keys(scheduleObj).sort();

  const calendarEvents = dates.flatMap((dateStr) => {
    const blocks: ScheduleBlock[] = scheduleObj[dateStr] || [];
    return blocks.map((b) => ({
      title: `${b.subject}: ${b.task}`,
      start: `${dateStr}T${b.start_time || "09:00"}:00`,
      end: `${dateStr}T${b.end_time || "10:00"}:00`,
      backgroundColor: "var(--bam)",
      borderColor: "var(--ink)",
      textColor: "#FFFFFF",
    }));
  });

  return (
    <div className="h-full overflow-y-auto flex flex-col gap-8 pb-16">
      {/* Learning Guide Summary */}
      {notebook.generatedGuide && (
        <section>
          <Panel color="var(--paper)" className="border-4 border-black-border brutal-shadow">
            <h2 className="font-headline-md text-2xl uppercase text-primary mb-3 border-b-4 border-black-border pb-1 inline-block -skew-x-2">
              AI Learning Guide
            </h2>
            <p className="font-body-md text-lg leading-relaxed whitespace-pre-wrap font-bold text-on-surface">
              {notebook.generatedGuide}
            </p>
          </Panel>
        </section>
      )}

      {/* Progress & Subject Hours Breakdown (merged from AI-Study-Planner) */}
      <section>
        <Panel color="var(--paper)" className="border-4 border-black-border brutal-shadow p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-headline-md text-xl uppercase text-on-surface">Plan Progress</h2>
              <p className="font-label-mono text-xs text-on-surface-variant">
                {analytics.completedSessions} of {analytics.totalSessions} sessions completed ·{" "}
                {analytics.totalHours}h total across {analytics.activeDays} study days
              </p>
            </div>
            <div className="font-display-xl text-3xl text-primary -skew-x-2">
              {analytics.progressPct}%
            </div>
          </div>

          <div className="h-5 w-full bg-white border-4 border-black-border">
            <div
              className="h-full bg-streak border-r-4 border-black-border transition-all"
              style={{ width: `${analytics.progressPct}%` }}
            />
          </div>

          {analytics.subjectBreakdown.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {analytics.subjectBreakdown.map((item) => (
                <span
                  key={item.subject}
                  className="font-label-mono text-xs uppercase bg-surface border-2 border-black-border px-2.5 py-1 font-bold"
                >
                  {item.subject}: {item.hours}h
                </span>
              ))}
            </div>
          )}
        </Panel>
      </section>

      {/* View Switcher & Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <span className="font-label-mono text-sm uppercase font-bold">View:</span>
          {(["list", "calendar", "raw"] as const).map((mode) => (
            <button
              key={mode}
              onClick={() => setViewMode(mode)}
              className={`px-4 py-2 font-headline-md uppercase border-4 border-black-border -skew-x-2 transition-transform ${
                viewMode === mode
                  ? "bg-zap text-ink brutal-shadow scale-105"
                  : "bg-surface text-on-surface hover:bg-surface-variant"
              }`}
            >
              {mode}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <a
            href={`/api/notebooks/${questId}/export.ics`}
            className="font-label-mono text-xs uppercase px-4 py-2 border-2 border-black-border bg-secondary text-white hover:brightness-110 transition-colors font-bold"
          >
            Export .ICS
          </a>
          <button
            onClick={handleRepairPlan}
            disabled={repairing}
            className="font-label-mono text-xs uppercase px-4 py-2 border-2 border-black-border bg-tertiary-container text-on-tertiary-container hover:bg-tertiary hover:text-white transition-colors"
          >
            {repairing ? "Repairing..." : "Repair / Fix Plan"}
          </button>
        </div>
      </div>

      {/* Schedule Panel based on viewMode */}
      <section>
        <h2 className="font-display-xl text-3xl uppercase text-primary -skew-x-2 mb-4">
          Today&apos;s Study Plan
        </h2>

        {viewMode === "list" && (
          <div className="bg-surface border-4 border-black-border brutal-shadow p-6 flex flex-col gap-6">
            {dates.length === 0 ? (
              <div className="text-center py-8">
                <p className="font-body-md text-lg font-bold mb-4">No scheduled time blocks found.</p>
                <button
                  onClick={handleRepairPlan}
                  className="bg-pow text-white px-6 py-2 border-4 border-black-border brutal-shadow font-headline-md uppercase -skew-x-2"
                >
                  Generate Fallback Schedule
                </button>
              </div>
            ) : (
              dates.map((dateStr) => {
                const blocks: ScheduleBlock[] = scheduleObj[dateStr] || [];
                return (
                  <div key={dateStr} className="space-y-4">
                    <h3 className="font-headline-md text-xl uppercase bg-primary text-on-primary px-3 py-1 border-2 border-black-border inline-block -skew-x-2">
                      {dateStr}
                    </h3>
                    {blocks.length === 0 ? (
                      <p className="font-label-mono text-xs uppercase text-on-surface-variant pl-2">
                        Rest / Off Day
                      </p>
                    ) : (
                      <div className="flex flex-col gap-3 pl-2">
                        {blocks.map((item, idx) => {
                          const itemKey = blockCompletionKey(dateStr, item.start_time, item.subject);
                          const isDone = completedBlocks.includes(itemKey);

                          return (
                            <div
                              key={`${itemKey}-${idx}`}
                              onClick={() => void toggleTaskCompleted(itemKey)}
                              className={`flex items-center gap-4 border-4 border-black-border p-3 transition-colors cursor-pointer ${
                                isDone ? "bg-streak/20 opacity-75" : "bg-white hover:bg-surface-container"
                              }`}
                            >
                              <div
                                className={`w-8 h-8 shrink-0 border-4 border-black-border flex items-center justify-center -skew-x-2 ${
                                  isDone ? "bg-streak" : "bg-background"
                                }`}
                              >
                                {isDone && (
                                  <span className="material-symbols-outlined text-ink font-black text-xl">
                                    check
                                  </span>
                                )}
                              </div>
                              <div className="flex-1">
                                <div
                                  className={`font-headline-md text-lg uppercase ${
                                    isDone ? "line-through opacity-70" : ""
                                  }`}
                                >
                                  {item.task}
                                </div>
                                <div className="font-label-mono text-xs text-on-surface-variant flex gap-2 mt-1">
                                  <span className="bg-tertiary-container text-on-tertiary-container px-1 py-0.5 border border-black-border font-bold">
                                    {item.start_time} - {item.end_time}
                                  </span>
                                  <span className="bg-secondary-container text-on-secondary-container px-1 py-0.5 border border-black-border font-bold">
                                    {item.subject}
                                  </span>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {viewMode === "calendar" && (
          <div className="bg-surface border-4 border-black-border brutal-shadow p-6">
            <FullCalendar
              plugins={[dayGridPlugin, timeGridPlugin]}
              initialView="dayGridMonth"
              headerToolbar={{
                left: "prev,next today",
                center: "title",
                right: "dayGridMonth,timeGridWeek",
              }}
              events={calendarEvents}
              height="auto"
            />
          </div>
        )}

        {viewMode === "raw" && (
          <div className="bg-surface border-4 border-black-border brutal-shadow p-6">
            <pre className="font-label-mono text-sm bg-ink text-streak p-4 overflow-x-auto border-2 border-black-border">
              {JSON.stringify(scheduleObj, null, 2)}
            </pre>
          </div>
        )}
      </section>

      {/* Recommended Videos Panel */}
      <section>
        <div className="flex justify-between items-center mb-4">
          <h2 className="font-display-xl text-3xl uppercase text-primary -skew-x-2">
            Recommended Videos
          </h2>
        </div>

        {notebook.subjects?.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-6 border-b-4 border-black-border pb-4">
            {notebook.subjects.map((sub) => (
              <button
                key={sub}
                onClick={() => {
                  setActiveVideoSubject(sub);
                  setVideos([]);
                }}
                className={`font-label-mono text-sm uppercase px-4 py-2 border-4 border-black-border font-bold transition-transform -skew-x-2 ${
                  activeVideoSubject === sub
                    ? "bg-primary text-white scale-105 brutal-shadow"
                    : "bg-surface text-on-surface hover:bg-surface-variant"
                }`}
              >
                {sub}
              </button>
            ))}
          </div>
        )}

        {loadingVideos ? (
          <div className="p-8 text-center font-headline-md animate-pulse">
            Scanning YouTube for {activeVideoSubject} videos...
          </div>
        ) : videos.length === 0 ? (
          <Panel color="var(--paper)" className="text-center py-12 flex flex-col items-center">
            <p className="font-body-md font-bold mb-4">Ready to learn more about {activeVideoSubject}?</p>
            <button
              onClick={() => fetchVideos(activeVideoSubject)}
              className="bg-zap text-ink font-headline-md text-lg py-3 px-6 border-4 border-black-border brutal-shadow sticker-hover transition-all uppercase -skew-x-2"
            >
              Load Video Recommendations
            </button>
          </Panel>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {videos.map((vid) => (
              <Panel
                key={vid.videoId}
                hover
                className="p-0 flex flex-col bg-surface overflow-hidden border-4 border-black-border brutal-shadow"
              >
                <div
                  className="h-36 bg-cover bg-center border-b-4 border-black-border"
                  style={{ backgroundImage: `url(${vid.thumbnail})` }}
                />
                <div className="p-4 flex flex-col gap-2 flex-1">
                  <h3 className="font-headline-md text-base leading-tight uppercase line-clamp-2">
                    {vid.title}
                  </h3>
                  <div className="font-label-mono text-xs text-on-surface-variant uppercase flex items-center gap-1">
                    <span className="material-symbols-outlined text-xs">smart_display</span>
                    {vid.channel}
                  </div>
                  <a
                    href={`https://www.youtube.com/watch?v=${vid.videoId}`}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-auto block text-center w-full border-4 border-black-border bg-pow text-white font-headline-md py-2 uppercase -skew-x-2 active:translate-y-1 active:translate-x-1 hover:brightness-110"
                  >
                    Watch Video
                  </a>
                </div>
              </Panel>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
