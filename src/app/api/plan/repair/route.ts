import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import clientPromise, { ObjectId } from "@/lib/db";
import { generateContent } from "@/lib/gemini";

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

    const originalInputs = `Title: ${notebook.title}
Subjects: ${(notebook.subjects || []).join(", ")}
Start Date: ${notebook.startDate}
End Date: ${notebook.endDate}
Hours per Day: ${notebook.hoursPerDay || 2}
Off Days: ${(notebook.offDays || []).join(", ") || "None"}
Difficulty Settings: ${JSON.stringify(notebook.difficulty || {})}
Goal: ${notebook.learningGoal || "General study"}`;

    let prompt = "";
    if (typeof notebook.generatedSchedule === "string") {
       prompt = `The following study plan generation resulted in malformed JSON. Please fix it and return a valid JSON object.
Original Inputs:
${originalInputs}

Malformed JSON:
${notebook.generatedSchedule}`;
    } else {
       prompt = `Please generate or regenerate the study plan for the following inputs:
${originalInputs}`;
    }

    const rawResponse = await generateContent(prompt, systemInstruction);
    const parsedData = extractJsonFromText(rawResponse);
    
    if (parsedData) {
      await db.collection("notebooks").updateOne(
        { _id: notebook._id },
        { 
          $set: { 
            generatedGuide: parsedData.learning_guide || notebook.generatedGuide,
            generatedSchedule: parsedData.schedule,
            resources: parsedData.resources || notebook.resources
          } 
        }
      );
      
      return NextResponse.json({ ok: true, schedule: parsedData.schedule, guide: parsedData.learning_guide });
    } else {
      return NextResponse.json({ ok: false, error: "Failed to repair JSON with AI. Please try again." }, { status: 500 });
    }

  } catch (err: any) {
    console.error("Repair plan error:", err);
    return NextResponse.json({ error: "Failed to repair plan" }, { status: 500 });
  }
}
