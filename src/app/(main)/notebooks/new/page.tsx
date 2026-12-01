"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Panel } from "@/components/comic/Panel";
import { toLocalYyyyMmDd } from "@/lib/dates";

interface SubjectEntry {
  name: string;
  difficulty: "easy" | "medium" | "hard";
  priority: "low" | "medium" | "high";
  examDate: string;
  topics: string;
}

const emptySubject = (): SubjectEntry => ({
  name: "",
  difficulty: "medium",
  priority: "medium",
  examDate: "",
  topics: "",
});

export default function CreateNotebookPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [subjects, setSubjects] = useState<SubjectEntry[]>([emptySubject()]);

  const addSubject = () => setSubjects([...subjects, emptySubject()]);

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
    setErrorMsg("");

    const validSubjects = subjects.filter((s) => s.name.trim() !== "");
    if (validSubjects.length === 0) {
      setErrorMsg("Please add at least one subject before creating your plan.");
      setLoading(false);
      return;
    }

    const formData = new FormData(e.currentTarget);

    const subjectDifficulties = validSubjects.reduce((acc, curr) => {
      acc[curr.name] = curr.difficulty;
      return acc;
    }, {} as Record<string, string>);

    const subjectPriorities = validSubjects.reduce((acc, curr) => {
      acc[curr.name] = curr.priority;
      return acc;
    }, {} as Record<string, "low" | "medium" | "high">);

    const subjectExamDates = validSubjects.reduce((acc, curr) => {
      if (curr.examDate) acc[curr.name] = curr.examDate;
      return acc;
    }, {} as Record<string, string>);

    const topicsBySubject = validSubjects.reduce((acc, curr) => {
      const topics = curr.topics
        .split(/[\n,]/)
        .map((topic) => topic.trim())
        .filter(Boolean);
      if (topics.length > 0) acc[curr.name] = topics;
      return acc;
    }, {} as Record<string, string[]>);

    const data = {
      title: (formData.get("title") as string) || "",
      description: (formData.get("description") as string) || "",
      subjects: validSubjects.map((s) => s.name).join(", "),
      subjectDifficulties,
      subjectPriorities,
      subjectExamDates,
      topicsBySubject,
      startDate: (formData.get("startDate") as string) || "",
      endDate: (formData.get("endDate") as string) || "",
      hoursPerDay: parseFloat((formData.get("hoursPerDay") as string) || "2"),
      offDays: Array.from(formData.getAll("offDays")) as string[],
      learningGoal: (formData.get("learningGoal") as string) || "",
      sourceNotes: (formData.get("sourceNotes") as string) || "",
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
        setErrorMsg(err.error || "Failed to create notebook.");
      }
    } catch {
      setErrorMsg("Network error creating study plan. Please try again.");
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
                <div key={idx} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                  <input
                    aria-label={`Subject ${idx + 1}`}
                    placeholder="e.g. Mathematics"
                    required
                    value={sub.name}
                    onChange={(e) => updateSubject(idx, "name", e.target.value)}
                    className="md:col-span-4 min-w-0 border-4 border-black-border p-2 text-lg font-bold outline-none focus:border-primary"
                  />
                  <select
                    aria-label={`Difficulty for subject ${idx + 1}`}
                    value={sub.difficulty}
                    onChange={(e) => updateSubject(idx, "difficulty", e.target.value as SubjectEntry["difficulty"])}
                    className="md:col-span-2 min-w-0 border-4 border-black-border p-2 text-lg font-bold outline-none focus:border-primary uppercase"
                  >
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                  <select
                    aria-label={`Priority for subject ${idx + 1}`}
                    value={sub.priority}
                    onChange={(e) => updateSubject(idx, "priority", e.target.value as SubjectEntry["priority"])}
                    className="md:col-span-2 min-w-0 border-4 border-black-border p-2 text-lg font-bold outline-none focus:border-primary uppercase"
                  >
                    <option value="low">Low priority</option>
                    <option value="medium">Medium</option>
                    <option value="high">High priority</option>
                  </select>
                  <input
                    aria-label={`Exam date for subject ${idx + 1}`}
                    type="date"
                    value={sub.examDate}
                    onChange={(e) => updateSubject(idx, "examDate", e.target.value)}
                    className="md:col-span-3 min-w-0 border-4 border-black-border p-2 font-bold outline-none focus:border-primary"
                  />
                  <button
                    type="button"
                    aria-label={`Remove subject ${idx + 1}`}
                    onClick={() => removeSubject(idx)}
                    className="md:col-span-1 text-error font-bold material-symbols-outlined hover:scale-110"
                  >
                    delete
                  </button>
                  <input
                    aria-label={`Topics or chapters for subject ${idx + 1}`}
                    placeholder="Topics or chapters (comma separated, optional)"
                    value={sub.topics}
                    onChange={(e) => updateSubject(idx, "topics", e.target.value)}
                    className="md:col-span-12 min-w-0 border-4 border-black-border p-2 text-sm font-bold outline-none focus:border-primary"
                  />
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
              <input type="date" name="startDate" required min={toLocalYyyyMmDd(new Date())} className="w-full border-4 border-black-border p-3 text-lg font-bold outline-none focus:ring-4 ring-primary" />
            </div>
            <div className="space-y-2">
              <label className="block text-xl font-black uppercase font-headline-md">End Date</label>
              <input type="date" name="endDate" required className="w-full border-4 border-black-border p-3 text-lg font-bold outline-none focus:ring-4 ring-primary" />
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xl font-black uppercase font-headline-md">Hours Per Day</label>
            <input type="number" step="0.5" min="0.5" max="8" name="hoursPerDay" defaultValue="2" required className="w-full border-4 border-black-border p-3 text-lg font-bold outline-none focus:ring-4 ring-primary" />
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

          <div className="space-y-2">
            <label className="block text-xl font-black uppercase font-headline-md">
              Syllabus / Study Notes Context <span className="text-sm font-label-mono text-on-surface-variant">(Optional — feeds AI Tutor &amp; Flashcards)</span>
            </label>
            <textarea
              name="sourceNotes"
              rows={4}
              placeholder="Paste key syllabus bullets or Key Term: Definition lines to generate grounded flashcards and mentor answers..."
              className="w-full border-4 border-black-border p-3 text-base font-bold outline-none focus:ring-4 ring-primary"
            />
          </div>

          {errorMsg && (
            <div className="border-4 border-black-border bg-pow text-white p-3 font-label-mono text-sm font-bold uppercase">
              {errorMsg}
            </div>
          )}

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
