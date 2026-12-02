import { extractKeyTermsAndTopics } from "./materials.ts";
import type { NotebookRecord } from "./planner.ts";

export type Sm2Quality = 1 | 3 | 4 | 5;

export interface FlashcardRecord {
  _id?: string;
  id: string;
  notebookId: string;
  userId: string;
  front: string;
  back: string;
  subject: string;
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
  dueAt: string;
  lastReviewedAt?: string;
  createdAt: string;
}

/**
 * Pure SM-2 spaced-repetition scheduler.
 * Quality scale: 1 (Again/lapse), 3 (Hard), 4 (Good), 5 (Easy).
 */
export function reviewFlashcardSM2<
  T extends Pick<FlashcardRecord, "easeFactor" | "intervalDays" | "repetitions" | "dueAt" | "lastReviewedAt">,
>(card: T, quality: Sm2Quality, now: Date = new Date()): T {
  const prevEase = Number.isFinite(card.easeFactor) ? card.easeFactor : 2.5;
  const prevReps = Number.isInteger(card.repetitions) ? card.repetitions : 0;
  const prevInterval = Number.isFinite(card.intervalDays) ? card.intervalDays : 0;

  // Classic SM-2 ease update clamped at minimum 1.3
  const qDiff = 5 - quality;
  const rawEase = prevEase + (0.1 - qDiff * (0.08 + qDiff * 0.02));
  const easeFactor = Number(Math.max(1.3, rawEase).toFixed(2));

  let repetitions: number;
  let intervalDays: number;

  if (quality < 3) {
    repetitions = 0;
    intervalDays = 1;
  } else {
    repetitions = prevReps + 1;
    if (repetitions === 1) {
      intervalDays = 1;
    } else if (repetitions === 2) {
      intervalDays = 6;
    } else {
      const multiplier = quality === 3 ? easeFactor * 0.85 : quality === 5 ? easeFactor * 1.2 : easeFactor;
      intervalDays = Math.max(1, Math.round(prevInterval * multiplier));
    }
  }

  const nextDue = new Date(now.getTime() + intervalDays * 24 * 60 * 60 * 1000);

  return {
    ...card,
    easeFactor,
    repetitions,
    intervalDays,
    dueAt: nextDue.toISOString(),
    lastReviewedAt: now.toISOString(),
  };
}

export function isFlashcardDue(card: Pick<FlashcardRecord, "dueAt">, now: Date = new Date()): boolean {
  const dueMs = new Date(card.dueAt).getTime();
  return !Number.isFinite(dueMs) || dueMs <= now.getTime();
}

export function generateStarterFlashcards(
  notebook: Pick<NotebookRecord, "_id" | "title" | "subjects" | "topicsBySubject" | "sourceNotes" | "learningGoal" | "generatedGuide">,
  userId: string,
  now: Date = new Date(),
): Omit<FlashcardRecord, "_id">[] {
  const cards: Omit<FlashcardRecord, "_id">[] = [];
  const isoNow = now.toISOString();
  const nbId = String(notebook._id);

  const subjects = Array.isArray(notebook.subjects) && notebook.subjects.length > 0
    ? notebook.subjects
    : [notebook.title];

  for (const subject of subjects) {
    const subtopics = notebook.topicsBySubject?.[subject];
    if (Array.isArray(subtopics) && subtopics.length > 0) {
      for (const topic of subtopics.slice(0, 4)) {
        cards.push({
          id: `fc_${nbId}_${cards.length + 1}`,
          notebookId: nbId,
          userId,
          subject,
          front: `[${subject}] Explain "${topic}" in your own words & identify 1 key application.`,
          back: `Core topic under ${subject} (${notebook.title}). Focus on definitions, edge cases, and active problem solving for ${topic}.`,
          easeFactor: 2.5,
          intervalDays: 0,
          repetitions: 0,
          dueAt: isoNow,
          createdAt: isoNow,
        });
      }
    } else {
      cards.push({
        id: `fc_${nbId}_${cards.length + 1}`,
        notebookId: nbId,
        userId,
        subject,
        front: `What are the core first principles and common exam pitfalls in ${subject}?`,
        back: `Review foundations, primary formulas/theorems, and timed practice exercises for ${subject}.`,
        easeFactor: 2.5,
        intervalDays: 0,
        repetitions: 0,
        dueAt: isoNow,
        createdAt: isoNow,
      });
    }
  }

  // Extract concise note lines from user-provided sourceNotes or uploaded material text if supplied
  if (notebook.sourceNotes && notebook.sourceNotes.trim().length > 0) {
    const { termPairs } = extractKeyTermsAndTopics(notebook.sourceNotes);
    for (const pair of termPairs.slice(0, 8)) {
      cards.push({
        id: `fc_${nbId}_note_${cards.length + 1}`,
        notebookId: nbId,
        userId,
        subject: subjects[0],
        front: `Define or explain: ${pair.term}`,
        back: pair.definition,
        easeFactor: 2.5,
        intervalDays: 0,
        repetitions: 0,
        dueAt: isoNow,
        createdAt: isoNow,
      });
    }
  }

  return cards;
}

export function createFlashcardFromMissedQuiz(
  question: { subject: string; prompt: string; options: string[]; correctIndex: number; explanation: string },
  notebookId: string,
  userId: string,
  now: Date = new Date(),
): Omit<FlashcardRecord, "_id"> {
  const isoNow = now.toISOString();
  const answerText = question.options[question.correctIndex] || question.explanation;
  return {
    id: `fc_quiz_${notebookId}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    notebookId,
    userId,
    subject: question.subject || "General",
    front: question.prompt,
    back: `${answerText} — ${question.explanation}`.slice(0, 420),
    easeFactor: 2.3,
    intervalDays: 0,
    repetitions: 0,
    dueAt: isoNow,
    createdAt: isoNow,
  };
}

export function flashcardsToAnkiTsv(
  cards: Pick<FlashcardRecord, "front" | "back" | "subject">[],
): string {
  return cards
    .map((c) => {
      const sanitize = (v: string) => String(v || "").replace(/[\t\r\n]+/g, " ").trim();
      const tag = sanitize(c.subject).replace(/\s+/g, "_");
      return `${sanitize(c.front)}\t${sanitize(c.back)}\t${tag}`;
    })
    .join("\n");
}
