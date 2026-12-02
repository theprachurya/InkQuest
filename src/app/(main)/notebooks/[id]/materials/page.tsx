"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Panel } from "@/components/comic/Panel";
import type { MaterialRecord } from "@/lib/materials";

export default function MaterialsPage() {
  const params = useParams();
  const questId = params.id as string;

  const [materials, setMaterials] = useState<MaterialRecord[]>([]);
  const [sourceNotes, setSourceNotes] = useState("");
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [synthesizing, setSynthesizing] = useState(false);
  const [noteTitle, setNoteTitle] = useState("");
  const [noteText, setNoteText] = useState("");
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const loadMaterials = useCallback(async () => {
    try {
      const res = await fetch(`/api/notebooks/${questId}/materials`);
      if (res.ok) {
        const data = (await res.json()) as {
          materials?: MaterialRecord[];
          sourceNotes?: string;
        };
        setMaterials(data.materials || []);
        setSourceNotes(data.sourceNotes || "");
      }
    } finally {
      setLoading(false);
    }
  }, [questId]);

  useEffect(() => {
    void loadMaterials();
  }, [loadMaterials]);

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setErrorMsg("");
    setStatusMsg("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch(`/api/notebooks/${questId}/materials`, { method: "POST", body: fd });
      const data = (await res.json()) as {
        material?: MaterialRecord;
        extractedTopics?: string[];
        error?: string;
      };
      if (!res.ok) {
        setErrorMsg(data.error || "Failed to upload file.");
      } else {
        setStatusMsg(
          `Ingested ${data.material?.filename} (${data.material?.chunkCount} searchable chunks)!`,
        );
        await loadMaterials();
      }
    } catch {
      setErrorMsg("Network error uploading file.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function handlePasteNotes(e: React.FormEvent) {
    e.preventDefault();
    if (!noteText.trim()) return;
    setUploading(true);
    setErrorMsg("");
    setStatusMsg("");
    try {
      const res = await fetch(`/api/notebooks/${questId}/materials`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: noteTitle.trim() || "Lecture Notes",
          content: noteText,
        }),
      });
      const data = (await res.json()) as { material?: MaterialRecord; error?: string };
      if (!res.ok) {
        setErrorMsg(data.error || "Failed to ingest notes.");
      } else {
        setNoteTitle("");
        setNoteText("");
        setStatusMsg(
          `Saved "${data.material?.filename}" (${data.material?.chunkCount} searchable chunks)!`,
        );
        await loadMaterials();
      }
    } finally {
      setUploading(false);
    }
  }

  async function handleDeleteMaterial(materialId: string) {
    setMaterials((prev) => prev.filter((m) => m.id !== materialId));
    await fetch(
      `/api/notebooks/${questId}/materials?materialId=${encodeURIComponent(materialId)}`,
      { method: "DELETE" },
    );
  }

  async function handleSynthesizeFlashcards() {
    setSynthesizing(true);
    setStatusMsg("");
    try {
      const res = await fetch(`/api/notebooks/${questId}/flashcards`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "synthesize_from_notes" }),
      });
      const data = (await res.json()) as { addedCount?: number };
      if (res.ok) {
        setStatusMsg(
          `Added ${data.addedCount ?? 0} new SM-2 flashcards from your materials & notes!`,
        );
      }
    } finally {
      setSynthesizing(false);
    }
  }

  return (
    <div className="space-y-6 pb-12">
      <Panel color="var(--paper)" className="p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-4 border-black-border pb-3">
          <div>
            <h2 className="font-headline-lg text-2xl uppercase">Course Materials &amp; Syllabus</h2>
            <p className="font-body-md text-sm text-on-surface-variant">
              Upload PDFs, Word `.docx` handouts, or Markdown/text notes. Everything is chunked to ground AI Tutor citations, flashcards, and practice quizzes.
            </p>
          </div>
          <label className="cursor-pointer bg-zap text-[#141414] border-4 border-black-border px-4 py-2 font-headline-md uppercase brutal-shadow">
            {uploading ? "Processing..." : "📄 Upload PDF / DOCX / TXT"}
            <input
              type="file"
              accept=".pdf,.docx,.txt,.md"
              onChange={(e) => void handleFileUpload(e)}
              disabled={uploading}
              className="hidden"
            />
          </label>
        </div>

        <form onSubmit={handlePasteNotes} className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input
              value={noteTitle}
              onChange={(e) => setNoteTitle(e.target.value)}
              placeholder="Note title (e.g. Week 4 Lecture)"
              className="border-4 border-black-border p-2.5 bg-surface font-bold"
            />
            <div className="md:col-span-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => void handleSynthesizeFlashcards()}
                disabled={synthesizing}
                className="bg-secondary text-white font-label-mono text-xs uppercase font-bold px-4 py-2 border-2 border-black-border"
              >
                {synthesizing ? "Synthesizing..." : "⚡ Sync Flashcards from Notes"}
              </button>
              <Link
                href={`/notebooks/${questId}/quiz`}
                className="bg-pow text-white font-label-mono text-xs uppercase font-bold px-4 py-2 border-2 border-black-border flex items-center"
              >
                Take Quiz →
              </Link>
            </div>
          </div>
          <textarea
            rows={4}
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
            placeholder="Paste lecture outlines or Term: Definition study notes..."
            className="w-full border-4 border-black-border p-3 bg-surface font-body-md font-bold"
          />
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={uploading || !noteText.trim()}
              className="bg-primary text-white font-headline-md px-5 py-2 border-4 border-black-border brutal-shadow uppercase disabled:opacity-50"
            >
              Save &amp; Index Notes
            </button>
          </div>
        </form>

        {statusMsg && (
          <div className="border-2 border-black-border bg-streak/25 p-3 font-label-mono text-xs font-bold uppercase">
            {statusMsg}
          </div>
        )}
        {errorMsg && (
          <div className="border-2 border-black-border bg-pow text-white p-3 font-label-mono text-xs font-bold uppercase">
            {errorMsg}
          </div>
        )}
      </Panel>

      {loading ? (
        <Panel color="var(--paper)" className="p-8 text-center">
          <p className="font-headline-md uppercase animate-pulse">Loading Indexed Materials...</p>
        </Panel>
      ) : (
        <div className="space-y-4">
          <h3 className="font-headline-lg text-2xl uppercase">
            Uploaded &amp; Indexed Sources ({materials.length})
          </h3>
          {materials.length === 0 ? (
            <Panel color="var(--paper)" className="p-6">
              <p className="font-body-md text-sm text-on-surface-variant">
                No uploaded files yet. {sourceNotes ? "Your notebook's inline syllabus notes are still active for flashcards, quizzes, and Q&A." : "Upload a PDF/DOCX or paste notes above."}
              </p>
            </Panel>
          ) : (
            materials.map((mat) => (
              <Panel key={mat.id} color="var(--paper)" className="p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-headline-md text-lg uppercase">{mat.filename}</div>
                    <div className="font-label-mono text-xs text-on-surface-variant">
                      {mat.chunkCount} chunks · {mat.charCount} chars
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleDeleteMaterial(mat.id)}
                    className="border-2 border-black-border bg-error text-white px-2.5 py-1 font-label-mono text-xs font-bold"
                  >
                    Remove
                  </button>
                </div>
                {mat.extractedTopics?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {mat.extractedTopics.map((t) => (
                      <span
                        key={t}
                        className="bg-zap text-[#141414] border border-black-border px-2 py-0.5 font-label-mono text-[11px] font-bold"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                )}
                <p className="font-body-md text-xs text-on-surface-variant bg-surface p-2 border-2 border-black-border">
                  {mat.preview}...
                </p>
              </Panel>
            ))
          )}
        </div>
      )}
    </div>
  );
}
