"use client";

import { useState } from "react";
import { Panel } from "@/components/comic/Panel";
import { StickerButton } from "@/components/comic/StickerButton";
import type { NotebookRecord, ScheduleBlock, ScheduleMap } from "@/lib/planner";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import timeGridPlugin from "@fullcalendar/timegrid";

export default function NotebookTabs({ notebook }: { notebook: NotebookRecord }) {
  const [activeTab, setActiveTab] = useState<"list" | "calendar" | "raw">("list");
  const [repairing, setRepairing] = useState(false);
  const initialSchedule: ScheduleMap =
    typeof notebook.generatedSchedule === "object" && notebook.generatedSchedule !== null
      ? notebook.generatedSchedule
      : {};
  const [schedule, setSchedule] = useState<ScheduleMap>(initialSchedule);

  async function handleRepair() {
    setRepairing(true);
    try {
      const res = await fetch("/api/plan/repair", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notebookId: notebook._id }),
      });
      if (res.ok) {
        const json = (await res.json()) as { schedule: ScheduleMap };
        setSchedule(json.schedule);
        alert("Schedule repaired successfully!");
      } else {
        alert("Failed to repair schedule.");
      }
    } catch {
      alert("Error repairing schedule.");
    } finally {
      setRepairing(false);
    }
  }

  // Transform schedule map into array for list view and FullCalendar events
  const dates = Object.keys(schedule).sort();
  const calendarEvents = [];
  for (const date of dates) {
    const blocks = schedule[date] || [];
    for (const b of blocks) {
      calendarEvents.push({
        title: `${b.subject}: ${b.task}`,
        start: `${date}T${b.start_time}`,
        end: `${date}T${b.end_time}`,
        backgroundColor: "var(--combo)",
        borderColor: "var(--ink)",
        textColor: "white",
      });
    }
  }

  return (
    <div>
      <div className="flex gap-4 mb-8">
        <button 
          onClick={() => setActiveTab("list")}
          className={`px-6 py-2 font-black uppercase border-4 border-[var(--ink)] ${activeTab === 'list' ? 'bg-[var(--combo)] text-white translate-y-1' : 'bg-white hover:bg-gray-100'}`}
        >
          List View
        </button>
        <button 
          onClick={() => setActiveTab("calendar")}
          className={`px-6 py-2 font-black uppercase border-4 border-[var(--ink)] ${activeTab === 'calendar' ? 'bg-[var(--bam)] text-white translate-y-1' : 'bg-white hover:bg-gray-100'}`}
        >
          Calendar
        </button>
        <button 
          onClick={() => setActiveTab("raw")}
          className={`px-6 py-2 font-black uppercase border-4 border-[var(--ink)] ${activeTab === 'raw' ? 'bg-[var(--pow)] text-white translate-y-1' : 'bg-white hover:bg-gray-100'}`}
        >
          Raw JSON
        </button>
      </div>

      {activeTab === "list" && (
        <div className="space-y-6">
          {dates.length === 0 ? (
            <Panel color="white">No schedule items found.</Panel>
          ) : (
            dates.map((date) => (
              <Panel key={date} color="white">
                <h3 className="text-2xl font-black mb-4 border-b-4 border-[var(--ink)] pb-2">{date}</h3>
                {(schedule[date] || []).length === 0 ? (
                  <p className="font-bold italic text-gray-500">Off day</p>
                ) : (
                  <div className="space-y-4">
                    {schedule[date].map((b: ScheduleBlock, idx: number) => (
                      <div key={idx} className="flex gap-4 p-4 border-2 border-[var(--ink)] bg-[var(--paper)]">
                        <div className="font-black shrink-0 w-24">
                          {b.start_time} - {b.end_time}
                        </div>
                        <div>
                          <div className="font-black text-lg text-[var(--bam)]">{b.subject}</div>
                          <div className="font-bold">{b.task}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Panel>
            ))
          )}
        </div>
      )}

      {activeTab === "calendar" && (
        <Panel color="white" className="p-4 overflow-hidden">
          <style dangerouslySetInnerHTML={{__html: `
            .fc { font-family: inherit; font-weight: bold; }
            .fc-event { border-width: 2px; }
            .fc-toolbar-title { font-weight: 900; text-transform: uppercase; }
            .fc-button { background-color: var(--ink) !important; border-color: var(--ink) !important; text-transform: uppercase; font-weight: 900; }
          `}} />
          <FullCalendar
            plugins={[dayGridPlugin, timeGridPlugin]}
            initialView="dayGridMonth"
            headerToolbar={{
              left: 'prev,next today',
              center: 'title',
              right: 'dayGridMonth,timeGridWeek,timeGridDay'
            }}
            events={calendarEvents}
            height="auto"
          />
        </Panel>
      )}

      {activeTab === "raw" && (
        <Panel color="var(--ink)" className="text-[var(--streak)] font-mono text-sm overflow-x-auto relative group">
          <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
            <StickerButton color="var(--zap)" onClick={handleRepair} disabled={repairing}>
              {repairing ? "Fixing..." : "Repair JSON"}
            </StickerButton>
          </div>
          <pre>{JSON.stringify(schedule, null, 2)}</pre>
        </Panel>
      )}
    </div>
  );
}
