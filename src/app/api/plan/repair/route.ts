import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import clientPromise from "@/lib/db";
import { ObjectId } from "@/lib/db";

function extractJsonFromText(text: string) {
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch (e) {}
  const match = text.match(/(\{[\s\S]*\}|\[[\s\S]*\])/);
  if (match) {
    try {
      return JSON.parse(match[1]);
    } catch (e) {}
  }
  return null;
}

function generateFallbackSchedule(
  startDate: string,
  endDate: string,
  subjects: string[],
  hoursPerDay: number,
  offDays: string[]
) {
  let start = new Date(startDate);
  let end = new Date(endDate);
  if (isNaN(start.getTime())) start = new Date();
  if (isNaN(end.getTime())) {
    end = new Date(start);
    end.setDate(end.getDate() + 6);
  }
  if (end < start) end = new Date(start);

  const schedule: Record<string, any[]> = {};
  let dayIndex = 0;
  const date = new Date(start);

  const daysOfWeek = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  while (date <= end) {
    const weekday = daysOfWeek[date.getDay()];
    // YYYY-MM-DD
    const dateKey = date.toISOString().split("T")[0];
    const blocks: any[] = [];

    if (!offDays.includes(weekday) && !offDays.includes(weekday.toLowerCase())) {
      let remaining = hoursPerDay;
      let startHour = 9;
      let subjectIdx = dayIndex % Math.max(1, subjects.length);
      while (remaining > 0) {
        const duration = Math.min(2.0, remaining);
        const endHour = startHour + Math.floor(duration);
        blocks.push({
          start_time: `${startHour.toString().padStart(2, "0")}:00`,
          end_time: `${endHour.toString().padStart(2, "0")}:00`,
          subject: subjects.length ? subjects[subjectIdx] : "General",
          task: `Deep dive Day ${dayIndex + 1}`,
        });
        remaining -= duration;
        startHour = endHour + 1;
        subjectIdx = (subjectIdx + 1) % Math.max(1, subjects.length);
      }
    }
    schedule[dateKey] = blocks;
    date.setDate(date.getDate() + 1);
    dayIndex += 1;
  }
  return schedule;
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = (session.user as any).id || session.user.email;

  try {
    const { notebookId } = await req.json();
    if (!notebookId) {
      return NextResponse.json({ error: "notebookId required" }, { status: 400 });
    }

    const client = await clientPromise;
    const db = client.db();

    let query: any = { userId, _id: notebookId };
    try {
      if (ObjectId.isValid(notebookId)) {
        query = { userId, $or: [{ _id: notebookId }, { _id: new ObjectId(notebookId) }] };
      }
    } catch (e) {}

    const notebook = await db.collection("notebooks").findOne(query);
    if (!notebook) {
      return NextResponse.json({ error: "Notebook not found" }, { status: 404 });
    }

    let currentSchedule = notebook.generatedSchedule;
    if (typeof currentSchedule === "string") {
      let repaired = extractJsonFromText(currentSchedule);
      if (!repaired) {
        repaired = generateFallbackSchedule(
          notebook.startDate,
          notebook.endDate,
          notebook.subjects || [],
          notebook.hoursPerDay || 2,
          notebook.offDays || []
        );
      }
      
      await db.collection("notebooks").updateOne(
        { _id: notebook._id },
        { $set: { generatedSchedule: repaired } }
      );
      
      return NextResponse.json({ ok: true, schedule: repaired });
    } else {
      // It's already an object, but maybe it needs fallback generation if it's completely empty?
      if (!currentSchedule || Object.keys(currentSchedule).length === 0) {
        const repaired = generateFallbackSchedule(
          notebook.startDate,
          notebook.endDate,
          notebook.subjects || [],
          notebook.hoursPerDay || 2,
          notebook.offDays || []
        );
        await db.collection("notebooks").updateOne(
          { _id: notebook._id },
          { $set: { generatedSchedule: repaired } }
        );
        return NextResponse.json({ ok: true, schedule: repaired });
      }
      
      return NextResponse.json({ ok: true, message: "Schedule is already a valid object", schedule: currentSchedule });
    }
  } catch (err: any) {
    console.error("Repair plan error:", err);
    return NextResponse.json({ error: "Failed to repair plan" }, { status: 500 });
  }
}
