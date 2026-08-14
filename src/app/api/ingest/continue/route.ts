import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import mammoth from "mammoth";
import { ObjectId } from "mongodb";
import { PDFParse } from "pdf-parse";

import { authOptions } from "@/lib/auth";
import clientPromise from "@/lib/db";
import { generateEmbeddings } from "@/lib/gemini";

const EMBEDDING_BATCH_SIZE = 20;

type ExtractedSection = { text: string; locationLabel: string };

function chunkText(text: string, chunkSize = 3_200, overlap = 400) {
  const chunks: string[] = [];
  for (let index = 0; index < text.length; index += chunkSize - overlap) {
    const chunk = text.slice(index, index + chunkSize).trim();
    if (chunk) chunks.push(chunk);
  }
  return chunks;
}

async function extractSections(buffer: Buffer, fileType: string): Promise<ExtractedSection[]> {
  if (fileType === "application/pdf") {
    if (!buffer.subarray(0, 5).equals(Buffer.from("%PDF-"))) {
      throw new Error("The uploaded file is not a valid PDF.");
    }
    const parser = new PDFParse({ data: new Uint8Array(buffer) });
    try {
      const result = await parser.getText();
      return result.pages.map((page) => ({ text: page.text.trim(), locationLabel: `p. ${page.num}` })).filter((page) => page.text);
    } finally {
      await parser.destroy();
    }
  }

  if (fileType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
    if (buffer.subarray(0, 2).toString() !== "PK") {
      throw new Error("The uploaded file is not a valid DOCX document.");
    }
    const result = await mammoth.extractRawText({ buffer });
    return result.value
      .split(/\n{2,}/)
      .map((text, index) => ({ text: text.trim(), locationLabel: `paragraph ${index + 1}` }))
      .filter((section) => section.text);
  }

  throw new Error("Only PDF and DOCX source files are supported right now.");
}

export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let sourceFileId = "";
  try {
    const body = (await request.json()) as { sourceFileId?: string };
    sourceFileId = body.sourceFileId ?? "";
    if (!sourceFileId || !ObjectId.isValid(sourceFileId)) {
      return NextResponse.json({ error: "A valid sourceFileId is required" }, { status: 400 });
    }

    const client = await clientPromise;
    const db = client.db();
    const sourceFiles = db.collection("sourceFiles");
    const sourceFile = await sourceFiles.findOne({ _id: new ObjectId(sourceFileId), userId: session.user.id });
    if (!sourceFile) return NextResponse.json({ error: "File not found" }, { status: 404 });
    if (sourceFile.extractionStatus === "done") return NextResponse.json({ status: "done" });

    await sourceFiles.updateOne(
      { _id: sourceFile._id },
      { $set: { extractionStatus: "processing", progress: { stage: "extracting" }, extractionError: null } },
    );

    const response = await fetch(sourceFile.blobUrl);
    if (!response.ok) throw new Error("The uploaded source file could not be fetched from Blob storage.");
    const buffer = Buffer.from(await response.arrayBuffer());
    const sections = await extractSections(buffer, sourceFile.fileType);
    const chunks = sections.flatMap((section) =>
      chunkText(section.text).map((text) => ({ text, locationLabel: section.locationLabel })),
    );
    if (!chunks.length) {
      throw new Error("No extractable text was found. Image-only PDFs need OCR before upload.");
    }

    await db.collection("chunks").deleteMany({ sourceFileId });
    for (let start = 0; start < chunks.length; start += EMBEDDING_BATCH_SIZE) {
      const batch = chunks.slice(start, start + EMBEDDING_BATCH_SIZE);
      const embeddings = await generateEmbeddings(batch.map((chunk) => chunk.text));
      await db.collection("chunks").insertMany(batch.map((chunk, index) => ({
        notebookId: sourceFile.notebookId,
        sourceFileId,
        text: chunk.text,
        tokenCount: Math.ceil(chunk.text.length / 4),
        locationLabel: chunk.locationLabel,
        embedding: embeddings[index],
        createdAt: new Date(),
      })));
      await sourceFiles.updateOne(
        { _id: sourceFile._id },
        { $set: { progress: { stage: "embedding", completed: Math.min(start + batch.length, chunks.length), total: chunks.length } } },
      );
    }

    await sourceFiles.updateOne(
      { _id: sourceFile._id },
      { $set: { extractionStatus: "done", pageOrSlideCount: sections.length, progress: { stage: "done", completed: chunks.length, total: chunks.length } } },
    );
    return NextResponse.json({ status: "done", chunks: chunks.length });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Ingestion failed.";
    console.error("Ingestion failed:", error);
    if (sourceFileId && ObjectId.isValid(sourceFileId)) {
      const client = await clientPromise;
      await client.db().collection("sourceFiles").updateOne(
        { _id: new ObjectId(sourceFileId), userId: session.user.id },
        { $set: { extractionStatus: "failed", extractionError: message } },
      );
    }
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
