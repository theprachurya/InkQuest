import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import clientPromise, { ObjectId } from "@/lib/db";
import { generateContent } from "@/lib/gemini";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = (session.user as any).id || session.user.email;

  try {
    const { notebookId, message, useWebSearch } = await req.json();

    if (!notebookId || !message) {
      return NextResponse.json({ error: "notebookId and message required" }, { status: 400 });
    }

    const client = await clientPromise;
    const db = client.db();

    // Save User Message
    await db.collection("qaMessages").insertOne({
      notebookId,
      userId,
      role: "user",
      content: message,
      createdAt: new Date(),
    });

    // Fetch notebook plan details for context
    let planContext = "";
    try {
      let query: any = { _id: notebookId };
      if (ObjectId.isValid(notebookId)) {
        query = { $or: [{ _id: notebookId }, { _id: new ObjectId(notebookId) }] };
      }
      const notebook = await db.collection("notebooks").findOne(query);
      if (notebook) {
        planContext = `Study Plan Title: ${notebook.title}\n` +
          `Subjects: ${Array.isArray(notebook.subjects) ? notebook.subjects.join(", ") : notebook.subjects}\n` +
          `Difficulty: ${JSON.stringify(notebook.difficulty || {})}\n` +
          `Learning Goal: ${notebook.learningGoal || "Not specified"}\n` +
          `Learning Guide / Outline: ${notebook.generatedGuide || ""}`;
      }
    } catch (e) {
      console.error("Error fetching notebook context:", e);
    }

    let webContext = "";
    let citations: string[] = [];

    // Optional Web Search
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
          const tavilyData = await tavilyRes.json();
          const results = tavilyData.results
            .map((r: any) => `[Web: ${r.title}]: ${r.content}`)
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

    const replyText = await generateContent(message, systemInstruction);

    // Save Assistant Message
    await db.collection("qaMessages").insertOne({
      notebookId,
      userId,
      role: "assistant",
      content: replyText,
      citedChunkIds: citations,
      createdAt: new Date(),
    });

    return NextResponse.json({
      reply: replyText,
      answer: replyText,
      citations: Array.from(new Set(citations)),
    });
  } catch (error: any) {
    console.error("QA POST Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
