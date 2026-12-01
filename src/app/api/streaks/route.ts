import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import clientPromise from "@/lib/db";
import { toLocalYyyyMmDd } from "@/lib/dates";

interface PomodoroDoc {
  _id?: string;
  userId: string;
  mode?: string;
  durationMinutes?: number;
  startedAt?: string | Date;
}

interface StudyEventDoc {
  _id?: string;
  userId: string;
  date: string;
  durationMinutes?: number;
  type: string;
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

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const todayPomodoros = await db
      .collection<PomodoroDoc>("pomodoroSessions")
      .find({
        userId,
        startedAt: { $gte: startOfToday },
      })
      .toArray();

    const focusSessions = todayPomodoros.filter((p) => p.mode === "focus").length;
    const focusMinutes = todayPomodoros
      .filter((p) => p.mode === "focus")
      .reduce((acc, curr) => acc + (curr.durationMinutes || 0), 0);
    const breakCount = todayPomodoros.filter((p) => p.mode === "break").length;

    const wellnessScore = Math.min(100, Math.round((focusMinutes / 120) * 80 + breakCount * 5));

    const startOf28DaysAgo = new Date();
    startOf28DaysAgo.setDate(startOf28DaysAgo.getDate() - 28);
    const startStr = toLocalYyyyMmDd(startOf28DaysAgo);

    const pastEvents = await db
      .collection<StudyEventDoc>("studyEvents")
      .find({
        userId,
        date: { $gte: startStr },
        type: "focus",
      })
      .toArray();

    const heatmap: Record<string, number> = {};
    pastEvents.forEach((p) => {
      heatmap[p.date] = (heatmap[p.date] || 0) + (p.durationMinutes || 0);
    });

    return NextResponse.json({
      stats: {
        wellnessScore,
        focusSessions,
        focusMinutes,
        breakCount,
      },
      heatmap,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to load streaks";
    console.error("Streaks GET Error:", error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
