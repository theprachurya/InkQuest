import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import clientPromise, { buildNotebookIdQuery } from "@/lib/db";
import { computePlanAnalytics, type NotebookRecord } from "@/lib/planner";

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
    const body = (await req.json()) as { blockKey?: unknown };
    const blockKey = typeof body.blockKey === "string" ? body.blockKey.trim() : "";
    if (!blockKey) {
      return NextResponse.json({ error: "blockKey is required" }, { status: 400 });
    }

    const client = await clientPromise;
    const notebooks = client.db().collection<NotebookRecord>("notebooks");
    const notebook = await notebooks.findOne(buildNotebookIdQuery(userId, id));

    if (!notebook) {
      return NextResponse.json({ error: "Notebook not found" }, { status: 404 });
    }

    const current = Array.isArray(notebook.completedBlocks) ? notebook.completedBlocks : [];
    const exists = current.includes(blockKey);
    const updated = exists ? current.filter((item) => item !== blockKey) : [...current, blockKey];

    await notebooks.updateOne(
      { _id: notebook._id },
      { $set: { completedBlocks: updated } },
    );

    const analytics = computePlanAnalytics(notebook.generatedSchedule, updated);
    return NextResponse.json({
      ok: true,
      completed: !exists,
      completedBlocks: updated,
      analytics,
    });
  } catch (err) {
    console.error("Toggle block error:", err);
    return NextResponse.json({ error: "Failed to toggle session completion" }, { status: 500 });
  }
}
