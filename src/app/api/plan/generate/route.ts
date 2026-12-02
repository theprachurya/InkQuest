import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import clientPromise, { buildNotebookIdQuery } from "@/lib/db";
import { generateContent, resolveGeminiConfig } from "@/lib/gemini";
import {
  buildFallbackSchedule,
  extractJsonFromText,
  isValidScheduleMap,
  normalizeSchedule,
  type NotebookRecord,
} from "@/lib/planner";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = session.user.id || session.user.email || "";

  try {
    const { notebookId } = (await req.json()) as { notebookId?: string };
    if (!notebookId) {
      return NextResponse.json({ error: "notebookId required" }, { status: 400 });
    }

    const client = await clientPromise;
    const notebooks = client.db().collection<NotebookRecord>("notebooks");
    const notebook = await notebooks.findOne(buildNotebookIdQuery(userId, notebookId));
    if (!notebook) {
      return NextResponse.json({ error: "Notebook not found" }, { status: 404 });
    }

    const plannerInput = {
      title: notebook.title,
      startDate: notebook.startDate,
      endDate: notebook.endDate,
      hoursPerDay: notebook.hoursPerDay || 2,
      offDays: notebook.offDays || [],
      subjectDifficulties: notebook.difficulty,
      subjectPriorities: notebook.subjectPriorities,
      subjectExamDates: notebook.subjectExamDates,
      topicsBySubject: notebook.topicsBySubject,
      learningGoal: notebook.learningGoal,
    };

    let guide = notebook.generatedGuide || "";
    let resources = notebook.resources || "";
    let schedule = null;

    const aiConfig = await resolveGeminiConfig(userId);
    if (aiConfig.apiKey) {
      const systemInstruction = `You are an expert study planner. Generate a comprehensive study guide and daily schedule based on the user's subjects and difficulty settings.
Allocate more time and focus to 'hard' subjects, moderate to 'medium', and less to 'easy'.
Respond ONLY with a valid JSON object matching this structure:
{
  "learning_guide": "A comprehensive paragraph summarizing the approach and key topics.",
  "resources": "A list of recommended study resources or general topics",
  "schedule": {
    "YYYY-MM-DD": [
      {
        "start_time": "HH:MM",
        "end_time": "HH:MM",
        "subject": "String",
        "task": "String (Specific study task/topic)"
      }
    ]
  }
}`;

      const prompt = `Create a study plan for the following:
Title: ${notebook.title}
Subjects: ${(notebook.subjects || []).join(", ")}
Start Date: ${notebook.startDate}
End Date: ${notebook.endDate}
Hours per Day: ${notebook.hoursPerDay || 2}
Off Days: ${(notebook.offDays || []).join(", ") || "None"}
Difficulty Settings: ${JSON.stringify(notebook.difficulty || {})}
Topics: ${JSON.stringify(notebook.topicsBySubject || {})}
Goal: ${notebook.learningGoal || "General study"}`;

      try {
        const rawResponse = await generateContent(prompt, systemInstruction, {
          userId,
          responseMimeType: "application/json",
        });
        const parsedData = extractJsonFromText(rawResponse);
        if (parsedData && isValidScheduleMap(parsedData.schedule)) {
          guide = typeof parsedData.learning_guide === "string" ? parsedData.learning_guide : guide;
          resources = typeof parsedData.resources === "string" ? parsedData.resources : resources;
          schedule = normalizeSchedule(parsedData.schedule, plannerInput, notebook.subjects || []);
        }
      } catch (err) {
        console.error("Gemini plan generation failed, falling back:", err);
      }
    }

    if (!schedule) {
      schedule = buildFallbackSchedule(plannerInput, notebook.subjects || []);
      guide =
        guide ||
        "A balanced fallback plan using your available days, subject priorities, exam dates, and topic list.";
    }

    await notebooks.updateOne(
      { _id: notebook._id },
      {
        $set: {
          generatedGuide: guide,
          generatedSchedule: schedule,
          resources,
        },
      },
    );

    return NextResponse.json({ ok: true, schedule, guide });
  } catch (err) {
    console.error("Generate plan error:", err);
    return NextResponse.json({ error: "Failed to generate plan" }, { status: 500 });
  }
}
