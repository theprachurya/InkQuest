import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import clientPromise from "@/lib/db";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = (session.user as any).id || session.user.email;

  try {
    const data = await req.json();
    const { notebookId, durationMinutes, mode, completed, startedAt } = data;

    // Use minutes from the payload or durationMinutes
    const mins = durationMinutes || data.minutes;
    const sessionMode = mode || data.type;

    if (typeof mins !== "number" || !sessionMode) {
      return NextResponse.json({ error: "Invalid data" }, { status: 400 });
    }

    const client = await clientPromise;
    const db = client.db();

    // 1. Save Pomodoro Session
    const pomodoroResult = await db.collection("pomodoroSessions").insertOne({
      userId,
      notebookId: notebookId || null,
      durationMinutes: mins,
      mode: sessionMode,
      completed: completed ?? true, // Assume true if recording
      startedAt: startedAt ? new Date(startedAt) : new Date(),
    });

    // 2. If completed and mode is 'focus', log a StudyEvent to update the streak
    if ((completed ?? true) && sessionMode === "focus") {
      const today = new Date().toISOString().split("T")[0]; // YYYY-MM-DD
      
      await db.collection("studyEvents").insertOne({
        userId,
        date: today,
        durationMinutes: mins,
        type: "focus",
      });
    }

    return NextResponse.json({ ok: true, id: pomodoroResult.insertedId });
  } catch (err: any) {
    console.error("Pomodoro POST error:", err);
    return NextResponse.json({ error: "Failed to save pomodoro" }, { status: 500 });
  }
}
