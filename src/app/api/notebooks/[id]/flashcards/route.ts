import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import clientPromise, { buildNotebookIdQuery } from "@/lib/db";
import { generateContent, resolveGeminiConfig } from "@/lib/gemini";
import type { MaterialChunkRecord } from "@/lib/materials";
import { extractJsonFromText, type NotebookRecord } from "@/lib/planner";
import {
  flashcardsToAnkiTsv,
  generateStarterFlashcards,
  isFlashcardDue,
  reviewFlashcardSM2,
  type FlashcardRecord,
  type Sm2Quality,
} from "@/lib/sm2";

async function buildDeckForNotebook(
  notebook: NotebookRecord,
  userId: string,
  chunks: MaterialChunkRecord[],
): Promise<Omit<FlashcardRecord, "_id">[]> {
  const id = String(notebook._id);
  const aiConfig = await resolveGeminiConfig(userId);
  const notesText = [notebook.sourceNotes || "", ...chunks.map((c) => c.content)]
    .filter(Boolean)
    .join("\n\n")
    .slice(0, 3500);

  if (aiConfig.apiKey) {
    try {
      const prompt = `Create 6 concise active-recall flashcards in strict JSON {"cards": [{"subject": string, "front": string, "back": string}]} for "${notebook.title}".
Subjects: ${(notebook.subjects || []).join(", ")}
Topics: ${JSON.stringify(notebook.topicsBySubject || {})}
Notes & Materials: ${notesText || notebook.generatedGuide || ""}`;

      const raw = await generateContent(
        prompt,
        "Output valid JSON only containing key 'cards'. Keep answers concise and testable.",
        { userId, responseMimeType: "application/json" },
      );
      const parsed = extractJsonFromText(raw) as {
        cards?: Array<{ subject?: string; front?: string; back?: string }>;
      } | null;

      if (parsed && Array.isArray(parsed.cards) && parsed.cards.length > 0) {
        const isoNow = new Date().toISOString();
        const aiCards = parsed.cards
          .filter((c) => c.front && c.back)
          .slice(0, 10)
          .map((c, idx) => ({
            id: `fc_ai_${id}_${idx}_${crypto.randomUUID().slice(0, 6)}`,
            notebookId: id,
            userId,
            subject: String(c.subject || notebook.subjects?.[0] || notebook.title),
            front: String(c.front),
            back: String(c.back),
            easeFactor: 2.5,
            intervalDays: 0,
            repetitions: 0,
            dueAt: isoNow,
            createdAt: isoNow,
          }));
        if (aiCards.length > 0) return aiCards;
      }
    } catch (err) {
      console.error("AI flashcard generation fallback:", err);
    }
  }

  return generateStarterFlashcards(
    {
      ...notebook,
      sourceNotes: notesText || notebook.sourceNotes,
    },
    userId,
  );
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = session.user.id || session.user.email || "";
  const { id } = await params;

  try {
    const client = await clientPromise;
    const db = client.db();
    const notebook = await db
      .collection<NotebookRecord>("notebooks")
      .findOne(buildNotebookIdQuery(userId, id));

    if (!notebook) {
      return NextResponse.json({ error: "Notebook not found" }, { status: 404 });
    }

    const col = db.collection<FlashcardRecord>("flashcards");
    let cards = await col.find({ userId, notebookId: id }).sort({ createdAt: 1 }).toArray();

    if (cards.length === 0) {
      const chunks = await db
        .collection<MaterialChunkRecord>("chunks")
        .find({ userId, notebookId: id })
        .limit(8)
        .toArray();
      const generated = await buildDeckForNotebook(notebook, userId, chunks);
      if (generated.length > 0) {
        await col.insertMany(generated);
        cards = await col.find({ userId, notebookId: id }).sort({ createdAt: 1 }).toArray();
      }
    }

    if (req.nextUrl.searchParams.get("format") === "anki") {
      const tsv = flashcardsToAnkiTsv(cards);
      return new NextResponse(tsv, {
        status: 200,
        headers: {
          "Content-Type": "text/tab-separated-values; charset=utf-8",
          "Content-Disposition": `attachment; filename="${notebook.title.replace(/[^a-z0-9-_]+/gi, "_")}_anki.tsv"`,
        },
      });
    }

    const dueCount = cards.filter((c) => isFlashcardDue(c)).length;

    return NextResponse.json({
      notebookTitle: notebook.title,
      subjects: notebook.subjects || [],
      cards,
      dueCount,
    });
  } catch (err) {
    console.error("Flashcards GET Error:", err);
    return NextResponse.json({ error: "Failed to load flashcards" }, { status: 500 });
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = session.user.id || session.user.email || "";
  const { id } = await params;

  try {
    const body = (await req.json()) as {
      action?: "create" | "review" | "synthesize_from_notes";
      front?: string;
      back?: string;
      subject?: string;
      cardId?: string;
      quality?: number;
    };

    const client = await clientPromise;
    const db = client.db();
    const col = db.collection<FlashcardRecord>("flashcards");

    if (body.action === "synthesize_from_notes") {
      const notebook = await db
        .collection<NotebookRecord>("notebooks")
        .findOne(buildNotebookIdQuery(userId, id));
      if (!notebook) {
        return NextResponse.json({ error: "Notebook not found" }, { status: 404 });
      }
      const chunks = await db
        .collection<MaterialChunkRecord>("chunks")
        .find({ userId, notebookId: id })
        .limit(10)
        .toArray();
      const existing = await col.find({ userId, notebookId: id }).toArray();
      const existingFronts = new Set(existing.map((c) => c.front.trim().toLowerCase()));
      const candidates = await buildDeckForNotebook(notebook, userId, chunks);
      const fresh = candidates.filter((c) => !existingFronts.has(c.front.trim().toLowerCase()));
      if (fresh.length > 0) {
        await col.insertMany(fresh);
      }
      const allCards = await col.find({ userId, notebookId: id }).sort({ createdAt: 1 }).toArray();
      return NextResponse.json({ ok: true, addedCount: fresh.length, cards: allCards });
    }

    if (body.action === "review") {
      const cardId = String(body.cardId || "");
      const quality = Number(body.quality) as Sm2Quality;
      if (!cardId || ![1, 3, 4, 5].includes(quality)) {
        return NextResponse.json({ error: "Valid cardId and quality (1, 3, 4, 5) required" }, { status: 400 });
      }
      const existing = await col.findOne({ userId, notebookId: id, id: cardId });
      if (!existing) {
        return NextResponse.json({ error: "Flashcard not found" }, { status: 404 });
      }

      const updated = reviewFlashcardSM2(existing, quality);
      await col.updateOne(
        { userId, notebookId: id, id: cardId },
        {
          $set: {
            easeFactor: updated.easeFactor,
            intervalDays: updated.intervalDays,
            repetitions: updated.repetitions,
            dueAt: updated.dueAt,
            lastReviewedAt: updated.lastReviewedAt,
          },
        },
      );

      return NextResponse.json({ ok: true, card: updated });
    }

    const front = String(body.front || "").trim();
    const back = String(body.back || "").trim();
    const subject = String(body.subject || "General").trim() || "General";

    if (!front || !back) {
      return NextResponse.json({ error: "Both front prompt and back answer are required" }, { status: 400 });
    }

    const isoNow = new Date().toISOString();
    const newCard: Omit<FlashcardRecord, "_id"> = {
      id: `fc_${id}_${crypto.randomUUID().slice(0, 8)}`,
      notebookId: id,
      userId,
      subject,
      front,
      back,
      easeFactor: 2.5,
      intervalDays: 0,
      repetitions: 0,
      dueAt: isoNow,
      createdAt: isoNow,
    };

    await col.insertOne(newCard);
    return NextResponse.json({ ok: true, card: newCard });
  } catch (err) {
    console.error("Flashcards POST Error:", err);
    return NextResponse.json({ error: "Failed to save flashcard" }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = session.user.id || session.user.email || "";
  const { id } = await params;
  const cardId = req.nextUrl.searchParams.get("cardId") || "";

  if (!cardId) {
    return NextResponse.json({ error: "cardId query param is required" }, { status: 400 });
  }

  try {
    const client = await clientPromise;
    await client.db().collection<FlashcardRecord>("flashcards").deleteOne({
      userId,
      notebookId: id,
      id: cardId,
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Flashcards DELETE Error:", err);
    return NextResponse.json({ error: "Failed to delete flashcard" }, { status: 500 });
  }
}
