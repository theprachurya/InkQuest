import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import clientPromise from "@/lib/db";
import type { AssignmentRecord } from "@/lib/assignments";
import type { GradeCourseRecord } from "@/lib/grades";
import type { NotebookRecord } from "@/lib/planner";
import type { QuizAttemptRecord } from "@/lib/quiz";

interface PomodoroDoc {
  _id?: string;
  userId: string;
  mode?: string;
  subject?: string;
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

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = session.user.id || session.user.email || "";
    const client = await clientPromise;
    const db = client.db();

    const [pomodoros, journals, notebooks, assignments, quizAttempts, gradeCourses] =
      await Promise.all([
        db.collection<PomodoroDoc>("pomodoroSessions").find({ userId }).toArray(),
        db.collection<JournalDoc>("journalEntries").find({ userId }).toArray(),
        db.collection<NotebookRecord>("notebooks").find({ userId }).toArray(),
        db.collection<AssignmentRecord>("assignments").find({ userId }).toArray(),
        db.collection<QuizAttemptRecord>("quizAttempts").find({ userId }).toArray(),
        db.collection<GradeCourseRecord>("gradeCourses").find({ userId }).toArray(),
      ]);

    if (req.nextUrl.searchParams.get("format") === "json") {
      return NextResponse.json(
        {
          exportedAt: new Date().toISOString(),
          app: "InkQuest",
          notebooks,
          assignments,
          gradeCourses,
          quizAttempts,
          pomodoroSessions: pomodoros,
          journalEntries: journals,
        },
        {
          headers: {
            "Content-Disposition": 'attachment; filename="inkquest_workspace_backup.json"',
          },
        },
      );
    }

    let csv = "Category,Title_or_Type,Date,Metric,Details\n";

    pomodoros.forEach((p) => {
      const dateStr = p.startedAt ? new Date(p.startedAt).toISOString() : new Date().toISOString();
      csv += `Pomodoro,${p.mode || "focus"},${dateStr},${p.durationMinutes || 0},"Subject: ${(p.subject || "General").replace(/"/g, '""')} | Completed: ${p.completed ? "Yes" : "No"}"\n`;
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

    assignments.forEach((a) => {
      const titleEscaped = (a.title || "").replace(/"/g, '""');
      const courseEscaped = (a.course || "").replace(/"/g, '""');
      csv += `Assignment,"${titleEscaped}",${a.dueDate},${a.weightPct ?? ""},Course: ${courseEscaped} | Status: ${a.status} | Priority: ${a.priority}\n`;
    });

    quizAttempts.forEach((q) => {
      csv += `QuizAttempt,${q.subjectFilter},${q.createdAt},${q.accuracyPct}%,"Score: ${q.score}/${q.total}"\n`;
    });

    gradeCourses.forEach((g) => {
      csv += `CourseGrade,"${g.courseName.replace(/"/g, '""')}",${g.createdAt},${g.credits}cr,"Target: ${g.targetPct}%"\n`;
    });

    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": 'attachment; filename="inkquest_export.csv"',
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Export failed";
    console.error("Export GET Error:", error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
