"use client";

import React, { useState, useRef } from "react";
import { upload } from "@vercel/blob/client";

interface UploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  notebookId: string;
}

export function UploadModal({ isOpen, onClose, notebookId }: UploadModalProps) {
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setUploadStatus(null);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setFile(e.dataTransfer.files[0]);
      setUploadStatus(null);
    }
  };

  const handleUpload = async () => {
    if (!file) return;

    setIsUploading(true);
    setUploadStatus("Uploading your source file...");

    try {
      const blob = await upload(`notebooks/${notebookId}/${file.name}`, file, {
        access: "public",
        handleUploadUrl: "/api/ingest/start",
        clientPayload: JSON.stringify({ notebookId, sizeBytes: file.size }),
        multipart: file.size > 4 * 1024 * 1024,
        onUploadProgress: ({ percentage }) => setUploadStatus(`Uploading... ${Math.round(percentage)}%`),
      });

      setUploadStatus("Registering source file...");
      let sourceFileId: string | null = null;
      for (let attempt = 0; attempt < 15 && !sourceFileId; attempt += 1) {
        await new Promise((resolve) => window.setTimeout(resolve, 1_000));
        const registration = await fetch(`/api/ingest?url=${encodeURIComponent(blob.url)}`);
        if (registration.ok) {
          const data = (await registration.json()) as { sourceFileId: string };
          sourceFileId = data.sourceFileId;
        }
      }
      if (!sourceFileId) throw new Error("Upload completed but Blob registration timed out. Please retry in a moment.");

      setUploadStatus("Extracting and embedding knowledge...");
      const ingestion = await fetch("/api/ingest/continue", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sourceFileId }),
      });
      const result = (await ingestion.json()) as { chunks?: number; error?: string };
      if (!ingestion.ok) {
        throw new Error(result.error ?? "Ingestion failed.");
      }
      setUploadStatus(`POW! Absorbed ${result.chunks ?? 0} chunks of knowledge.`);
      setFile(null);
    } catch (error) {
      console.error(error);
      setUploadStatus(error instanceof Error ? `Error: ${error.message}` : "A mystical error occurred during upload.");
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-surface border-4 border-black-border brutal-shadow p-6 md:p-8 w-full max-w-lg relative -rotate-1">
        {/* Header */}
        <div className="flex justify-between items-center border-b-4 border-black-border pb-4 mb-6">
          <h2 className="font-headline-lg text-headline-lg-mobile text-primary uppercase skew-x-[-2deg]">
            Summon Knowledge
          </h2>
          <button 
            onClick={onClose}
            className="w-10 h-10 border-4 border-black-border bg-background flex items-center justify-center brutal-shadow hover:bg-error hover:text-white transition-colors"
          >
            <span className="material-symbols-outlined font-bold">close</span>
          </button>
        </div>

        {/* Upload Area */}
        <div 
          className="border-4 border-dashed border-black-border bg-surface-container-low p-8 text-center cursor-pointer hover:bg-surface-container transition-colors mb-6"
          onDragOver={handleDragOver}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
        >
          <input 
            type="file" 
            className="hidden" 
            ref={fileInputRef} 
            onChange={handleFileChange}
            accept=".pdf,.docx"
          />
          <span className="material-symbols-outlined text-6xl text-primary mb-4 block" style={{ fontVariationSettings: "'FILL' 1" }}>
            upload_file
          </span>
          <p className="font-body-lg text-body-lg font-bold uppercase mb-2">
            {file ? file.name : "Drop Grimoire Here"}
          </p>
          <p className="font-label-mono text-label-mono text-on-surface-variant">
            or click to browse (PDF or DOCX, up to 20 MB)
          </p>
        </div>

        {/* Status Area */}
        {uploadStatus && (
          <div className="mb-6 bg-secondary-container text-on-secondary-container border-4 border-black-border p-3 font-label-mono text-sm uppercase">
            {uploadStatus}
          </div>
        )}

        {/* Actions */}
        <button 
          onClick={handleUpload}
          disabled={!file || isUploading}
          className="sticker-hover w-full bg-[#39FF14] text-on-background border-4 border-black-border brutal-shadow py-4 flex items-center justify-center gap-2 font-headline-md text-headline-md uppercase transition-all disabled:opacity-50 disabled:cursor-not-allowed -skew-x-2"
        >
          {isUploading ? (
            <span className="animate-pulse">ABSORBING...</span>
          ) : (
            <>
              <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>bolt</span>
              ABSORB MANA
            </>
          )}
        </button>
      </div>
    </div>
  );
}
