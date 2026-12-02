import crypto from "crypto";
import { extractKeyTermsAndTopics, type MaterialChunkRecord } from "./materials.ts";
import type { NotebookRecord } from "./planner.ts";
import type { FlashcardRecord } from "./sm2.ts";

export interface QuizQuestion {
  id: string;
  subject: string;
  type: "mcq" | "true_false";
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface QuizAttemptRecord {
  _id?: string;
  id: string;
  userId: string;
  notebookId: string;
  subjectFilter: string;
  difficulty: "easy" | "medium" | "hard";
  score: number;
  total: number;
  accuracyPct: number;
  questions: QuizQuestion[];
  selectedAnswers: number[];
  weakSubjects: string[];
  createdAt: string;
}

function rotateArray<T>(arr: T[], shift: number): T[] {
  if (arr.length === 0) return arr;
  const s = ((shift % arr.length) + arr.length) % arr.length;
  return [...arr.slice(s), ...arr.slice(0, s)];
}

export function generateFallbackQuiz(
  notebook: Pick<NotebookRecord, "_id" | "title" | "subjects" | "topicsBySubject" | "sourceNotes" | "generatedGuide">,
  chunks: Array<Pick<MaterialChunkRecord, "content" | "filename">> = [],
  flashcards: Array<Pick<FlashcardRecord, "front" | "back" | "subject">> = [],
  options: {
    count?: number;
    subject?: string;
    difficulty?: "easy" | "medium" | "hard";
  } = {},
): QuizQuestion[] {
  const count = Math.max(3, Math.min(12, options.count ?? 6));
  const subjects = Array.isArray(notebook.subjects) && notebook.subjects.length > 0
    ? notebook.subjects
    : [notebook.title || "General Study"];
  const targetSubject = options.subject && options.subject !== "all" ? options.subject : null;
  const activeSubjects = targetSubject ? [targetSubject] : subjects;

  const combinedText = [
    notebook.sourceNotes || "",
    ...chunks.map((c) => c.content),
  ]
    .filter(Boolean)
    .join("\n");

  const { termPairs } = extractKeyTermsAndTopics(combinedText);
  const questions: QuizQuestion[] = [];

  // 1. Build MCQs from extracted term-definition pairs
  const allDefs = termPairs.map((tp) => tp.definition);
  const defaultDistractors = [
    "A fixed constant used only to initialize user interface styling states.",
    "A deprecated legacy scheduling heuristic replaced in modern architectures.",
    "An external network protocol exclusively handling binary file compression.",
    "An unindexed temporary buffer discarded immediately after compilation.",
  ];

  termPairs.forEach((pair, idx) => {
    if (questions.length >= count) return;
    const subj = activeSubjects[idx % activeSubjects.length];
    const distractors = allDefs
      .filter((d) => d !== pair.definition)
      .slice(0, 3);
    while (distractors.length < 3) {
      distractors.push(defaultDistractors[(idx + distractors.length) % defaultDistractors.length]);
    }
    const rawOptions = [pair.definition, ...distractors];
    const rotated = rotateArray(rawOptions, idx + 1);
    const correctIndex = rotated.indexOf(pair.definition);

    questions.push({
      id: `q_term_${idx}_${crypto.randomUUID().slice(0, 6)}`,
      subject: subj,
      type: "mcq",
      prompt: `Which description accurately defines "${pair.term}"?`,
      options: rotated,
      correctIndex,
      explanation: `${pair.term}: ${pair.definition}`,
    });
  });

  // 2. Build questions from existing flashcards if needed
  const relevantCards = flashcards.filter(
    (c) => !targetSubject || c.subject.toLowerCase() === targetSubject.toLowerCase(),
  );
  relevantCards.forEach((card, idx) => {
    if (questions.length >= count) return;
    const distractors = flashcards
      .filter((other) => other.back !== card.back)
      .map((other) => other.back)
      .slice(0, 3);
    while (distractors.length < 3) {
      distractors.push(defaultDistractors[(idx + distractors.length) % defaultDistractors.length]);
    }
    const rawOptions = [card.back, ...distractors];
    const rotated = rotateArray(rawOptions, idx + 2);
    questions.push({
      id: `q_fc_${idx}_${crypto.randomUUID().slice(0, 6)}`,
      subject: card.subject || activeSubjects[0],
      type: "mcq",
      prompt: card.front,
      options: rotated,
      correctIndex: rotated.indexOf(card.back),
      explanation: `Correct answer: ${card.back}`,
    });
  });

  // 3. Build structured conceptual / True-False questions from topicsBySubject
  let topicCounter = 0;
  for (const subj of activeSubjects) {
    const topics = notebook.topicsBySubject?.[subj] || [];
    for (const topic of topics) {
      if (questions.length >= count) break;
      const isTrueStmt = topicCounter % 2 === 0;
      if (isTrueStmt) {
        questions.push({
          id: `q_top_${topicCounter}_${crypto.randomUUID().slice(0, 6)}`,
          subject: subj,
          type: "true_false",
          prompt: `True or False: Active recall and spaced practice on "${topic}" improve long-term exam retention in ${subj} better than passive re-reading.`,
          options: ["True", "False"],
          correctIndex: 0,
          explanation: `True — testing yourself on ${topic} strengthens memory retrieval pathways before exams.`,
        });
      } else {
        const otherTopics = topics.filter((t) => t !== topic);
        const promptOptions = [
          `Explain definitions, edge cases, and solve practice problems for ${topic}`,
          `Skip ${topic} entirely during spaced review`,
          `Memorize only the chapter title without practicing ${otherTopics[0] || "worked examples"}`,
          `Defer all review of ${topic} until after the final assessment`,
        ];
        const rotated = rotateArray(promptOptions, topicCounter + 1);
        questions.push({
          id: `q_top_${topicCounter}_${crypto.randomUUID().slice(0, 6)}`,
          subject: subj,
          type: "mcq",
          prompt: `What is the highest-yield study strategy for mastering "${topic}" in ${subj}?`,
          options: rotated,
          correctIndex: rotated.indexOf(promptOptions[0]),
          explanation: `Effective mastery of ${topic} combines first-principles definitions, edge cases, and active problem solving.`,
        });
      }
      topicCounter += 1;
    }
  }

  // 4. Guarantee at least `Math.min(count, 3)` clean subject questions even on brand-new minimal notebooks
  let padIdx = 0;
  while (questions.length < Math.min(count, 4)) {
    const subj = activeSubjects[padIdx % activeSubjects.length];
    const opts = [
      `Break ${subj} into timed active-recall blocks paired with practice questions`,
      `Read notes once without testing comprehension`,
      `Cram all ${subj} chapters in a single late-night session`,
      `Ignore weak topics identified in past reviews`,
    ];
    const rotated = rotateArray(opts, padIdx + 1);
    questions.push({
      id: `q_core_${padIdx}_${crypto.randomUUID().slice(0, 6)}`,
      subject: subj,
      type: "mcq",
      prompt: `For ${subj} (${notebook.title}), which study approach best prevents the forgetting curve?`,
      options: rotated,
      correctIndex: rotated.indexOf(opts[0]),
      explanation: `Spaced active recall in focused blocks outperforms single-pass cramming for ${subj}.`,
    });
    padIdx += 1;
  }

  return questions.slice(0, count);
}

export function gradeQuiz(
  questions: QuizQuestion[],
  selectedAnswers: number[],
): {
  score: number;
  total: number;
  accuracyPct: number;
  weakSubjects: string[];
  missedQuestions: QuizQuestion[];
} {
  let score = 0;
  const missedBySubject = new Map<string, number>();
  const missedQuestions: QuizQuestion[] = [];

  questions.forEach((q, idx) => {
    const picked = selectedAnswers[idx];
    if (picked === q.correctIndex) {
      score += 1;
    } else {
      missedQuestions.push(q);
      missedBySubject.set(q.subject, (missedBySubject.get(q.subject) || 0) + 1);
    }
  });

  const total = questions.length;
  const accuracyPct = total > 0 ? Math.round((score / total) * 100) : 0;
  const weakSubjects = Array.from(missedBySubject.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([s]) => s);

  return {
    score,
    total,
    accuracyPct,
    weakSubjects,
    missedQuestions,
  };
}
