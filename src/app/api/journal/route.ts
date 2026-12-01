import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import clientPromise from "@/lib/db";

interface JournalRecord {
  _id?: string;
  userId: string;
  notebookId: string | null;
  content: string;
  moodRating: number;
  createdAt: Date | string;
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = session.user.id || session.user.email || "";

  try {
    const { content, moodRating, notebookId } = (await req.json()) as {
      content?: string;
      moodRating?: number;
      notebookId?: string;
    };
    if (!content) return NextResponse.json({ error: "Missing content" }, { status: 400 });

    const client = await clientPromise;
    const db = client.db();

    const result = await db.collection<JournalRecord>("journalEntries").insertOne({
      userId,
      notebookId: notebookId || null,
      content,
      moodRating: moodRating || 3,
      createdAt: new Date(),
    });

    return NextResponse.json({ success: true, id: result.insertedId });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to save journal";
    console.error("Journal POST Error:", error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = session.user.id || session.user.email || "";

  try {
    const client = await clientPromise;
    const db = client.db();

    const entries = await db
      .collection<JournalRecord>("journalEntries")
      .find({ userId })
      .sort({ createdAt: -1 })
      .limit(20)
      .toArray();

    return NextResponse.json({ entries });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to load journal";
    console.error("Journal GET Error:", error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
