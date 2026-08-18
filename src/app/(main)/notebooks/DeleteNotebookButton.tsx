"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function DeleteNotebookButton({ notebookId }: { notebookId: string }) {
  const [isDeleting, setIsDeleting] = useState(false);
  const router = useRouter();

  const handleDelete = async (e: React.MouseEvent) => {
    e.preventDefault(); // Prevent navigating if this is inside a link, though we'll position it carefully
    if (!confirm("Are you sure you want to delete this study plan? This action cannot be undone.")) return;

    setIsDeleting(true);
    try {
      const res = await fetch(`/api/notebooks/${notebookId}`, {
        method: "DELETE",
      });

      if (res.ok) {
        router.refresh();
      } else {
        alert("Failed to delete notebook.");
      }
    } catch (e) {
      console.error(e);
      alert("Error deleting notebook.");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <button
      onClick={handleDelete}
      disabled={isDeleting}
      className="absolute top-2 right-16 md:right-20 bg-error text-white font-label-mono text-label-mono px-2 py-1 border-2 border-black-border hover:bg-error-container hover:text-on-error-container transition-colors disabled:opacity-50 flex items-center justify-center z-10"
      title="Delete Notebook"
    >
      <span className="material-symbols-outlined text-[16px]">
        {isDeleting ? "hourglass_empty" : "delete"}
      </span>
    </button>
  );
}
