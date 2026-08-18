import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import clientPromise, { ObjectId } from "@/lib/db";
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

    const topics = notebook.subjects || ["General Concepts"];

    // Generate Dynamic Mindmap Markdown using Gemini
    let markdown = "";
    try {
      const prompt = `Generate a hierarchical study mindmap in clean Markdown format for the study plan "${notebook.title}".
Subjects/Topics: ${topics.join(", ")}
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
        topics
          .map((t: string) => `## ${t}\n- Foundations\n- Core Concepts\n- Practice Applications`)
          .join("\n\n");
    }

    return NextResponse.json({
      notebookTitle: notebook.title,
      topics,
      markdown,
    });
  } catch (err: any) {
    console.error("Topics/Mindmap GET Error:", err);
    return NextResponse.json({ error: "Failed to fetch topics" }, { status: 500 });
  }
}
