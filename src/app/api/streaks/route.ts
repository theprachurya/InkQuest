import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import clientPromise from "@/lib/db";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = (session.user as any).id || session.user.email;

  try {
    const client = await clientPromise;
    const db = client.db();
    
    // Get stats for today from pomodoroSessions
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    
    const todayPomodoros = await db.collection("pomodoroSessions").find({
      userId,
      startedAt: { $gte: startOfToday }
    }).toArray();
    
    const focusSessions = todayPomodoros.filter(p => p.mode === 'focus').length;
    const focusMinutes = todayPomodoros.filter(p => p.mode === 'focus').reduce((acc, curr) => acc + (curr.durationMinutes || 0), 0);
    const breakCount = todayPomodoros.filter(p => p.mode === 'break').length;
    
    // Arbitrary wellness score based on focus + breaks
    const wellnessScore = Math.min(100, Math.round((focusMinutes / 120) * 80 + (breakCount * 5)));
    
    // Get heatmap data (last 28 days) from studyEvents
    const startOf28DaysAgo = new Date();
    startOf28DaysAgo.setDate(startOf28DaysAgo.getDate() - 28);
    const startStr = startOf28DaysAgo.toISOString().split("T")[0]; // YYYY-MM-DD
    
    const pastEvents = await db.collection("studyEvents").find({
      userId,
      date: { $gte: startStr },
      type: 'focus'
    }).toArray();
    
    const heatmap: Record<string, number> = {};
    pastEvents.forEach(p => {
      heatmap[p.date] = (heatmap[p.date] || 0) + (p.durationMinutes || 0);
    });

    return NextResponse.json({
      stats: {
        wellnessScore,
        focusSessions,
        focusMinutes,
        breakCount,
      },
      heatmap
    });
  } catch (error: any) {
    console.error("Streaks GET Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
