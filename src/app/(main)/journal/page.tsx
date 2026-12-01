"use client";

import { useState, useEffect } from "react";

import { Panel } from "@/components/comic/Panel";
import { SpeechBubble } from "@/components/comic/SpeechBubble";
import { StickerButton } from "@/components/comic/StickerButton";

interface JournalEntryItem {
  _id: string;
  moodRating: number;
  createdAt: string;
  content: string;
}

export default function JournalPage() {
  const [content, setContent] = useState("");
  const [moodRating, setMoodRating] = useState(3);
  const [entries, setEntries] = useState<JournalEntryItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    fetchEntries();
  }, []);

  async function fetchEntries() {
    try {
      const res = await fetch("/api/journal");
      if (res.ok) {
        const json = await res.json();
        setEntries(json.entries || []);
      }
    } catch (e) {
      console.error(e);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!content.trim()) return;
    setLoading(true);
    setErrorMsg("");

    try {
      const res = await fetch("/api/journal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content, moodRating }),
      });
      if (res.ok) {
        setContent("");
        setMoodRating(3);
        fetchEntries();
      } else {
        setErrorMsg("Failed to save journal entry. Please sign in and retry.");
      }
    } catch {
      setErrorMsg("Network error saving journal entry.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen p-8 relative">

      
      <div className="max-w-4xl mx-auto relative z-10">
        <header className="mb-12 text-center">
          <SpeechBubble tailPosition="bottom-left" color="var(--secondary)">
            <h1 className="text-4xl font-black uppercase tracking-tight">Study Log</h1>
          </SpeechBubble>
        </header>

        <Panel color="var(--paper)" className="mb-12">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-xl font-black uppercase mb-2">How are you feeling?</label>
              <div className="flex gap-4">
                {[1, 2, 3, 4, 5].map((rating) => (
                  <button
                    key={rating}
                    type="button"
                    onClick={() => setMoodRating(rating)}
                    className={`w-12 h-12 flex items-center justify-center font-black text-2xl border-4 border-[var(--ink)] transition-transform ${moodRating === rating ? 'bg-primary text-white scale-110 shadow-[4px_4px_0px_0px_var(--ink)]' : 'bg-surface hover:bg-surface-variant'}`}
                  >
                    {rating}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xl font-black uppercase mb-2">Log Entry</label>
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                required
                rows={5}
                placeholder="What did you learn today? What was difficult?"
                className="w-full border-4 border-[var(--ink)] p-3 text-lg font-bold outline-none focus:ring-4 ring-[var(--combo)] resize-none"
              />
            </div>

            {errorMsg && (
              <div className="border-4 border-[var(--ink)] bg-pow text-white p-3 font-label-mono text-xs uppercase font-bold">
                {errorMsg}
              </div>
            )}

            <div className="flex justify-end">
              <StickerButton type="submit" color="var(--primary)" disabled={loading}>
                <span className="text-white">{loading ? "Saving..." : "Save Entry"}</span>
              </StickerButton>
            </div>
          </form>
        </Panel>

        <div className="space-y-6">
          <h2 className="text-3xl font-black uppercase inline-block bg-primary text-white px-4 py-2 border-4 border-[var(--ink)] shadow-[4px_4px_0px_0px_var(--ink)] mb-4 -rotate-2">
            Past Entries
          </h2>
          {entries.length === 0 ? (
            <Panel color="white">No entries yet. Start writing!</Panel>
          ) : (
            entries.map((entry) => (
              <Panel key={entry._id} color="white" className="relative">
                <div className="absolute -top-4 -right-4 w-12 h-12 bg-secondary border-4 border-[var(--ink)] rounded-full flex items-center justify-center font-black text-white text-xl shadow-[4px_4px_0px_0px_var(--ink)] transform rotate-12">
                  {entry.moodRating}
                </div>
                <div className="font-bold text-on-surface-variant mb-2">
                  {new Date(entry.createdAt).toLocaleString()}
                </div>
                <div className="text-lg font-bold whitespace-pre-wrap">{entry.content}</div>
              </Panel>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
