import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import clientPromise from "@/lib/db";
import { GEMINI_MODEL, getGeminiClient } from "@/lib/gemini";
import {
  buildFallbackSchedule,
  DAY_MS,
  DAY_NAMES,
  extractJsonFromText,
  isValidDate,
  isValidScheduleMap,
  normalizeSchedule,
  type NotebookRecord,
} from "@/lib/planner";
import { z } from "zod";

export const dynamic = "force-dynamic";

const CreateNotebookSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  subjects: z.string().min(1, "Subjects are required"),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Start date must be YYYY-MM-DD"),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "End date must be YYYY-MM-DD"),
  hoursPerDay: z.number().min(0.5).max(8),
  offDays: z.array(z.enum(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"])).default([]),
  classSchedule: z.string().optional(),
  learningGoal: z.string().optional(),
  sourceNotes: z.string().max(12000, "Notes must be 12,000 characters or less").optional(),
  subjectDifficulties: z.record(z.string(), z.string()).optional(),
  subjectPriorities: z.record(z.string(), z.enum(["low", "medium", "high"])).optional(),
  subjectExamDates: z.record(z.string(), z.string()).optional(),
  topicsBySubject: z.record(z.string(), z.array(z.string())).optional(),
});

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = session.user.id || session.user.email || "";

  try {
    const body = await req.json();
    const parsedInput = CreateNotebookSchema.safeParse(body);
    if (!parsedInput.success) {
      return NextResponse.json(
        { error: parsedInput.error.issues[0]?.message || "Please check your study plan details." },
        { status: 400 },
      );
    }
    const data = parsedInput.data;

    if (!isValidDate(data.startDate) || !isValidDate(data.endDate)) {
      return NextResponse.json({ error: "Enter valid start and end dates." }, { status: 400 });
    }
    const firstDay = new Date(`${data.startDate}T00:00:00.000Z`);
    const lastDay = new Date(`${data.endDate}T00:00:00.000Z`);
    const dayCount = Math.floor((lastDay.getTime() - firstDay.getTime()) / DAY_MS) + 1;
    if (dayCount < 1) {
      return NextResponse.json({ error: "The end date must be on or after the start date." }, { status: 400 });
    }
    if (dayCount > 180) {
      return NextResponse.json({ error: "Study plans can cover up to 180 days at a time." }, { status: 400 });
    }
    for (const examDate of Object.values(data.subjectExamDates || {})) {
      if (!isValidDate(examDate)) {
        return NextResponse.json({ error: "Enter valid exam dates for each subject." }, { status: 400 });
      }
    }

    const subjectsList = [
      ...new Set(
        data.subjects
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      ),
    ];
    if (subjectsList.length === 0) {
      return NextResponse.json({ error: "Add at least one subject to your study plan." }, { status: 400 });
    }
    if (subjectsList.length > 12) {
      return NextResponse.json({ error: "Add no more than 12 subjects to one study plan." }, { status: 400 });
    }
    const availableDay = Array.from({ length: dayCount }, (_, offset) => {
      const date = new Date(firstDay);
      date.setUTCDate(date.getUTCDate() + offset);
      return !data.offDays.includes(DAY_NAMES[date.getUTCDay()]);
    }).some(Boolean);
    if (!availableDay) {
      return NextResponse.json({ error: "Choose at least one study day in this date range." }, { status: 400 });
    }

    let guideText = "";
    let resourcesText = "";
    let scheduleObj = null;

    const aiClient = getGeminiClient();
    if (aiClient) {
      const systemMsg =
        "You are an expert study-planning assistant. Respond with STRICT JSON only. Keys: " +
        "learning_guide (string), resources (string), schedule (object mapping YYYY-MM-DD -> array of blocks {start_time:'HH:MM', end_time:'HH:MM', subject, task}). " +
        "Use the full date range and daily time budget. Do not schedule on off-days. " +
        "Sequence the provided topics across the plan, vary learning, practice, and review work, " +
        "and weight subjects by priority, difficulty, and days remaining until their exam.";

      const userMsg =
        `Title: ${data.title}\n` +
        `Dates: ${data.startDate} to ${data.endDate}\n` +
        `Subjects: ${subjectsList.join(", ")}\n` +
        `Subject Difficulties: ${JSON.stringify(data.subjectDifficulties || {})}\n` +
        `Subject Priorities: ${JSON.stringify(data.subjectPriorities || {})}\n` +
        `Subject Exam Dates: ${JSON.stringify(data.subjectExamDates || {})}\n` +
        `Topics and Chapters: ${JSON.stringify(data.topicsBySubject || {})}\n` +
        `Hours/day: ${data.hoursPerDay}\n` +
        `Off-days: ${data.offDays.join(", ")}\n` +
        `Learning goal: ${data.learningGoal || ""}\n` +
        (data.sourceNotes ? `Syllabus / Source Notes:\n${data.sourceNotes.slice(0, 3000)}\n\n` : "\n") +
        "Output strictly the JSON object with the three keys described.";

      try {
        const response = await aiClient.models.generateContent({
          model: GEMINI_MODEL,
          contents: userMsg,
          config: { systemInstruction: systemMsg, responseMimeType: "application/json" },
        });

        const parsed = extractJsonFromText(response.text || "");
        if (parsed) {
          guideText = typeof parsed.learning_guide === "string" ? parsed.learning_guide : "";
          resourcesText = typeof parsed.resources === "string" ? parsed.resources : "";
          if (isValidScheduleMap(parsed.schedule)) {
            scheduleObj = normalizeSchedule(parsed.schedule, data, subjectsList);
          }
        }
      } catch (geminiError) {
        console.error("Gemini Generation Error:", geminiError);
      }
    }

    if (!scheduleObj) {
      scheduleObj = buildFallbackSchedule(data, subjectsList);
      guideText =
        guideText ||
        "A balanced fallback plan using your available days, subject priorities, exam dates, and topic list.";
    }

    const client = await clientPromise;
    const db = client.db();

    const insertDoc: Omit<NotebookRecord, "_id"> = {
      userId,
      title: data.title,
      description: data.description || "",
      subjects: subjectsList,
      startDate: data.startDate,
      endDate: data.endDate,
      hoursPerDay: data.hoursPerDay,
      offDays: data.offDays,
      difficulty: data.subjectDifficulties || {},
      subjectPriorities: data.subjectPriorities || {},
      subjectExamDates: data.subjectExamDates || {},
      topicsBySubject: data.topicsBySubject || {},
      learningGoal: data.learningGoal || "",
      sourceNotes: data.sourceNotes || "",
      status: "active",
      generatedGuide: guideText,
      generatedSchedule: scheduleObj,
      resources: resourcesText,
      completedBlocks: [],
      createdAt: new Date().toISOString(),
    };

    const result = await db.collection<NotebookRecord>("notebooks").insertOne(insertDoc);
    return NextResponse.json({ ok: true, notebookId: result.insertedId });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to create notebook";
    console.error("Create notebook error:", err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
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
    const notebooks = await db
      .collection<NotebookRecord>("notebooks")
      .find({ userId })
      .sort({ createdAt: -1 })
      .toArray();

    return NextResponse.json({ notebooks });
  } catch (err) {
    console.error("Fetch notebooks error:", err);
    return NextResponse.json({ error: "Failed to fetch notebooks" }, { status: 500 });
  }
}
