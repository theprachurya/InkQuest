import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  blockCompletionKey,
  buildFallbackSchedule,
  computePlanAnalytics,
  extractJsonFromText,
  normalizeSchedule,
  scheduleToIcs,
} from "../src/lib/planner.ts";

describe("Study Quest Planner Engine", () => {
  const sampleInput = {
    title: "Finals Prep",
    startDate: "2026-11-02",
    endDate: "2026-11-06",
    hoursPerDay: 3,
    offDays: ["Wed"],
    subjectDifficulties: { Algorithms: "hard", Databases: "medium" },
    subjectPriorities: { Algorithms: "high" as const, Databases: "medium" as const },
    topicsBySubject: {
      Algorithms: ["Dynamic Programming", "Graph Traversal"],
      Databases: ["Indexing", "Transactions"],
    },
  };

  it("generates deterministic fallback schedules across date range while respecting off-days", () => {
    const schedule = buildFallbackSchedule(sampleInput, ["Algorithms", "Databases"]);
    assert.ok(Array.isArray(schedule["2026-11-02"]) && schedule["2026-11-02"].length > 0);
    assert.deepEqual(schedule["2026-11-04"], []); // Wednesday is an off-day
    assert.ok(Array.isArray(schedule["2026-11-06"]) && schedule["2026-11-06"].length > 0);
  });

  it("normalizes malformed times and repairs missing days", () => {
    const repaired = normalizeSchedule(
      {
        "2026-11-02": [
          { start_time: "bad", end_time: "08:00", subject: "Algorithms", task: "DP Review" },
        ],
      },
      sampleInput,
      ["Algorithms", "Databases"],
    );

    assert.equal(repaired["2026-11-02"][0]?.start_time, "09:00");
    assert.equal(repaired["2026-11-02"][0]?.end_time, "09:45");
    assert.deepEqual(repaired["2026-11-04"], []);
    assert.ok((repaired["2026-11-03"]?.length ?? 0) > 0);
  });

  it("computes completion progress and subject hours breakdown", () => {
    const schedule = buildFallbackSchedule(sampleInput, ["Algorithms", "Databases"]);
    const firstDay = schedule["2026-11-02"];
    const firstKey = blockCompletionKey("2026-11-02", firstDay[0].start_time, firstDay[0].subject);

    const analytics = computePlanAnalytics(schedule, [firstKey, "stale|09:00|Ghost"]);
    assert.equal(analytics.completedSessions, 1);
    assert.ok(analytics.totalSessions >= 4);
    assert.ok(analytics.progressPct > 0 && analytics.progressPct <= 100);
    assert.ok(analytics.totalHours > 0);
    assert.ok(analytics.subjectBreakdown.length > 0);
  });

  it("exports valid RFC 5545 iCalendar (.ics) events", () => {
    const schedule = buildFallbackSchedule(sampleInput, ["Algorithms", "Databases"]);
    const ics = scheduleToIcs("Finals, Prep; Fall", schedule, "nb-1");

    assert.ok(ics.startsWith("BEGIN:VCALENDAR\r\n"));
    assert.ok(ics.includes("X-WR-CALNAME:Finals\\, Prep\\; Fall"));
    assert.ok(ics.includes("BEGIN:VEVENT\r\n"));
    assert.ok(ics.includes("UID:plan-nb-1-20261102-0@study-quest"));
    assert.ok(ics.trimEnd().endsWith("END:VCALENDAR"));
  });

  it("extracts JSON objects wrapped in markdown fences", () => {
    const parsed = extractJsonFromText("Here is the plan:\n```json\n{\"learning_guide\": \"Ok\"}\n```");
    assert.deepEqual(parsed, { learning_guide: "Ok" });
  });
});
