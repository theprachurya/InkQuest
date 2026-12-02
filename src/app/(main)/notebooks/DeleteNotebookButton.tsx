"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function DeleteNotebookButton({ notebookId }: { notebookId: string }) {
  const [isDeleting, setIsDeleting] = useState(false);
  const router = useRouter();

  const handleDelete = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!confirm("Delete this study plan along with its flashcards, quiz attempts, and materials?")) return;

    setIsDeleting(true);
    try {
      const res = await fetch(`/api/notebooks/${notebookId}`, {
        method: "DELETE",
      });

      if (res.ok) {
        router.refresh();
      } else {
        alert("Failed to delete study plan.");
      }
    } catch (e) {
      console.error(e);
      alert("Error deleting study plan.");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleDelete}
      disabled={isDeleting}
      className="bg-error text-white font-label-mono text-xs px-3 py-2 border-4 border-black-border hover:brightness-110 transition-colors disabled:opacity-50 flex items-center justify-center"
      title="Delete Study Plan"
      aria-label="Delete Study Plan"
    >
      <span className="material-symbols-outlined text-[18px]">
        {isDeleting ? "hourglass_empty" : "delete"}
      </span>
    </button>
  );
}
