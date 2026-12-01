import type { NotebookRecord, ScheduleMap } from "@/lib/planner";

export function mergeTopicsIntoNotebook(
  notebook: Pick<NotebookRecord, "title" | "subjects" | "topicsBySubject" | "generatedSchedule">,
  sourceTopics: string[],
  targetTopic: string,
): {
  subjects: string[];
  topicsBySubject: Record<string, string[]>;
  generatedSchedule: ScheduleMap | string | undefined;
  markdown: string;
} {
  const cleanTarget = targetTopic.trim();
  const sourceSet = new Set(sourceTopics.map((t) => t.trim()).filter(Boolean));
  if (!cleanTarget || sourceSet.size < 2) {
    throw new Error("Provide at least two source topics and a target name.");
  }

  const existingSubjects = Array.isArray(notebook.subjects) ? [...notebook.subjects] : [];
  const nextSubjects: string[] = [];
  let insertedTarget = false;

  for (const s of existingSubjects) {
    if (sourceSet.has(s)) {
      if (!insertedTarget) {
        nextSubjects.push(cleanTarget);
        insertedTarget = true;
      }
    } else {
      nextSubjects.push(s);
    }
  }
  if (!nextSubjects.includes(cleanTarget)) {
    nextSubjects.push(cleanTarget);
  }
  const deduplicatedSubjects = Array.from(new Set(nextSubjects));

  const nextTopicsBySubject: Record<string, string[]> = { ...(notebook.topicsBySubject || {}) };
  const mergedSubtopics = new Set<string>(nextTopicsBySubject[cleanTarget] || []);
  for (const src of sourceSet) {
    for (const sub of nextTopicsBySubject[src] || []) {
      mergedSubtopics.add(sub);
    }
    if (src !== cleanTarget) {
      mergedSubtopics.add(src);
      delete nextTopicsBySubject[src];
    }
  }
  if (mergedSubtopics.size > 0) {
    nextTopicsBySubject[cleanTarget] = Array.from(mergedSubtopics);
  }

  let nextSchedule = notebook.generatedSchedule;
  if (nextSchedule && typeof nextSchedule === "object") {
    const updatedMap: ScheduleMap = {};
    for (const [day, blocks] of Object.entries(nextSchedule)) {
      updatedMap[day] = blocks.map((b) =>
        sourceSet.has(b.subject) ? { ...b, subject: cleanTarget } : { ...b },
      );
    }
    nextSchedule = updatedMap;
  }

  const markdown =
    `# ${notebook.title}\n\n` +
    deduplicatedSubjects
      .map((topic) => {
        const subtopics = nextTopicsBySubject[topic];
        if (subtopics && subtopics.length > 0) {
          return `## ${topic}\n${subtopics.map((item) => `- ${item}`).join("\n")}`;
        }
        return `## ${topic}\n- Foundations\n- Core Concepts\n- Practice Applications`;
      })
      .join("\n\n");

  return {
    subjects: deduplicatedSubjects,
    topicsBySubject: nextTopicsBySubject,
    generatedSchedule: nextSchedule,
    markdown,
  };
}
