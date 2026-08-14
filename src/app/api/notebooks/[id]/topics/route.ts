import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import clientPromise from "@/lib/db";
import { ObjectId } from "@/lib/db";
import { generateContent } from "@/lib/gemini";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = (session.user as any).id || session.user.email;
  const { id } = await params;

  try {
    const client = await clientPromise;
    const db = client.db();

    let query: any = { userId, _id: id };
    try {
      if (ObjectId.isValid(id)) {
        query = { userId, $or: [{ _id: id }, { _id: new ObjectId(id) }] };
      }
    } catch (e) {}

    const notebook = await db.collection("notebooks").findOne(query);
    if (!notebook) {
      return NextResponse.json({ error: "Notebook not found" }, { status: 404 });
    }

    // Fetch chunks and distinct topics for this notebook
    const chunks = await db
      .collection("chunks")
      .find({ notebookId: id })
      .project({ text: 1, topicTag: 1, locationLabel: 1 })
      .toArray();

    const distinctTopicTags = Array.from(
      new Set(
        chunks
          .map((c) => c.topicTag)
          .filter((t): t is string => Boolean(t && t.trim()))
      )
    );

    // Fall back to subjects if no distinct topic tags exist yet
    const fallbackTopics =
      distinctTopicTags.length > 0
        ? distinctTopicTags
        : notebook.subjects || ["General Concepts"];

    // Generate Dynamic Mindmap Markdown using Gemini
    let markdown = "";
    try {
      const prompt = `Generate a hierarchical study mindmap in clean Markdown format for the notebook "${notebook.title}".
Subjects/Topics: ${fallbackTopics.join(", ")}
Description: ${notebook.description || "General study"}
${notebook.generatedGuide ? `Study Guide: ${notebook.generatedGuide}` : ""}

Format strictly as Markdown outline suitable for markmap:
# ${notebook.title}
## Topic/Subject 1
- Subtopic A
- Subtopic B
## Topic/Subject 2
- Subtopic C
- Subtopic D

Keep it concise, clear, and structured. Do not include markdown code block ticks.`;

      const aiResponse = await generateContent(
        prompt,
        "You are an expert at creating structured visual mind maps in clean markdown outline syntax."
      );
      markdown = aiResponse.replace(/```markdown/g, "").replace(/```/g, "").trim();
    } catch (e) {
      console.error("AI mindmap generation error, using fallback:", e);
      markdown = `# ${notebook.title}\n\n` +
        fallbackTopics
          .map((t: string) => `## ${t}\n- Foundations\n- Core Concepts\n- Practice Applications`)
          .join("\n\n");
    }

    return NextResponse.json({
      notebookTitle: notebook.title,
      topics: fallbackTopics,
      markdown,
    });
  } catch (err: any) {
    console.error("Topics/Mindmap GET Error:", err);
    return NextResponse.json({ error: "Failed to fetch topics" }, { status: 500 });
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = (session.user as any).id || session.user.email;
  const { id } = await params;

  try {
    const { sourceTopics, targetTopic } = await req.json();

    if (!Array.isArray(sourceTopics) || !targetTopic?.trim()) {
      return NextResponse.json(
        { error: "sourceTopics array and targetTopic are required" },
        { status: 400 }
      );
    }

    const client = await clientPromise;
    const db = client.db();

    // Verify notebook ownership
    let query: any = { userId, _id: id };
    try {
      if (ObjectId.isValid(id)) {
        query = { userId, $or: [{ _id: id }, { _id: new ObjectId(id) }] };
      }
    } catch (e) {}

    const notebook = await db.collection("notebooks").findOne(query);
    if (!notebook) {
      return NextResponse.json({ error: "Notebook not found" }, { status: 404 });
    }

    // Update chunks matching sourceTopics
    const result = await db.collection("chunks").updateMany(
      {
        notebookId: id,
        topicTag: { $in: sourceTopics },
      },
      {
        $set: { topicTag: targetTopic.trim() },
      }
    );

    return NextResponse.json({
      ok: true,
      message: `Merged ${sourceTopics.length} topics into "${targetTopic}"`,
      modifiedCount: result.modifiedCount,
    });
  } catch (err: any) {
    console.error("Topics Merge POST Error:", err);
    return NextResponse.json({ error: "Failed to merge topics" }, { status: 500 });
  }
}
