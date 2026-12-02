import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import clientPromise, { buildNotebookIdQuery } from "@/lib/db";
import type { NotebookRecord } from "@/lib/planner";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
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

    return NextResponse.json({ notebook });
  } catch (err) {
    console.error("Fetch notebook error:", err);
    return NextResponse.json({ error: "Failed to fetch notebook" }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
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
    const result = await db
      .collection<NotebookRecord>("notebooks")
      .deleteOne(buildNotebookIdQuery(userId, id));

    if (result.deletedCount === 0) {
      return NextResponse.json({ error: "Notebook not found or not authorized" }, { status: 404 });
    }

    await Promise.all([
      db.collection("qaMessages").deleteMany({ userId, notebookId: id }),
      db.collection("flashcards").deleteMany({ userId, notebookId: id }),
      db.collection("studyMaterials").deleteMany({ userId, notebookId: id }),
      db.collection("chunks").deleteMany({ userId, notebookId: id }),
      db.collection("quizAttempts").deleteMany({ userId, notebookId: id }),
      db.collection("assignments").updateMany({ userId, notebookId: id }, { $set: { notebookId: "" } }),
    ]);

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Delete notebook error:", err);
    return NextResponse.json({ error: "Failed to delete notebook" }, { status: 500 });
  }
}
