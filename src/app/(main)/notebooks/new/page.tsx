"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Panel } from "@/components/comic/Panel";

interface SubjectEntry {
  name: string;
  difficulty: "easy" | "medium" | "hard";
}

export default function CreateNotebookPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [subjects, setSubjects] = useState<SubjectEntry[]>([{ name: "", difficulty: "medium" }]);

  const addSubject = () => setSubjects([...subjects, { name: "", difficulty: "medium" }]);

  const updateSubject = (index: number, key: keyof SubjectEntry, value: string) => {
    const newSubs = [...subjects];
    newSubs[index] = { ...newSubs[index], [key]: value };
    setSubjects(newSubs);
  };

  const removeSubject = (index: number) => {
    if (subjects.length === 1) return;
    setSubjects(subjects.filter((_, i) => i !== index));
  };

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);

    const validSubjects = subjects.filter((s) => s.name.trim() !== "");
    if (validSubjects.length === 0) {
      alert("Please add at least one subject.");
      setLoading(false);
      return;
    }

    const formData = new FormData(e.currentTarget);

    const subjectDifficulties = validSubjects.reduce((acc, curr) => {
      acc[curr.name] = curr.difficulty;
      return acc;
    }, {} as Record<string, string>);

    const data = {
      title: (formData.get("title") as string) || "",
      description: (formData.get("description") as string) || "",
      subjects: validSubjects.map((s) => s.name).join(", "),
      subjectDifficulties,
      startDate: (formData.get("startDate") as string) || "",
      endDate: (formData.get("endDate") as string) || "",
      hoursPerDay: parseFloat((formData.get("hoursPerDay") as string) || "2"),
      offDays: Array.from(formData.getAll("offDays")) as string[],
      learningGoal: (formData.get("learningGoal") as string) || "",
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
    <div className="max-w-4xl mx-auto py-8 px-4 relative z-10">
      <div className="mb-8">
        <h1 className="font-display-xl text-4xl text-primary -skew-x-4 uppercase tracking-tighter">New Study Plan</h1>
        <p className="font-body-md text-on-surface-variant text-lg">Define your goals, subjects, and study schedule.</p>
      </div>

      <Panel color="var(--paper)" className="border-4 border-black-border brutal-shadow">
        <form onSubmit={onSubmit} className="space-y-8 p-4">
          <div className="space-y-2">
            <label className="block text-xl font-black uppercase font-headline-md">Title</label>
            <input 
              name="title" 
              required 
              placeholder="e.g. Finals Prep 2026"
              className="w-full border-4 border-black-border p-3 text-lg font-bold outline-none focus:ring-4 ring-primary bg-surface transition-shadow" 
            />
          </div>

          <div className="space-y-4">
            <label className="block text-xl font-black uppercase font-headline-md">Subjects & Difficulty</label>
            <div className="bg-surface-container border-4 border-black-border p-4 space-y-4 shadow-[4px_4px_0px_0px_rgba(28,27,27,1)]">
              {subjects.map((sub, idx) => (
                <div key={idx} className="flex flex-col md:flex-row gap-4 items-center">
                  <input 
                    placeholder="e.g. Machine Learning"
                    required
                    value={sub.name}
                    onChange={(e) => updateSubject(idx, "name", e.target.value)}
                    className="flex-1 border-4 border-black-border p-2 text-lg font-bold outline-none focus:border-primary"
                  />
                  <select 
                    value={sub.difficulty}
                    onChange={(e) => updateSubject(idx, "difficulty", e.target.value as any)}
                    className="border-4 border-black-border p-2 text-lg font-bold outline-none focus:border-primary uppercase w-full md:w-auto"
                  >
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                  <button type="button" onClick={() => removeSubject(idx)} className="text-error font-bold material-symbols-outlined hover:scale-110">
                    delete
                  </button>
                </div>
              ))}
              <button type="button" onClick={addSubject} className="text-primary font-bold uppercase text-sm flex items-center gap-1 hover:underline">
                <span className="material-symbols-outlined text-sm">add</span> Add Subject
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="block text-xl font-black uppercase font-headline-md">Start Date</label>
              <input type="date" name="startDate" required min={new Date().toISOString().split('T')[0]} className="w-full border-4 border-black-border p-3 text-lg font-bold outline-none focus:ring-4 ring-primary" />
            </div>
            <div className="space-y-2">
              <label className="block text-xl font-black uppercase font-headline-md">End Date</label>
              <input type="date" name="endDate" required className="w-full border-4 border-black-border p-3 text-lg font-bold outline-none focus:ring-4 ring-primary" />
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xl font-black uppercase font-headline-md">Hours Per Day</label>
            <input type="number" step="0.5" min="0.5" name="hoursPerDay" defaultValue="2" required className="w-full border-4 border-black-border p-3 text-lg font-bold outline-none focus:ring-4 ring-primary" />
          </div>

          <div className="space-y-2">
            <label className="block text-xl font-black uppercase font-headline-md">Off Days</label>
            <div className="flex flex-wrap gap-4 bg-surface p-4 border-4 border-black-border shadow-[4px_4px_0px_0px_rgba(28,27,27,1)]">
              {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => (
                <label key={day} className="flex items-center space-x-2 font-bold cursor-pointer">
                  <input type="checkbox" name="offDays" value={day} className="w-5 h-5 border-4 border-black-border accent-primary" />
                  <span className="uppercase">{day}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xl font-black uppercase font-headline-md">Learning Goal</label>
            <textarea name="learningGoal" rows={2} placeholder="What do you want to achieve?" className="w-full border-4 border-black-border p-3 text-lg font-bold outline-none focus:ring-4 ring-primary" />
          </div>

          <div className="pt-4 flex justify-end">
            <button type="submit" disabled={loading} className="sticker-hover bg-primary text-white font-headline-md text-xl py-4 px-8 border-4 border-black-border brutal-shadow uppercase -skew-x-2 flex items-center gap-2 disabled:opacity-50">
              {loading ? "GENERATING STUDY PLAN..." : "CREATE STUDY PLAN"}
            </button>
          </div>
        </form>
      </Panel>
    </div>
  );
}
