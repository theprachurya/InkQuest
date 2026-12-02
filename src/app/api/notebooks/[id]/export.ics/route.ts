import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import clientPromise, { buildNotebookIdQuery } from "@/lib/db";
import type { AssignmentRecord } from "@/lib/assignments";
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
    const db = client.db();
    const notebook = await db
      .collection<NotebookRecord>("notebooks")
      .findOne(buildNotebookIdQuery(userId, id));

    if (!notebook) {
      return NextResponse.json({ error: "Notebook not found" }, { status: 404 });
    }

    const extraEvents: Array<{ date: string; summary: string; description?: string }> = [];
    for (const [subject, examDate] of Object.entries(notebook.subjectExamDates || {})) {
      if (examDate) {
        extraEvents.push({
          date: examDate,
          summary: `EXAM: ${subject} (${notebook.title})`,
          description: `Exam date for ${subject}`,
        });
      }
    }

    const assignments = await db
      .collection<AssignmentRecord>("assignments")
      .find({ userId, notebookId: id })
      .toArray();
    for (const a of assignments) {
      if (a.status !== "done" && a.dueDate) {
        extraEvents.push({
          date: a.dueDate,
          summary: `DUE: ${a.title} (${a.course})`,
          description: a.notes || "Assignment deadline",
        });
      }
    }

    const icsPayload = scheduleToIcs(
      notebook.title || "InkQuest Plan",
      notebook.generatedSchedule,
      String(notebook._id || id),
      extraEvents,
    );
    const safeSlug =
      (notebook.title || "study-plan")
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
