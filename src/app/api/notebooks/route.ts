import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import clientPromise from "@/lib/db";
import { GoogleGenAI } from "@google/genai";
import { z } from "zod";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

const CreateNotebookSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  subjects: z.string().min(1, "Subjects are required"), // comma separated
  startDate: z.string(),
  endDate: z.string(),
  hoursPerDay: z.number().min(0.5),
  offDays: z.array(z.string()).default([]),
  classSchedule: z.string().optional(),
  learningGoal: z.string().optional(),
  difficultyFeedback: z.string().optional(),
  subjectDifficulties: z.record(z.string(), z.string()).optional(),
  marksSummary: z.string().optional(),
});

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

  const userId = (session.user as any).id || session.user.email; // Use ID from session if available

  try {
    const body = await req.json();
    const data = CreateNotebookSchema.parse(body);

    const subjectsList = data.subjects
      .split(",")
      .map((s) => s.trim())
      .filter((s) => s);

    const prompt = {
      ...data,
      subjectsList,
    };

    let guideText = "";
    let resourcesText = "";
    let scheduleObj = null;

    if (process.env.GEMINI_API_KEY) {
      const systemMsg =
        "You are an expert study-planning assistant. Respond with STRICT JSON only. Keys: " +
        "learning_guide (string), resources (string), schedule (object mapping YYYY-MM-DD -> array of blocks {start_time:'HH:MM', end_time:'HH:MM', subject, task}). " +
        "Vary the task topics day-to-day. Prioritize weaker subjects if marks are provided. " +
        "If 'subject_difficulties' is provided, allocate more time to 'hard', moderate to 'medium', and less to 'easy' subjects proportionally across the schedule.";
      const userMsg =
        `Title: ${prompt.title}\n` +
        `Dates: ${prompt.startDate} to ${prompt.endDate}\n` +
        `Subjects: ${prompt.subjectsList.join(", ")}\n` +
        `Hours/day: ${prompt.hoursPerDay}\n` +
        `Off-days: ${prompt.offDays.join(", ")}\n` +
        `Class schedule: ${prompt.classSchedule || "None"}\n` +
        `Learning goal: ${prompt.learningGoal || ""}\n` +
        `Difficulty feedback: ${prompt.difficultyFeedback || ""}\n` +
        `Marks summary: ${prompt.marksSummary || "None"}\n\n` +
        `Subject difficulties: ${JSON.stringify(prompt.subjectDifficulties || {})}\n\n` +
        "Output strictly the JSON object with the three keys described.";

      try {
        const response = await ai.models.generateContent({
          model: "gemini-2.5-flash",
          contents: userMsg,
          config: { systemInstruction: systemMsg, responseMimeType: "application/json" },
        });

        const raw = response.text || "";
        const parsed = extractJsonFromText(raw);
        if (parsed && typeof parsed === "object") {
          guideText = parsed.learning_guide || "";
          resourcesText = parsed.resources || "";
          scheduleObj = parsed.schedule || null;
        }
      } catch (geminiError) {
        console.error("Gemini Generation Error:", geminiError);
      }
    }

    if (!scheduleObj) {
      // Very basic fallback if JSON extraction fails or API key is missing
      scheduleObj = {
        [prompt.startDate]: [
          {
            start_time: "09:00",
            end_time: "11:00",
            subject: prompt.subjectsList[0] || "General",
            task: "Fallback study session (AI unavailable)",
          },
        ],
      };
      guideText = guideText || "Basic learning guide: rotate subjects daily.";
    }

    const client = await clientPromise;
    const db = client.db();

    const result = await db.collection("notebooks").insertOne({
      userId,
      title: data.title,
      description: data.description || "",
      subjects: subjectsList,
      startDate: data.startDate,
      endDate: data.endDate,
      hoursPerDay: data.hoursPerDay,
      offDays: data.offDays,
      difficulty: data.subjectDifficulties || {},
      learningGoal: data.learningGoal || "",
      status: "active",
      generatedGuide: guideText,
      generatedSchedule: scheduleObj,
      resources: resourcesText,
      createdAt: new Date().toISOString(),
    });

    return NextResponse.json({ ok: true, notebookId: result.insertedId });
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
