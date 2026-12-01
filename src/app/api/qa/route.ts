import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import clientPromise, { buildNotebookIdQuery } from "@/lib/db";
import { generateContent, isGeminiConfigured } from "@/lib/gemini";
import type { NotebookRecord } from "@/lib/planner";

interface QaMessageRecord {
  _id?: string;
  notebookId: string;
  userId: string;
  role: "user" | "assistant";
  content: string;
  citations?: string[];
  createdAt: Date;
}

interface TavilyResult {
  title: string;
  content: string;
}

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = session.user.id || session.user.email || "";
  const notebookId = req.nextUrl.searchParams.get("notebookId") || "";
  if (!notebookId) {
    return NextResponse.json({ error: "notebookId is required" }, { status: 400 });
  }

  try {
    const client = await clientPromise;
    const docs = await client
      .db()
      .collection<QaMessageRecord>("qaMessages")
      .find({ userId, notebookId })
      .sort({ createdAt: 1 })
      .toArray();

    return NextResponse.json({
      messages: docs.map((d, idx) => ({
        id: String(d._id || `hist_${idx}`),
        role: d.role,
        content: d.content,
        citations: d.citations || [],
      })),
    });
  } catch (err) {
    console.error("QA History GET Error:", err);
    return NextResponse.json({ error: "Failed to fetch chat history" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = session.user.id || session.user.email || "";

  try {
    const { notebookId, message, useWebSearch } = (await req.json()) as {
      notebookId?: string;
      message?: string;
      useWebSearch?: boolean;
    };

    if (!notebookId || !message) {
      return NextResponse.json({ error: "notebookId and message required" }, { status: 400 });
    }

    const client = await clientPromise;
    const db = client.db();

    await db.collection<QaMessageRecord>("qaMessages").insertOne({
      notebookId,
      userId,
      role: "user",
      content: message,
      createdAt: new Date(),
    });

    let planContext = "";
    try {
      const notebook = await db
        .collection<NotebookRecord>("notebooks")
        .findOne(buildNotebookIdQuery(userId, notebookId));
      if (notebook) {
        planContext =
          `Study Plan Title: ${notebook.title}\n` +
          `Subjects: ${Array.isArray(notebook.subjects) ? notebook.subjects.join(", ") : notebook.subjects}\n` +
          `Difficulty: ${JSON.stringify(notebook.difficulty || {})}\n` +
          `Learning Goal: ${notebook.learningGoal || "Not specified"}\n` +
          (notebook.sourceNotes ? `Student Syllabus & Notes:\n${notebook.sourceNotes.slice(0, 3000)}\n` : "") +
          `Learning Guide / Outline: ${notebook.generatedGuide || ""}`;
      }
    } catch (e) {
      console.error("Error fetching notebook context:", e);
    }

    let webContext = "";
    const citations: string[] = [];

    if (useWebSearch && process.env.TAVILY_API_KEY) {
      try {
        const tavilyRes = await fetch("https://api.tavily.com/search", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            api_key: process.env.TAVILY_API_KEY,
            query: message,
            search_depth: "basic",
            include_answer: false,
            max_results: 3,
          }),
        });
        if (tavilyRes.ok) {
          const tavilyData = (await tavilyRes.json()) as { results?: TavilyResult[] };
          const results = (tavilyData.results || [])
            .map((r) => `[Web: ${r.title}]: ${r.content}`)
            .join("\n\n");
          if (results) {
            webContext = "Web Search Context:\n" + results;
            citations.push("Web Search");
          }
        }
      } catch (e) {
        console.error("Web search error:", e);
      }
    }

    const systemInstruction = `You are an expert AI Study Mentor and academic tutor.
Help the student learn, understand concepts, solve problems, and optimize their study workflow.
Be clear, pedagogical, encouraging, and provide step-by-step explanations when suitable.

Student's Current Study Plan Information:
${planContext || "General Study Session"}

${webContext}`;

    let replyText = "";
    if (isGeminiConfigured()) {
      replyText = await generateContent(message, systemInstruction);
    } else {
      replyText =
        "Gemini API key is not configured yet. Add GEMINI_API_KEY in your environment variables to enable live AI tutor replies for your study plan.";
    }

    await db.collection<QaMessageRecord>("qaMessages").insertOne({
      notebookId,
      userId,
      role: "assistant",
      content: replyText,
      citations,
      createdAt: new Date(),
    });

    return NextResponse.json({
      reply: replyText,
      citations,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to process question";
    console.error("QA Error:", error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
