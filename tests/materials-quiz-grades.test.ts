import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  extractKeyTermsAndTopics,
  extractTextFromBuffer,
  retrieveRelevantChunks,
  splitTextIntoChunks,
} from "../src/lib/materials.ts";
import { generateFallbackQuiz, gradeQuiz } from "../src/lib/quiz.ts";
import { computeCourseMetrics, computeSemesterGpa } from "../src/lib/grades.ts";
import {
  addOrUpdateScheduleBlock,
  buildFallbackSchedule,
  blockCompletionKey,
  deleteScheduleBlock,
  rescheduleMissedBlocks,
} from "../src/lib/planner.ts";

describe("InkQuest Materials, Quiz, Grades & Adaptive Rescheduling", () => {
  it("extracts text from TXT/MD and synthetic PDF buffers, chunks cleanly, and retrieves relevant citations", async () => {
    const md = [
      "# Week 1: Consensus",
      "Quorum: Minimum overlapping replicas required to reach consensus.",
      "Raft: Leader-based consensus algorithm with randomized election timeouts.",
      "MVCC: Multi-version concurrency control provides snapshot isolation.",
    ].join("\n\n");

    const extracted = await extractTextFromBuffer(Buffer.from(md, "utf-8"), "lecture1.md");
    assert.match(extracted, /Quorum/);

    const { topics, termPairs } = extractKeyTermsAndTopics(extracted);
    assert.ok(topics.includes("Consensus"));
    assert.ok(termPairs.some((tp) => tp.term === "Quorum"));

    const chunks = splitTextIntoChunks(extracted, 140, 20);
    assert.ok(chunks.length >= 2);

    const hits = retrieveRelevantChunks(
      "How does Raft avoid split votes?",
      chunks.map((content, chunkIndex) => ({ content, filename: "lecture1.md", chunkIndex })),
      undefined,
      2,
    );
    assert.ok(hits.length >= 1);
    assert.match(hits[0].content, /Raft/);
    assert.match(hits[0].citation, /lecture1\.md §/);

    // Minimal valid PDF extraction test
    const pdfBytes = Buffer.from(`%PDF-1.4
1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj
2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj
3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj
4 0 obj << /Length 44 >> stream
BT /F1 18 Tf 72 720 Td (Hello InkQuest PDF) Tj ET
endstream endobj
5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj
xref
0 6
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000241 00000 n 
0000000334 00000 n 
trailer << /Size 6 /Root 1 0 R >>
startxref
404
%%EOF`);
    const pdfText = await extractTextFromBuffer(pdfBytes, "syllabus.pdf");
    assert.match(pdfText, /Hello InkQuest PDF/);
  });

  it("generates and grades active-recall quizzes offline with weak-subject tracking", () => {
    const questions = generateFallbackQuiz(
      {
        _id: "nb_1",
        title: "CS301",
        subjects: ["Consensus", "Indexing"],
        topicsBySubject: { Consensus: ["Raft"], Indexing: ["B+ Tree"] },
        sourceNotes: "Quorum: Overlapping node majority required for safe commit.\nWAL: Write-Ahead Log before page mutation.",
      },
      [],
      [],
      { count: 4 },
    );

    assert.equal(questions.length, 4);
    for (const q of questions) {
      assert.ok(q.options.length >= 2);
      assert.ok(q.correctIndex >= 0 && q.correctIndex < q.options.length);
    }

    const picked = questions.map((q, idx) => (idx === 0 ? q.correctIndex : (q.correctIndex + 1) % q.options.length));
    const graded = gradeQuiz(questions, picked);
    assert.equal(graded.score, 1);
    assert.equal(graded.total, 4);
    assert.equal(graded.accuracyPct, 25);
    assert.equal(graded.missedQuestions.length, 3);
    assert.ok(graded.weakSubjects.length >= 1);
  });

  it("computes required final score and semester GPA/CGPA accurately", () => {
    const course = {
      courseName: "Algorithms",
      credits: 4,
      targetPct: 90,
      assessments: [
        { id: "1", name: "Labs", weightPct: 20, scorePct: 95 },
        { id: "2", name: "Midterm", weightPct: 30, scorePct: 80 },
        { id: "3", name: "Final", weightPct: 50, scorePct: null },
      ],
    };

    const metrics = computeCourseMetrics(course);
    assert.equal(metrics.completedWeight, 50);
    assert.equal(metrics.remainingWeight, 50);
    assert.equal(metrics.earnedWeightedPoints, 43); // 19 + 24
    assert.equal(metrics.currentStandingPct, 86);
    assert.equal(metrics.requiredOnRemainingPct, 94); // (90 - 43) / 50 * 100 = 94%
    assert.equal(metrics.isTargetReachable, true);
    assert.equal(metrics.maxPossiblePct, 93);

    const sem = computeSemesterGpa([
      course,
      {
        courseName: "Databases",
        credits: 3,
        targetPct: 90,
        assessments: [{ id: "d1", name: "Final", weightPct: 100, scorePct: 95 }],
      },
    ]);
    assert.equal(sem.totalCredits, 7);
    assert.ok(sem.gpa4 > 3.0 && sem.gpa4 <= 4.0);
    assert.ok(sem.cgpa10 > 8.0 && sem.cgpa10 <= 10.0);
  });

  it("supports adding, deleting, and adaptively rescheduling missed study blocks", () => {
    const input = {
      title: "Prep",
      startDate: "2026-11-01",
      endDate: "2026-11-04",
      hoursPerDay: 2,
      offDays: ["Wed"],
    };
    const schedule = buildFallbackSchedule(input, ["Math", "Physics"]);
    const day1 = schedule["2026-11-01"];
    assert.ok(day1.length >= 2);
    const doneKey = blockCompletionKey("2026-11-01", day1[0].start_time, day1[0].subject);

    const { schedule: repaired, movedCount } = rescheduleMissedBlocks(
      schedule,
      [doneKey],
      input,
      "2026-11-02",
    );
    assert.equal(movedCount, day1.length - 1);
    assert.equal(repaired["2026-11-01"].length, 1);

    const edited = addOrUpdateScheduleBlock(repaired, "2026-11-03", {
      start_time: "18:00",
      end_time: "19:00",
      subject: "Math",
      task: "Custom Review",
    });
    assert.ok(edited["2026-11-03"].some((b) => b.task === "Custom Review"));

    const idx = edited["2026-11-03"].findIndex((b) => b.task === "Custom Review");
    const removed = deleteScheduleBlock(edited, "2026-11-03", idx);
    assert.ok(!removed["2026-11-03"].some((b) => b.task === "Custom Review"));
  });
});
