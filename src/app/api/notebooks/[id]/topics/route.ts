import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import clientPromise, { buildNotebookIdQuery } from "@/lib/db";
import { generateContent, resolveGeminiConfig } from "@/lib/gemini";
import type { NotebookRecord } from "@/lib/planner";
import { mergeTopicsIntoNotebook } from "@/lib/topics";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = session.user.id || session.user.email || "";
  const { id } = await params;

  try {
    const client = await clientPromise;
    const notebook = await client
      .db()
      .collection<NotebookRecord>("notebooks")
      .findOne(buildNotebookIdQuery(userId, id));

    if (!notebook) {
      return NextResponse.json({ error: "Notebook not found" }, { status: 404 });
    }

    const topics = notebook.subjects?.length ? notebook.subjects : ["General Concepts"];

    let markdown = "";
    const aiConfig = await resolveGeminiConfig(userId);
    if (aiConfig.apiKey) {
      try {
        const prompt = `Generate a hierarchical study mindmap in clean Markdown format for the study plan "${notebook.title}".
Subjects/Topics: ${topics.join(", ")}
Subtopics: ${JSON.stringify(notebook.topicsBySubject || {})}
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
          "You are an expert at creating structured visual mind maps in clean markdown outline syntax.",
          { userId },
        );
        markdown = aiResponse.replace(/```markdown/g, "").replace(/```/g, "").trim();
      } catch (e) {
        console.error("AI mindmap generation error, using fallback:", e);
      }
    }

    if (!markdown) {
      markdown =
        `# ${notebook.title}\n\n` +
        topics
          .map((topic) => {
            const subtopics = notebook.topicsBySubject?.[topic];
            if (subtopics && subtopics.length > 0) {
              return `## ${topic}\n${subtopics.map((item) => `- ${item}`).join("\n")}`;
            }
            return `## ${topic}\n- Foundations\n- Core Concepts\n- Practice Applications`;
          })
          .join("\n\n");
    }

    return NextResponse.json({
      notebookTitle: notebook.title,
      topics,
      markdown,
    });
  } catch (err) {
    console.error("Topics/Mindmap GET Error:", err);
    return NextResponse.json({ error: "Failed to fetch topics" }, { status: 500 });
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = session.user.id || session.user.email || "";
  const { id } = await params;

  try {
    const body = (await req.json()) as {
      sourceTopics?: string[];
      targetTopic?: string;
    };

    const sourceTopics = Array.isArray(body.sourceTopics) ? body.sourceTopics : [];
    const targetTopic = String(body.targetTopic || "").trim();
    if (sourceTopics.length < 2 || !targetTopic) {
      return NextResponse.json(
        { error: "Select at least 2 topics and provide a canonical target name." },
        { status: 400 },
      );
    }

    const client = await clientPromise;
    const notebooks = client.db().collection<NotebookRecord>("notebooks");
    const notebook = await notebooks.findOne(buildNotebookIdQuery(userId, id));

    if (!notebook) {
      return NextResponse.json({ error: "Notebook not found" }, { status: 404 });
    }

    const merged = mergeTopicsIntoNotebook(notebook, sourceTopics, targetTopic);

    await notebooks.updateOne(buildNotebookIdQuery(userId, id), {
      $set: {
        subjects: merged.subjects,
        topicsBySubject: merged.topicsBySubject,
        generatedSchedule: merged.generatedSchedule,
      },
    });

    return NextResponse.json({
      ok: true,
      topics: merged.subjects,
      markdown: merged.markdown,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to merge topics";
    console.error("Topics/Mindmap POST Error:", err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
