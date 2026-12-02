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
    void fetchEntries();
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
        void fetchEntries();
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
    <div className="max-w-4xl mx-auto p-4 md:p-6 relative z-10 space-y-8">
      <header className="text-center">
        <SpeechBubble tailPosition="bottom-left" color="var(--secondary)">
          <h1 className="text-3xl md:text-4xl font-black uppercase tracking-tight text-white">Study Log</h1>
        </SpeechBubble>
      </header>

      <Panel color="var(--paper)">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-xl font-black uppercase mb-2">How was your study session?</label>
            <div className="flex gap-3">
              {[1, 2, 3, 4, 5].map((rating) => (
                <button
                  key={rating}
                  type="button"
                  onClick={() => setMoodRating(rating)}
                  className={`w-12 h-12 flex items-center justify-center font-black text-2xl border-4 border-black-border transition-transform ${
                    moodRating === rating
                      ? "bg-primary text-white scale-110 shadow-[4px_4px_0px_0px_var(--ink)]"
                      : "bg-surface text-on-surface hover:bg-surface-variant"
                  }`}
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
              rows={4}
              placeholder="What clicked today? What needs another spaced review?"
              className="w-full border-4 border-black-border p-3 text-base font-bold bg-surface outline-none focus:ring-4 ring-primary resize-none"
            />
          </div>

          {errorMsg && (
            <div className="border-4 border-black-border bg-pow text-white p-3 font-label-mono text-xs uppercase font-bold">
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
        <h2 className="text-2xl font-black uppercase inline-block bg-primary text-white px-4 py-2 border-4 border-black-border shadow-[4px_4px_0px_0px_var(--ink)] -rotate-1">
          Past Entries
        </h2>
        {entries.length === 0 ? (
          <Panel color="var(--paper)">No entries yet. Start logging your study reflections!</Panel>
        ) : (
          entries.map((entry) => (
            <Panel key={entry._id} color="var(--paper)" className="relative">
              <div className="absolute -top-4 -right-4 w-11 h-11 bg-secondary border-4 border-black-border rounded-full flex items-center justify-center font-black text-white text-lg shadow-[4px_4px_0px_0px_var(--ink)] transform rotate-12">
                {entry.moodRating}
              </div>
              <div className="font-label-mono text-xs text-on-surface-variant mb-2">
                {new Date(entry.createdAt).toLocaleString()}
              </div>
              <div className="text-base font-bold whitespace-pre-wrap">{entry.content}</div>
            </Panel>
          ))
        )}
      </div>
    </div>
  );
}
