"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Panel } from "@/components/comic/Panel";
import { StickerButton } from "@/components/comic/StickerButton";
import { HalftoneBackground } from "@/components/comic/HalftoneBackground";
import { SpeechBubble } from "@/components/comic/SpeechBubble";

export default function CreateNotebookPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const formData = new FormData(e.currentTarget);
    
    // Parse form data
    const data = {
      title: formData.get("title") as string,
      description: formData.get("description") as string,
      subjects: formData.get("subjects") as string,
      startDate: formData.get("startDate") as string,
      endDate: formData.get("endDate") as string,
      hoursPerDay: parseFloat(formData.get("hoursPerDay") as string),
      offDays: Array.from(formData.getAll("offDays")) as string[],
      learningGoal: formData.get("learningGoal") as string,
    };

    try {
      const res = await fetch("/api/notebooks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (res.ok) {
        const json = await res.json();
        router.push(`/notebooks/${json.notebookId}`);
      } else {
        const err = await res.json();
        alert(err.error || "Failed to create notebook");
      }
    } catch (err) {
      alert("Error creating notebook.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen p-8 relative flex items-center justify-center">
      <HalftoneBackground className="opacity-20" />
      
      <div className="w-full max-w-3xl relative z-10">
        <div className="mb-8">
          <SpeechBubble tailPosition="bottom-left" color="var(--pow)">
            <h1 className="text-4xl font-black uppercase tracking-tight">New Notebook</h1>
          </SpeechBubble>
        </div>

        <Panel color="var(--paper)">
          <form onSubmit={onSubmit} className="space-y-6">
            <div className="space-y-2">
              <label className="block text-xl font-black uppercase">Title</label>
              <input 
                name="title" 
                required 
                placeholder="e.g. Finals Prep 2026"
                className="w-full border-4 border-[var(--ink)] p-3 text-lg font-bold outline-none focus:ring-4 ring-[var(--combo)]" 
              />
            </div>

            <div className="space-y-2">
              <label className="block text-xl font-black uppercase">Description (Optional)</label>
              <textarea 
                name="description" 
                rows={3}
                placeholder="What's this notebook for?"
                className="w-full border-4 border-[var(--ink)] p-3 text-lg font-bold outline-none focus:ring-4 ring-[var(--combo)]" 
              />
            </div>

            <div className="space-y-2">
              <label className="block text-xl font-black uppercase">Subjects (Comma Separated)</label>
              <input 
                name="subjects" 
                required 
                placeholder="Math, Physics, History"
                className="w-full border-4 border-[var(--ink)] p-3 text-lg font-bold outline-none focus:ring-4 ring-[var(--combo)]" 
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="block text-xl font-black uppercase">Start Date</label>
                <input 
                  type="date"
                  name="startDate" 
                  required 
                  className="w-full border-4 border-[var(--ink)] p-3 text-lg font-bold outline-none focus:ring-4 ring-[var(--combo)]" 
                />
              </div>
              <div className="space-y-2">
                <label className="block text-xl font-black uppercase">End Date</label>
                <input 
                  type="date"
                  name="endDate" 
                  required 
                  className="w-full border-4 border-[var(--ink)] p-3 text-lg font-bold outline-none focus:ring-4 ring-[var(--combo)]" 
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-xl font-black uppercase">Hours Per Day</label>
              <input 
                type="number"
                step="0.5"
                min="0.5"
                name="hoursPerDay" 
                defaultValue="2"
                required 
                className="w-full border-4 border-[var(--ink)] p-3 text-lg font-bold outline-none focus:ring-4 ring-[var(--combo)]" 
              />
            </div>

            <div className="space-y-2">
              <label className="block text-xl font-black uppercase">Off Days</label>
              <div className="flex flex-wrap gap-4">
                {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => (
                  <label key={day} className="flex items-center space-x-2 font-bold cursor-pointer">
                    <input type="checkbox" name="offDays" value={day} className="w-5 h-5 border-4 border-[var(--ink)] accent-[var(--combo)]" />
                    <span>{day}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-xl font-black uppercase">Learning Goal</label>
              <textarea 
                name="learningGoal" 
                rows={2}
                placeholder="What do you want to achieve?"
                className="w-full border-4 border-[var(--ink)] p-3 text-lg font-bold outline-none focus:ring-4 ring-[var(--combo)]" 
              />
            </div>

            <div className="pt-4 flex justify-end">
              <StickerButton type="submit" color="var(--bam)" disabled={loading}>
                {loading ? "Generating Plan..." : "BAM! Create Notebook"}
              </StickerButton>
            </div>
          </form>
        </Panel>
      </div>
    </div>
  );
}
