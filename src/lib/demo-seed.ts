import clientPromise from "@/lib/db";
import { toLocalYyyyMmDd } from "@/lib/dates";
import { buildFallbackSchedule, blockCompletionKey, type NotebookRecord } from "@/lib/planner";
import type { FlashcardRecord } from "@/lib/sm2";
import type { AssignmentRecord } from "@/lib/assignments";
import type { GradeCourseRecord } from "@/lib/grades";
import type { MaterialChunkRecord, MaterialRecord } from "@/lib/materials";
import { splitTextIntoChunks } from "@/lib/materials";

function addDays(base: Date, days: number): string {
  const d = new Date(base);
  d.setDate(d.getDate() + days);
  return toLocalYyyyMmDd(d);
}

/**
 * Idempotently populates a realistic university student workspace for `userId`
 * only if the user has zero notebooks so real user data is never overwritten.
 */
export async function seedDemoWorkspace(userId: string): Promise<{ seeded: boolean }> {
  const client = await clientPromise;
  const db = client.db();

  const existingNotebooks = await db.collection<NotebookRecord>("notebooks").find({ userId }).limit(1).toArray();
  if (existingNotebooks.length > 0) {
    return { seeded: false };
  }

  const now = new Date();
  const yesterday = addDays(now, -1);
  const today = toLocalYyyyMmDd(now);
  const in6Days = addDays(now, 6);
  const in12Days = addDays(now, 12);

  // Notebook 1: CS301 Distributed Systems & Algorithms (includes 1 missed block from yesterday to showcase Adaptive Reschedule!)
  const nb1Subjects = ["Distributed Consensus", "Dynamic Programming", "Database Indexing"];
  const nb1Input = {
    title: "CS301 Mid-Sem Sprint",
    startDate: yesterday,
    endDate: in6Days,
    hoursPerDay: 3,
    offDays: ["Sun"],
    subjectDifficulties: {
      "Distributed Consensus": "hard",
      "Dynamic Programming": "hard",
      "Database Indexing": "medium",
    },
    subjectPriorities: {
      "Distributed Consensus": "high" as const,
      "Dynamic Programming": "high" as const,
      "Database Indexing": "medium" as const,
    },
    subjectExamDates: {
      "Distributed Consensus": in6Days,
      "Dynamic Programming": in6Days,
    },
    topicsBySubject: {
      "Distributed Consensus": ["Raft Leader Election", "Quorum Intersection", "Split-Brain Prevention"],
      "Dynamic Programming": ["Optimal Substructure", "Memoization vs Tabulation", "Knapsack & Edit Distance"],
      "Database Indexing": ["B+ Tree Fanout", "Write-Ahead Logging", "MVCC Snapshots"],
    },
    learningGoal: "Score 90%+ on CS301 Mid-Semester Exam",
  };

  const nb1Schedule = buildFallbackSchedule(nb1Input, nb1Subjects);
  const nb1Notes = [
    "# Week 1: Consensus & Fault Tolerance",
    "Quorum: Minimum overlapping nodes (majority N/2 + 1) needed to commit a log entry safely.",
    "Raft Leader Election: Randomized election timeouts break split votes cleanly without external coordination.",
    "WAL: Write-Ahead Logging persists state mutations sequentially before modifying B+ Tree data pages.",
    "Optimal Substructure: A problem exhibits optimal substructure when global solutions compose from optimal subproblem solutions.",
    "MVCC: Multi-Version Concurrency Control lets readers inspect consistent snapshots without blocking concurrent writers.",
  ].join("\n");

  const nb1Completed: string[] = [];
  const yBlocks = nb1Schedule[yesterday] || [];
  if (yBlocks.length > 0) {
    // Mark first block done, leave any remaining block incomplete to showcase Adaptive Reschedule!
    nb1Completed.push(blockCompletionKey(yesterday, yBlocks[0].start_time, yBlocks[0].subject));
  }

  const nb1Res = await db.collection<NotebookRecord>("notebooks").insertOne({
    userId,
    title: nb1Input.title,
    description: "Core systems & algorithms exam prep with Raft notes, SM-2 cards, and timed practice.",
    subjects: nb1Subjects,
    startDate: nb1Input.startDate,
    endDate: nb1Input.endDate,
    hoursPerDay: nb1Input.hoursPerDay,
    offDays: nb1Input.offDays,
    difficulty: nb1Input.subjectDifficulties,
    subjectPriorities: nb1Input.subjectPriorities,
    subjectExamDates: nb1Input.subjectExamDates,
    topicsBySubject: nb1Input.topicsBySubject,
    learningGoal: nb1Input.learningGoal,
    sourceNotes: nb1Notes,
    status: "active",
    generatedGuide:
      "Focus 60% of daily blocks on Distributed Consensus and Dynamic Programming ahead of the 6-day exam, pairing active-recall quizzes with Raft state-machine walkthroughs.",
    generatedSchedule: nb1Schedule,
    completedBlocks: nb1Completed,
    createdAt: new Date(now.getTime() - 86_400_000).toISOString(),
  });
  const nb1Id = nb1Res.insertedId;

  // Notebook 2: MATH204 Probability & Linear Algebra
  const nb2Subjects = ["Linear Algebra", "Probability Theory"];
  const nb2Input = {
    title: "MATH204 Exam Prep",
    startDate: today,
    endDate: in12Days,
    hoursPerDay: 2,
    offDays: ["Sat"],
    subjectDifficulties: { "Linear Algebra": "medium", "Probability Theory": "hard" },
    subjectPriorities: { "Linear Algebra": "medium" as const, "Probability Theory": "high" as const },
    subjectExamDates: { "Probability Theory": in12Days },
    topicsBySubject: {
      "Linear Algebra": ["Eigenvalues & Eigenvectors", "Singular Value Decomposition"],
      "Probability Theory": ["Bayes Theorem", "Central Limit Theorem", "Markov Chains"],
    },
    learningGoal: "Master proofs and numerical derivations",
  };
  const nb2Schedule = buildFallbackSchedule(nb2Input, nb2Subjects);
  const nb2Notes = [
    "Bayes Theorem: Relates conditional and marginal probabilities P(A|B) = P(B|A)P(A)/P(B).",
    "Eigenvalue: A scalar lambda where Av = lambda*v for a nonzero eigenvector v.",
    "Central Limit Theorem: Normalized sums of i.i.d. finite-variance variables converge to a normal distribution.",
  ].join("\n");

  const nb2Res = await db.collection<NotebookRecord>("notebooks").insertOne({
    userId,
    title: nb2Input.title,
    description: "Applied linear algebra and stochastic probability derivations.",
    subjects: nb2Subjects,
    startDate: nb2Input.startDate,
    endDate: nb2Input.endDate,
    hoursPerDay: nb2Input.hoursPerDay,
    offDays: nb2Input.offDays,
    difficulty: nb2Input.subjectDifficulties,
    subjectPriorities: nb2Input.subjectPriorities,
    subjectExamDates: nb2Input.subjectExamDates,
    topicsBySubject: nb2Input.topicsBySubject,
    learningGoal: nb2Input.learningGoal,
    sourceNotes: nb2Notes,
    status: "active",
    generatedGuide: "Alternate theorem proofs in the morning with timed probability problem sets.",
    generatedSchedule: nb2Schedule,
    completedBlocks: [],
    createdAt: now.toISOString(),
  });
  const nb2Id = nb2Res.insertedId;

  // Seed study material + chunks for Notebook 1
  const matId = `mat_demo_${nb1Id}`;
  const chunks = splitTextIntoChunks(nb1Notes, 500, 60);
  await db.collection<MaterialRecord>("studyMaterials").insertOne({
    id: matId,
    userId,
    notebookId: nb1Id,
    filename: "CS301_Week1_Consensus_Notes.md",
    mimeType: "text/markdown",
    charCount: nb1Notes.length,
    chunkCount: chunks.length,
    extractedTopics: ["Raft Leader Election", "Quorum", "WAL", "MVCC"],
    preview: nb1Notes.slice(0, 220),
    createdAt: now.toISOString(),
  });
  await db.collection<MaterialChunkRecord>("chunks").insertMany(
    chunks.map((content, chunkIndex) => ({
      id: `chk_${matId}_${chunkIndex}`,
      materialId: matId,
      userId,
      notebookId: nb1Id,
      filename: "CS301_Week1_Consensus_Notes.md",
      chunkIndex,
      content,
      createdAt: now.toISOString(),
    })),
  );

  // Seed starter flashcards (due immediately for review!)
  const demoCards: Omit<FlashcardRecord, "_id">[] = [
    {
      id: `fc_demo_1_${nb1Id}`,
      notebookId: nb1Id,
      userId,
      subject: "Distributed Consensus",
      front: "Why does Raft use randomized election timeouts?",
      back: "To break split-vote ties across candidate nodes without requiring an external central coordinator.",
      easeFactor: 2.5,
      intervalDays: 0,
      repetitions: 0,
      dueAt: now.toISOString(),
      createdAt: now.toISOString(),
    },
    {
      id: `fc_demo_2_${nb1Id}`,
      notebookId: nb1Id,
      userId,
      subject: "Database Indexing",
      front: "What invariant does Write-Ahead Logging (WAL) enforce before modifying B+ Tree pages?",
      back: "Every mutation record is flushed sequentially to durable log storage before in-memory dirty pages overwrite disk blocks.",
      easeFactor: 2.5,
      intervalDays: 0,
      repetitions: 0,
      dueAt: now.toISOString(),
      createdAt: now.toISOString(),
    },
    {
      id: `fc_demo_3_${nb1Id}`,
      notebookId: nb1Id,
      userId,
      subject: "Dynamic Programming",
      front: "Name the two properties required for Dynamic Programming to apply.",
      back: "Optimal substructure (global optimum builds from subproblem optima) and overlapping subproblems.",
      easeFactor: 2.5,
      intervalDays: 0,
      repetitions: 0,
      dueAt: now.toISOString(),
      createdAt: now.toISOString(),
    },
    {
      id: `fc_demo_4_${nb2Id}`,
      notebookId: nb2Id,
      userId,
      subject: "Probability Theory",
      front: "State Bayes' Theorem for updating belief P(A|B).",
      back: "P(A|B) = (P(B|A) * P(A)) / P(B), scaling prior P(A) by likelihood P(B|A) normalized by evidence P(B).",
      easeFactor: 2.5,
      intervalDays: 0,
      repetitions: 0,
      dueAt: now.toISOString(),
      createdAt: now.toISOString(),
    },
  ];
  await db.collection<FlashcardRecord>("flashcards").insertMany(demoCards);

  // Seed assignments & deadlines
  const demoAssignments: Omit<AssignmentRecord, "_id">[] = [
    {
      id: `asgn_1_${nb1Id}`,
      userId,
      notebookId: nb1Id,
      course: "CS301 · Distributed Systems",
      title: "Lab 3: Implement Raft Heartbeat & Log Replication",
      dueDate: addDays(now, 2),
      priority: "high",
      weightPct: 15,
      status: "in_progress",
      notes: "Verify Figure 2 term check in RequestVote RPC.",
      createdAt: now.toISOString(),
    },
    {
      id: `asgn_2_${nb2Id}`,
      userId,
      notebookId: nb2Id,
      course: "MATH204 · Probability",
      title: "Problem Set 4: Markov Chain Stationary Distributions",
      dueDate: addDays(now, 4),
      priority: "medium",
      weightPct: 10,
      status: "todo",
      notes: "Solve exercises 4.1–4.6.",
      createdAt: now.toISOString(),
    },
    {
      id: `asgn_3_${nb1Id}`,
      userId,
      notebookId: nb1Id,
      course: "CS301 · Distributed Systems",
      title: "Lab 2: B+ Tree Buffer Pool Manager",
      dueDate: addDays(now, -2),
      priority: "medium",
      weightPct: 10,
      status: "done",
      notes: "All unit tests passed.",
      createdAt: new Date(now.getTime() - 5 * 86_400_000).toISOString(),
    },
  ];
  await db.collection<AssignmentRecord>("assignments").insertMany(demoAssignments);

  // Seed course grades & weighted assessments
  const demoGrades: Omit<GradeCourseRecord, "_id">[] = [
    {
      id: `grd_cs301`,
      userId,
      notebookId: nb1Id,
      courseCode: "CS301",
      courseName: "Distributed Systems & Algorithms",
      credits: 4,
      targetPct: 90,
      assessments: [
        { id: "a1", name: "Labs 1–2", weightPct: 20, scorePct: 94 },
        { id: "a2", name: "Quiz 1", weightPct: 15, scorePct: 86 },
        { id: "a3", name: "Mid-Sem Exam", weightPct: 25, scorePct: null },
        { id: "a4", name: "Final Exam", weightPct: 40, scorePct: null },
      ],
      createdAt: now.toISOString(),
    },
    {
      id: `grd_math204`,
      userId,
      notebookId: nb2Id,
      courseCode: "MATH204",
      courseName: "Probability & Linear Algebra",
      credits: 3,
      targetPct: 87,
      assessments: [
        { id: "m1", name: "Problem Sets 1–3", weightPct: 25, scorePct: 91 },
        { id: "m2", name: "Midterm", weightPct: 30, scorePct: 84 },
        { id: "m3", name: "Final Exam", weightPct: 45, scorePct: null },
      ],
      createdAt: now.toISOString(),
    },
  ];
  await db.collection<GradeCourseRecord>("gradeCourses").insertMany(demoGrades);

  // Seed recent study events & journal for realistic Analytics heatmap
  const events = [0, 1, 2, 4, 5, 7].map((daysBack, idx) => ({
    userId,
    date: addDays(now, -daysBack),
    durationMinutes: [50, 75, 25, 50, 100, 45][idx],
    type: "focus",
    subject: idx % 2 === 0 ? "Distributed Consensus" : "Probability Theory",
  }));
  await db.collection("studyEvents").insertMany(events);
  await db.collection("pomodoroSessions").insertOne({
    userId,
    notebookId: nb1Id,
    subject: "Distributed Consensus",
    durationMinutes: 50,
    mode: "focus",
    completed: true,
    startedAt: now,
  });

  await db.collection("journalEntries").insertOne({
    userId,
    notebookId: nb1Id,
    content: "Walked through Raft log replication edge cases; need one more pass on split-vote timeout recovery.",
    moodRating: 4,
    createdAt: now,
  });

  return { seeded: true };
}
