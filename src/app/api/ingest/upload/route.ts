import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { localDB } from "@/lib/db";
import fs from "fs";
import path from "path";
import crypto from "crypto";

const UPLOADS_DIR = path.join(process.cwd(), "data", "uploads");

// Ensure uploads directory exists
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const userId = (session?.user as any)?.id || session?.user?.email || "local_player";

    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const notebookId = formData.get("notebookId") as string | null;

    if (!file || !notebookId) {
      return NextResponse.json({ error: "file and notebookId are required" }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const safeFilename = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, "_")}`;
    const filePath = path.join(UPLOADS_DIR, safeFilename);

    fs.writeFileSync(filePath, buffer);

    const sourceFileDoc = {
      _id: crypto.randomUUID().replace(/-/g, "").slice(0, 24),
      notebookId,
      userId,
      filename: file.name,
      filePath,
      fileType: file.type || "application/octet-stream",
      sizeBytes: file.size,
      extractionStatus: "pending",
      uploadedAt: new Date().toISOString(),
    };

    await localDB.collection("sourceFiles").insertOne(sourceFileDoc);

    return NextResponse.json({
      ok: true,
      sourceFileId: sourceFileDoc._id,
      filename: file.name,
    });
  } catch (error: any) {
    console.error("Local upload error:", error);
    return NextResponse.json({ error: error.message || "Failed to upload file" }, { status: 500 });
  }
}
