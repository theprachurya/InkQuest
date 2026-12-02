import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import clientPromise, { buildNotebookIdQuery } from "@/lib/db";
import { generateContent, resolveGeminiConfig } from "@/lib/gemini";
import { retrieveRelevantChunks, type MaterialChunkRecord } from "@/lib/materials";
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

    const notebook = await db
      .collection<NotebookRecord>("notebooks")
      .findOne(buildNotebookIdQuery(userId, notebookId));

    const chunks = await db
      .collection<MaterialChunkRecord>("chunks")
      .find({ userId, notebookId })
      .toArray();

    const excerpts = retrieveRelevantChunks(message, chunks, notebook?.sourceNotes, 4);
    const citations: string[] = excerpts.map((e) => e.citation);

    let planContext = "";
    if (notebook) {
      planContext =
        `Study Plan Title: ${notebook.title}\n` +
        `Subjects: ${Array.isArray(notebook.subjects) ? notebook.subjects.join(", ") : notebook.subjects}\n` +
        `Topics: ${JSON.stringify(notebook.topicsBySubject || {})}\n` +
        `Difficulty: ${JSON.stringify(notebook.difficulty || {})}\n` +
        `Learning Goal: ${notebook.learningGoal || "Not specified"}\n` +
        (excerpts.length > 0
          ? `Retrieved Course Material Excerpts:\n${excerpts.map((e) => `[${e.citation}]: ${e.content}`).join("\n\n")}\n`
          : "") +
        `Learning Guide / Outline: ${notebook.generatedGuide || ""}`;
    }

    let webContext = "";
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
Cite relevant source excerpts using their [source §section] tags when applicable.
Be clear, pedagogical, encouraging, and provide step-by-step explanations.

Student's Current Study Plan & Material Context:
${planContext || "General Study Session"}

${webContext}`;

    let replyText = "";
    const aiConfig = await resolveGeminiConfig(userId);
    if (aiConfig.apiKey) {
      try {
        replyText = await generateContent(message, systemInstruction, { userId });
      } catch (err) {
        console.error("Gemini QA error, falling back to grounded offline tutor:", err);
      }
    }

    if (!replyText) {
      const subjectsStr = (notebook?.subjects || []).join(", ") || "your study plan";
      const excerptSection =
        excerpts.length > 0
          ? `\n\nMatched from your course materials & notes:\n${excerpts
              .map((e) => `• [${e.citation}] ${e.content.slice(0, 260)}${e.content.length > 260 ? "..." : ""}`)
              .join("\n")}`
          : "\n\nTip: Upload PDF/DOCX/TXT notes in the Materials & Notes tab so I can cite exact passages for every topic.";

      replyText =
        `Here is a study-grounded breakdown for "${notebook?.title || "your notebook"}" (${subjectsStr}):${excerptSection}\n\n` +
        `Next active-recall steps:\n` +
        `1. Test yourself without looking at notes using the Practice Quiz or SM-2 Flashcards tab.\n` +
        `2. To unlock live generative Gemini tutoring, add your Gemini API key in Config → Gemini AI Integration (or set GEMINI_API_KEY).`;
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

export async function DELETE(req: NextRequest) {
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
    await client.db().collection("qaMessages").deleteMany({ userId, notebookId });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("QA DELETE error:", err);
    return NextResponse.json({ error: "Failed to clear chat history" }, { status: 500 });
  }
}
