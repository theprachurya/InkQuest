import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import clientPromise from "@/lib/db";
import { ObjectId } from "@/lib/db";
import { generateContent } from "@/lib/gemini";
import { getVectorStore } from "@/lib/vectorstore";

// Helper to extract JSON from text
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

    let contextStr = "";
    try {
      const vectorStore = await getVectorStore();
      const subjectsStr = (notebook.subjects || []).join(", ");
      
      if (subjectsStr) {
        // Retrieve chunks relevant to the subjects
        const results = await vectorStore.similaritySearch(subjectsStr, 10, {
          preFilter: { notebookId: { $eq: notebookId } }
        });
        
        if (results.length > 0) {
           contextStr = "\\nRelevant Course Material Context:\\n" + results.map(r => `[${r.metadata.locationLabel || 'Unknown'}]: ${r.pageContent}`).join("\\n\\n");
        }
      }
    } catch(e) {
      console.error("Grounded generation vector search error:", e);
    }

    const systemInstruction = `You are an expert study planner. Generate a grounded study guide and schedule based on the user's subjects AND the provided Course Material Context.
Your plan MUST reflect the provided context closely, citing concepts and chapters found in the material.
Respond ONLY with a valid JSON object matching this structure:
{
  "learning_guide": "A comprehensive paragraph summarizing the approach and referencing course materials.",
  "resources": "A list of recommended study resources or general topics based on context",
  "schedule": {
    "YYYY-MM-DD": [
      {
        "start_time": "HH:MM",
        "end_time": "HH:MM",
        "subject": "String",
        "task": "String (Be specific using course context)"
      }
    ]
  }
}`;

    const prompt = `Create a study plan for the following:
Subjects: ${(notebook.subjects || []).join(", ")}
Start Date: ${notebook.startDate}
End Date: ${notebook.endDate}
Hours per Day: ${notebook.hoursPerDay || 2}
Off Days: ${(notebook.offDays || []).join(", ") || "None"}
Difficulty Settings: ${JSON.stringify(notebook.difficulty || {})}
Goal: ${notebook.learningGoal || "General study"}
${contextStr}`;

    const rawResponse = await generateContent(prompt, systemInstruction);
    
    // Attempt to extract JSON
    const parsedData = extractJsonFromText(rawResponse);
    
    if (parsedData) {
      // Store successful JSON
      await db.collection("notebooks").updateOne(
        { _id: notebook._id },
        { 
          $set: { 
            generatedGuide: parsedData.learning_guide,
            generatedSchedule: parsedData.schedule,
            resources: parsedData.resources
          } 
        }
      );
      
      return NextResponse.json({ ok: true, schedule: parsedData.schedule, guide: parsedData.learning_guide });
    } else {
      // Failed to parse, store raw response to repair later
      await db.collection("notebooks").updateOne(
        { _id: notebook._id },
        { $set: { generatedSchedule: rawResponse } }
      );
      return NextResponse.json({ ok: false, error: "Failed to parse JSON", needsRepair: true });
    }

  } catch (err: any) {
    console.error("Generate plan error:", err);
    return NextResponse.json({ error: "Failed to generate plan" }, { status: 500 });
  }
}
