import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import clientPromise from "@/lib/db";
import { getVectorStore } from "@/lib/vectorstore";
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

    // RAG Retrieval from chunks collection
    let contextStr = "";
    let citedChunkIds: string[] = [];

    try {
      const vectorStore = await getVectorStore();
      const results = await vectorStore.similaritySearch(message, 5, {
        preFilter: { notebookId: { $eq: notebookId } },
      });

      if (results.length > 0) {
        contextStr = results
          .map((r) => `[${r.metadata.locationLabel || "Section"}]: ${r.pageContent}`)
          .join("\n\n");
        citedChunkIds = results
          .map((r) => r.metadata.locationLabel || r.metadata._id?.toString() || "")
          .filter(Boolean);
      }
    } catch (e) {
      console.error("Vector search error in QA:", e);
    }

    // Optional Web Search (Phase 3)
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
          const webContext = tavilyData.results
            .map((r: any) => `[Web: ${r.title}]: ${r.content}`)
            .join("\n\n");
          if (webContext) {
            contextStr += (contextStr ? "\n\n" : "") + "Web Search Context:\n" + webContext;
            citedChunkIds.push("Web Search");
          }
        }
      } catch (e) {
        console.error("Web search error:", e);
      }
    }

    const systemInstruction = `You are an expert AI Study Mentor. Answer the student's question accurately based primarily on the provided Notebook Grimoire Context and Web Search Context if available.
If the context does not contain the answer, say so honestly, but offer helpful general guidance.
Cite specific sources using the [location] or [Web: ...] tags when referencing facts from the context.

Context:
${contextStr || "No uploaded materials found for this notebook yet."}`;

    const replyText = await generateContent(message, systemInstruction);

    // Save Assistant Message
    await db.collection("qaMessages").insertOne({
      notebookId,
      userId,
      role: "assistant",
      content: replyText,
      citedChunkIds,
      createdAt: new Date(),
    });

    return NextResponse.json({
      reply: replyText,
      answer: replyText,
      citations: Array.from(new Set(citedChunkIds)),
    });
  } catch (error: any) {
    console.error("QA POST Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
