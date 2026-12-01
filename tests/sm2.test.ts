import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  flashcardsToAnkiTsv,
  generateStarterFlashcards,
  isFlashcardDue,
  reviewFlashcardSM2,
} from "../src/lib/sm2.ts";
import { daysUntilDate, getLocalPastDays, toLocalYyyyMmDd } from "../src/lib/dates.ts";

describe("InkQuest SM-2 Spaced Repetition & Date Helpers", () => {
  it("progresses SM-2 intervals on successful recall and resets lapses cleanly", () => {
    const base = {
      easeFactor: 2.5,
      intervalDays: 0,
      repetitions: 0,
      dueAt: "2026-11-01T00:00:00.000Z",
    };

    const r1 = reviewFlashcardSM2(base, 4, new Date("2026-11-01T10:00:00.000Z"));
    assert.equal(r1.repetitions, 1);
    assert.equal(r1.intervalDays, 1);
    assert.equal(isFlashcardDue(r1, new Date("2026-11-01T12:00:00.000Z")), false);
    assert.equal(isFlashcardDue(r1, new Date("2026-11-02T12:00:00.000Z")), true);

    const r2 = reviewFlashcardSM2(r1, 5, new Date("2026-11-02T10:00:00.000Z"));
    assert.equal(r2.repetitions, 2);
    assert.equal(r2.intervalDays, 6);

    const lapse = reviewFlashcardSM2(r2, 1, new Date("2026-11-08T10:00:00.000Z"));
    assert.equal(lapse.repetitions, 0);
    assert.equal(lapse.intervalDays, 1);
  });

  it("extracts starter flashcards from topics and Term: Definition source notes", () => {
    const cards = generateStarterFlashcards(
      {
        _id: "nb_123",
        title: "Distributed Systems",
        subjects: ["Consensus"],
        topicsBySubject: { Consensus: ["Raft Leader Election"] },
        sourceNotes: "- Quorum: Minimum overlapping nodes required for consistency\nShort line",
      },
      "user_1",
      new Date("2026-11-01T00:00:00.000Z"),
    );

    assert.equal(cards.length, 2);
    assert.match(cards[0].front, /Raft Leader Election/);
    assert.match(cards[1].front, /Quorum/);
    assert.match(cards[1].back, /Minimum overlapping nodes/);

    const tsv = flashcardsToAnkiTsv(cards);
    const lines = tsv.split("\n");
    assert.equal(lines.length, 2);
    assert.ok(lines[0].includes("\tConsensus"));
  });

  it("formats local calendar dates and upcoming exam day countdowns deterministically", () => {
    const ref = new Date(2026, 10, 15, 23, 30, 0); // Nov 15 local time near midnight
    assert.equal(toLocalYyyyMmDd(ref), "2026-11-15");
    const grid = getLocalPastDays(7, ref);
    assert.equal(grid.length, 7);
    assert.equal(grid[6], "2026-11-15");
    assert.equal(daysUntilDate("2026-11-20", ref), 5);
  });
});
