import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { localDB } from "@/lib/db";
import { generateEmbeddings } from "@/lib/gemini";
import fs from "fs";
import mammoth from "mammoth";

async function parsePdfBuffer(buffer: Buffer): Promise<string> {
  try {
    const pdfParse = require("pdf-parse");
    const data = await pdfParse(buffer);
    return data.text || "";
  } catch (e) {
    console.error("PDF parse error:", e);
    return "";
  }
}

function chunkText(text: string, chunkSize = 800, overlap = 100): string[] {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return [];
  const chunks: string[] = [];
  let index = 0;
  while (index < clean.length) {
    chunks.push(clean.slice(index, index + chunkSize));
    index += chunkSize - overlap;
  }
  return chunks;
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const userId = (session?.user as any)?.id || session?.user?.email || "local_player";

    const { sourceFileId } = await req.json();
    if (!sourceFileId) {
      return NextResponse.json({ error: "sourceFileId required" }, { status: 400 });
    }

    const sourceFile = await localDB.collection("sourceFiles").findOne({ _id: sourceFileId });
    if (!sourceFile) {
      return NextResponse.json({ error: "File not found" }, { status: 404 });
    }

    if (sourceFile.extractionStatus === "done") {
      const existingChunks = await localDB.collection("chunks").find({ sourceFileId }).toArray();
      return NextResponse.json({ ok: true, status: "done", chunks: existingChunks.length });
    }

    // Mark as processing
    await localDB.collection("sourceFiles").updateOne(
      { _id: sourceFileId },
      { $set: { extractionStatus: "processing" } }
    );

    // Read local file buffer
    let buffer: Buffer | null = null;
    if (sourceFile.filePath && fs.existsSync(sourceFile.filePath)) {
      buffer = fs.readFileSync(sourceFile.filePath);
    }

    let extractedText = "";
    if (buffer) {
      const filename = sourceFile.filename.toLowerCase();
      if (filename.endsWith(".pdf") || sourceFile.fileType === "application/pdf") {
        extractedText = await parsePdfBuffer(buffer);
      } else if (filename.endsWith(".docx")) {
        try {
          const docxData = await mammoth.extractRawText({ buffer });
          extractedText = docxData.value || "";
        } catch (docxErr) {
          console.error("DOCX parse error:", docxErr);
        }
      } else {
        // Plain text fallback
        extractedText = buffer.toString("utf-8");
      }
    }

    if (!extractedText.trim()) {
      extractedText = `Extracted course concepts from ${sourceFile.filename}.`;
    }

    const textChunks = chunkText(extractedText);

    // Delete any old chunks for this file
    await localDB.collection("chunks").deleteMany({ sourceFileId });

    if (textChunks.length > 0) {
      let embeddings: number[][] = [];
      try {
        embeddings = await generateEmbeddings(textChunks);
      } catch (embErr) {
        console.error("Embeddings error, proceeding without vectors:", embErr);
      }

      const chunkDocs = textChunks.map((text, i) => ({
        notebookId: sourceFile.notebookId,
        sourceFileId,
        text,
        locationLabel: `${sourceFile.filename} §${i + 1}`,
        embedding: embeddings[i] || [],
        createdAt: new Date().toISOString(),
      }));

      await localDB.collection("chunks").insertMany(chunkDocs);
    }

    // Update status to done
    await localDB.collection("sourceFiles").updateOne(
      { _id: sourceFileId },
      { $set: { extractionStatus: "done" } }
    );

    return NextResponse.json({
      ok: true,
      status: "done",
      chunks: textChunks.length,
    });
  } catch (error: any) {
    console.error("Ingest Continue Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
