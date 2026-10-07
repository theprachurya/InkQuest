import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import clientPromise from "@/lib/db";
import { ai } from "@/lib/gemini";
import { z } from "zod";

export const dynamic = "force-dynamic";

const CreateNotebookSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  subjects: z.string().min(1, "Subjects are required"), // comma separated
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Start date must be YYYY-MM-DD"),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "End date must be YYYY-MM-DD"),
  hoursPerDay: z.number().min(0.5).max(8),
  offDays: z.array(z.enum(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"])).default([]),
  classSchedule: z.string().optional(),
  learningGoal: z.string().optional(),
  subjectDifficulties: z.record(z.string(), z.string()).optional(),
  subjectPriorities: z.record(z.string(), z.enum(["low", "medium", "high"])).optional(),
  subjectExamDates: z.record(z.string(), z.string()).optional(),
  topicsBySubject: z.record(z.string(), z.array(z.string())).optional(),
});

type PlannerInput = z.infer<typeof CreateNotebookSchema>;
type ScheduleBlock = { start_time: string; end_time: string; subject: string; task: string };

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
const DAY_MS = 24 * 60 * 60 * 1000;

function isValidDate(value: string): boolean {
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function formatTime(totalMinutes: number): string {
  const hour = Math.floor(totalMinutes / 60).toString().padStart(2, "0");
  const minute = (totalMinutes % 60).toString().padStart(2, "0");
  return `${hour}:${minute}`;
}

function buildFallbackSchedule(data: PlannerInput, subjects: string[]) {
  const schedule: Record<string, ScheduleBlock[]> = {};
  const current = new Date(`${data.startDate}T00:00:00.000Z`);
  const end = new Date(`${data.endDate}T00:00:00.000Z`);
  const totalMinutes = Math.round(data.hoursPerDay * 60);
  const sessionCount = Math.max(1, Math.floor((totalMinutes + 10) / 60));
  const sessionMinutes = Math.max(
    25,
    Math.min(50, Math.floor((totalMinutes - (sessionCount - 1) * 10) / sessionCount)),
  );
  const sessionsBySubject = new Map<string, number>();
  const topicIndexBySubject = new Map<string, number>();
  const priorityWeight = { high: 2, medium: 1, low: 0 };
  const difficultyWeight = { hard: 1, medium: 0.5, easy: 0 };
  const taskTypes = ["Learn and outline", "Practice recall and questions", "Review and summarize"];
  let dayOffset = 0;

  for (const date = current; date <= end; date.setUTCDate(date.getUTCDate() + 1)) {
    const dayName = DAY_NAMES[date.getUTCDay()];
    if (data.offDays.includes(dayName)) continue;

    const dayKey = date.toISOString().slice(0, 10);
    const blocks: ScheduleBlock[] = [];
    for (let blockIndex = 0; blockIndex < sessionCount; blockIndex++) {
      const rankedSubjects = [...subjects].sort((left, right) => {
        const score = (subject: string) => {
          const priority = data.subjectPriorities?.[subject] || "medium";
          const difficulty = data.subjectDifficulties?.[subject] || "medium";
          const examDate = data.subjectExamDates?.[subject];
          const daysUntilExam = examDate
            ? Math.floor((Date.parse(`${examDate}T00:00:00.000Z`) - date.getTime()) / DAY_MS)
            : Number.POSITIVE_INFINITY;
          const examWeight = daysUntilExam >= 0 && daysUntilExam <= 21
            ? ((22 - daysUntilExam) / 22) * 1.5
            : 0;
          return (
            priorityWeight[priority as keyof typeof priorityWeight] * 1.3 +
            difficultyWeight[difficulty as keyof typeof difficultyWeight] * 0.7 +
            examWeight -
            (sessionsBySubject.get(subject) || 0) * 0.12
          );
        };
        return score(right) - score(left);
      });

      const subject = rankedSubjects[0] || subjects[0];
      if (!subject) continue;
      const topics = data.topicsBySubject?.[subject] || [];
      const topicIndex = topicIndexBySubject.get(subject) || 0;
      const topic = topics.length > 0 ? topics[topicIndex % topics.length] : null;
      const activity = taskTypes[(dayOffset + blockIndex) % taskTypes.length];
      const startMinutes = 9 * 60 + blockIndex * (sessionMinutes + 10);

      blocks.push({
        start_time: formatTime(startMinutes),
        end_time: formatTime(startMinutes + sessionMinutes),
        subject,
        task: topic ? `${activity}: ${topic}` : `${activity} for ${subject}`,
      });
      sessionsBySubject.set(subject, (sessionsBySubject.get(subject) || 0) + 1);
      if (topics.length > 0) topicIndexBySubject.set(subject, topicIndex + 1);
    }

    if (blocks.length > 0) schedule[dayKey] = blocks;
    dayOffset++;
  }

  return schedule;
}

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

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = (session.user as any).id || session.user.email;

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

    const subjectsList = [...new Set(data.subjects
      .split(",")
      .map((s) => s.trim())
      .filter((s) => s))];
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

    if (process.env.GEMINI_API_KEY) {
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
        `Learning goal: ${data.learningGoal || ""}\n\n` +
        "Output strictly the JSON object with the three keys described.";

      try {
        const response = await ai.models.generateContent({
          model: "gemini-3-flash",
          contents: userMsg,
          config: { systemInstruction: systemMsg, responseMimeType: "application/json" },
        });

        const raw = response.text || "";
        const parsed = extractJsonFromText(raw);
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
          guideText = typeof parsed.learning_guide === "string" ? parsed.learning_guide : "";
          resourcesText = typeof parsed.resources === "string" ? parsed.resources : "";
          const candidateSchedule = parsed.schedule;
          if (
            candidateSchedule &&
            typeof candidateSchedule === "object" &&
            !Array.isArray(candidateSchedule) &&
            Object.values(candidateSchedule).some((items) => Array.isArray(items) && items.length > 0)
          ) {
            scheduleObj = candidateSchedule;
          }
        }
      } catch (geminiError) {
        console.error("Gemini Generation Error:", geminiError);
      }
    }

    if (!scheduleObj) {
      scheduleObj = buildFallbackSchedule(data, subjectsList);
      guideText = guideText ||
        "A balanced fallback plan using your available days, subject priorities, exam dates, and topic list.";
    }

    const client = await clientPromise;
    const db = client.db();

    const insertDoc: any = {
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
      status: "active",
      generatedGuide: guideText,
      generatedSchedule: scheduleObj,
      resources: resourcesText,
      createdAt: new Date().toISOString(),
    };

    const result = await db.collection("notebooks").insertOne(insertDoc);
    const notebookId = result.insertedId || insertDoc._id;

    return NextResponse.json({ ok: true, notebookId });
  } catch (err: any) {
    console.error("Create notebook error:", err);
    return NextResponse.json({ error: err.message || "Failed to create notebook" }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = (session.user as any).id || session.user.email;

  try {
    const client = await clientPromise;
    const db = client.db();
    const notebooks = await db
      .collection("notebooks")
      .find({ userId })
      .sort({ createdAt: -1 })
      .toArray();

    return NextResponse.json({ notebooks });
  } catch (err: any) {
    console.error("Fetch notebooks error:", err);
    return NextResponse.json({ error: "Failed to fetch notebooks" }, { status: 500 });
  }
}
