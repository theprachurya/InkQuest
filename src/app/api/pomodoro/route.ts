import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import clientPromise from "@/lib/db";
import { toLocalYyyyMmDd } from "@/lib/dates";

interface PomodoroRecord {
  _id?: string;
  userId: string;
  notebookId: string | null;
  subject?: string;
  durationMinutes: number;
  mode: string;
  completed: boolean;
  startedAt: Date;
}

interface StudyEventRecord {
  _id?: string;
  userId: string;
  date: string;
  durationMinutes: number;
  type: string;
  subject?: string;
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = session.user.id || session.user.email || "";

  try {
    const data = (await req.json()) as {
      notebookId?: string;
      subject?: string;
      durationMinutes?: number;
      minutes?: number;
      mode?: string;
      type?: string;
      completed?: boolean;
      startedAt?: string;
    };

    const mins = data.durationMinutes ?? data.minutes;
    const sessionMode = data.mode ?? data.type;
    const subject = data.subject?.trim() || "General Focus";

    if (typeof mins !== "number" || !sessionMode) {
      return NextResponse.json({ error: "Invalid data" }, { status: 400 });
    }

    const client = await clientPromise;
    const db = client.db();

    const pomodoroResult = await db.collection<PomodoroRecord>("pomodoroSessions").insertOne({
      userId,
      notebookId: data.notebookId || null,
      subject,
      durationMinutes: mins,
      mode: sessionMode,
      completed: data.completed ?? true,
      startedAt: data.startedAt ? new Date(data.startedAt) : new Date(),
    });

    if ((data.completed ?? true) && sessionMode === "focus") {
      const today = toLocalYyyyMmDd(new Date());

      await db.collection<StudyEventRecord>("studyEvents").insertOne({
        userId,
        date: today,
        durationMinutes: mins,
        type: "focus",
        subject,
      });
    }

    return NextResponse.json({ ok: true, id: pomodoroResult.insertedId });
  } catch (err) {
    console.error("Pomodoro POST error:", err);
    return NextResponse.json({ error: "Failed to save pomodoro" }, { status: 500 });
  }
}
