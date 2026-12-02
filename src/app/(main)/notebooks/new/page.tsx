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
  const [extracting, setExtracting] = useState(false);
  const [extractInfo, setExtractInfo] = useState("");
  const [sourceNotes, setSourceNotes] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [subjects, setSubjects] = useState<SubjectEntry[]>([emptySubject()]);

  const today = toLocalYyyyMmDd(new Date());
  const defaultEnd = (() => {
    const d = new Date();
    d.setDate(d.getDate() + 14);
    return toLocalYyyyMmDd(d);
  })();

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

  async function handleSyllabusUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setExtracting(true);
    setExtractInfo("");
    setErrorMsg("");

    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/materials/extract", { method: "POST", body: fd });
      const data = (await res.json()) as {
        filename?: string;
        text?: string;
        suggestedTopics?: string[];
        charCount?: number;
        error?: string;
      };
      if (!res.ok) {
        setErrorMsg(data.error || "Could not parse syllabus file.");
      } else {
        setSourceNotes((prev) =>
          prev ? `${prev}\n\n[${data.filename}]\n${data.text || ""}` : data.text || "",
        );
        if (data.suggestedTopics && data.suggestedTopics.length > 0 && !subjects[0].topics) {
          updateSubject(0, "topics", data.suggestedTopics.slice(0, 6).join(", "));
        }
        setExtractInfo(
          `Extracted ${data.charCount || 0} chars from ${data.filename}${
            data.suggestedTopics?.length ? ` · Found ${data.suggestedTopics.length} topics` : ""
          }`,
        );
      }
    } catch {
      setErrorMsg("Error extracting syllabus file.");
    } finally {
      setExtracting(false);
    }
  }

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
      sourceNotes,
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
    <div className="max-w-4xl mx-auto py-6 px-4 relative z-10">
      <div className="mb-8">
        <h1 className="font-display-xl text-4xl text-primary -skew-x-4 uppercase tracking-tighter">
          New Study Plan
        </h1>
        <p className="font-body-md text-on-surface-variant text-lg">
          Import a syllabus PDF/DOCX or define subjects, exam dates, and topics directly.
        </p>
      </div>

      <Panel color="var(--paper)" className="border-4 border-black-border brutal-shadow">
        <form onSubmit={onSubmit} className="space-y-8 p-2 md:p-4">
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
            <label className="block text-xl font-black uppercase font-headline-md">
              Subjects, Priority &amp; Exam Dates
            </label>
            <div className="bg-surface-container border-4 border-black-border p-4 space-y-4 shadow-[4px_4px_0px_0px_var(--ink)]">
              {subjects.map((sub, idx) => (
                <div key={idx} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                  <input
                    aria-label={`Subject ${idx + 1}`}
                    placeholder="e.g. Distributed Systems"
                    required
                    value={sub.name}
                    onChange={(e) => updateSubject(idx, "name", e.target.value)}
                    className="md:col-span-4 min-w-0 border-4 border-black-border p-2 text-lg font-bold outline-none focus:border-primary bg-surface"
                  />
                  <select
                    aria-label={`Difficulty for subject ${idx + 1}`}
                    value={sub.difficulty}
                    onChange={(e) => updateSubject(idx, "difficulty", e.target.value as SubjectEntry["difficulty"])}
                    className="md:col-span-2 min-w-0 border-4 border-black-border p-2 text-base font-bold outline-none focus:border-primary uppercase bg-surface"
                  >
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                  <select
                    aria-label={`Priority for subject ${idx + 1}`}
                    value={sub.priority}
                    onChange={(e) => updateSubject(idx, "priority", e.target.value as SubjectEntry["priority"])}
                    className="md:col-span-2 min-w-0 border-4 border-black-border p-2 text-base font-bold outline-none focus:border-primary uppercase bg-surface"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                  <input
                    aria-label={`Exam date for subject ${idx + 1}`}
                    type="date"
                    value={sub.examDate}
                    onChange={(e) => updateSubject(idx, "examDate", e.target.value)}
                    className="md:col-span-3 min-w-0 border-4 border-black-border p-2 font-bold outline-none focus:border-primary bg-surface"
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
                    className="md:col-span-12 min-w-0 border-4 border-black-border p-2 text-sm font-bold outline-none focus:border-primary bg-surface"
                  />
                </div>
              ))}
              <button
                type="button"
                onClick={addSubject}
                className="text-primary font-bold uppercase text-sm flex items-center gap-1 hover:underline"
              >
                <span className="material-symbols-outlined text-sm">add</span> Add Subject
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="block text-xl font-black uppercase font-headline-md">Start Date</label>
              <input
                type="date"
                name="startDate"
                required
                defaultValue={today}
                className="w-full border-4 border-black-border p-3 text-lg font-bold outline-none focus:ring-4 ring-primary bg-surface"
              />
            </div>
            <div className="space-y-2">
              <label className="block text-xl font-black uppercase font-headline-md">End Date</label>
              <input
                type="date"
                name="endDate"
                required
                defaultValue={defaultEnd}
                className="w-full border-4 border-black-border p-3 text-lg font-bold outline-none focus:ring-4 ring-primary bg-surface"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xl font-black uppercase font-headline-md">Hours Per Day</label>
            <input
              type="number"
              step="0.5"
              min="0.5"
              max="8"
              name="hoursPerDay"
              defaultValue="2"
              required
              className="w-full border-4 border-black-border p-3 text-lg font-bold outline-none focus:ring-4 ring-primary bg-surface"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-xl font-black uppercase font-headline-md">Off Days</label>
            <div className="flex flex-wrap gap-4 bg-surface p-4 border-4 border-black-border shadow-[4px_4px_0px_0px_var(--ink)]">
              {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => (
                <label key={day} className="flex items-center space-x-2 font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    name="offDays"
                    value={day}
                    className="w-5 h-5 border-4 border-black-border accent-primary"
                  />
                  <span className="uppercase">{day}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xl font-black uppercase font-headline-md">Learning Goal</label>
            <textarea
              name="learningGoal"
              rows={2}
              placeholder="What do you want to achieve?"
              className="w-full border-4 border-black-border p-3 text-lg font-bold outline-none focus:ring-4 ring-primary bg-surface"
            />
          </div>

          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="block text-xl font-black uppercase font-headline-md">
                Syllabus / Notes Context
              </label>
              <label className="cursor-pointer bg-zap text-[#141414] border-2 border-black-border px-3 py-1 font-label-mono text-xs uppercase font-bold">
                {extracting ? "Parsing File..." : "📄 Import PDF / DOCX / TXT"}
                <input
                  type="file"
                  accept=".pdf,.docx,.txt,.md"
                  onChange={(e) => void handleSyllabusUpload(e)}
                  className="hidden"
                />
              </label>
            </div>
            {extractInfo && (
              <div className="border-2 border-black-border bg-streak/25 p-2 font-label-mono text-xs font-bold">
                {extractInfo}
              </div>
            )}
            <textarea
              name="sourceNotes"
              rows={5}
              value={sourceNotes}
              onChange={(e) => setSourceNotes(e.target.value)}
              placeholder="Paste syllabus topics or Key Term: Definition lines (or import a PDF/DOCX above) to power flashcards, quizzes, and grounded Q&A..."
              className="w-full border-4 border-black-border p-3 text-base font-bold outline-none focus:ring-4 ring-primary bg-surface"
            />
          </div>

          {errorMsg && (
            <div className="border-4 border-black-border bg-pow text-white p-3 font-label-mono text-sm font-bold uppercase">
              {errorMsg}
            </div>
          )}

          <div className="pt-4 flex justify-end">
            <button
              type="submit"
              disabled={loading}
              className="sticker-hover bg-primary text-white font-headline-md text-xl py-4 px-8 border-4 border-black-border brutal-shadow uppercase -skew-x-2 flex items-center gap-2 disabled:opacity-50"
            >
              {loading ? "GENERATING STUDY PLAN..." : "CREATE STUDY PLAN"}
            </button>
          </div>
        </form>
      </Panel>
    </div>
  );
}
