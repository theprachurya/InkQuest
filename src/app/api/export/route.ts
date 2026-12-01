import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import clientPromise from "@/lib/db";
import type { NotebookRecord } from "@/lib/planner";

interface PomodoroDoc {
  _id?: string;
  userId: string;
  mode?: string;
  durationMinutes?: number;
  completed?: boolean;
  startedAt?: string | Date;
}

interface JournalDoc {
  _id?: string;
  userId: string;
  moodRating?: number;
  content?: string;
  createdAt?: string | Date;
}

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = session.user.id || session.user.email || "";
    const client = await clientPromise;
    const db = client.db();

    const [pomodoros, journals, notebooks] = await Promise.all([
      db.collection<PomodoroDoc>("pomodoroSessions").find({ userId }).toArray(),
      db.collection<JournalDoc>("journalEntries").find({ userId }).toArray(),
      db.collection<NotebookRecord>("notebooks").find({ userId }).toArray(),
    ]);

    let csv = "Category,Title_or_Type,Date,Minutes_or_Mood,Details\n";

    pomodoros.forEach((p) => {
      const dateStr = p.startedAt ? new Date(p.startedAt).toISOString() : new Date().toISOString();
      csv += `Pomodoro,${p.mode || "focus"},${dateStr},${p.durationMinutes || 0},"Completed: ${p.completed ? "Yes" : "No"}"\n`;
    });

    journals.forEach((j) => {
      const dateStr = j.createdAt ? new Date(j.createdAt).toISOString() : new Date().toISOString();
      const contentEscaped = (j.content || "").replace(/"/g, '""');
      csv += `Journal,Entry,${dateStr},${j.moodRating || 3},"${contentEscaped}"\n`;
    });

    notebooks.forEach((n) => {
      const dateStr = n.createdAt ? new Date(n.createdAt).toISOString() : new Date().toISOString();
      const titleEscaped = (n.title || "").replace(/"/g, '""');
      const subjects = (n.subjects || []).join("; ");
      csv += `Notebook,"${titleEscaped}",${dateStr},,"Subjects: ${subjects} | Status: ${n.status || "active"}"\n`;
    });

    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": 'attachment; filename="study_quest_export.csv"',
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Export failed";
    console.error("Export GET Error:", error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
