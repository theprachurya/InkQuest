import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import {
  extractKeyTermsAndTopics,
  extractTextFromBuffer,
  MAX_MATERIAL_BYTES,
} from "@/lib/materials";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json({ error: "Select a PDF, DOCX, MD, or TXT file." }, { status: 400 });
    }
    if (file.size > MAX_MATERIAL_BYTES) {
      return NextResponse.json({ error: "File size must be 8 MB or smaller." }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const text = await extractTextFromBuffer(buffer, file.name);
    const { topics } = extractKeyTermsAndTopics(text);

    return NextResponse.json({
      ok: true,
      filename: file.name,
      text: text.slice(0, 12000),
      suggestedTopics: topics,
      charCount: text.length,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to parse syllabus file";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
