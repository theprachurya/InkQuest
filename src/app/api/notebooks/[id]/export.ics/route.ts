import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import clientPromise, { buildNotebookIdQuery } from "@/lib/db";
import { scheduleToIcs, type NotebookRecord } from "@/lib/planner";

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
    const notebook = await client
      .db()
      .collection<NotebookRecord>("notebooks")
      .findOne(buildNotebookIdQuery(userId, id));

    if (!notebook) {
      return NextResponse.json({ error: "Notebook not found" }, { status: 404 });
    }

    const icsPayload = scheduleToIcs(
      notebook.title || "Study Quest Plan",
      notebook.generatedSchedule,
      String(notebook._id || id),
    );
    const safeSlug = (notebook.title || "study-plan")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "study-plan";

    return new NextResponse(icsPayload, {
      headers: {
        "Content-Type": "text/calendar; charset=utf-8",
        "Content-Disposition": `attachment; filename="${safeSlug}.ics"`,
      },
    });
  } catch (err) {
    console.error("ICS export error:", err);
    return NextResponse.json({ error: "Failed to export calendar" }, { status: 500 });
  }
}
