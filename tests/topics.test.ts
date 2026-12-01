import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { mergeTopicsIntoNotebook } from "../src/lib/topics.ts";

describe("InkQuest Mind Map Topic Merge", () => {
  it("merges source topics into canonical subject and remaps schedule blocks cleanly", () => {
    const result = mergeTopicsIntoNotebook(
      {
        title: "CS Finals",
        subjects: ["Graph Theory", "Trees & BFS", "Databases"],
        topicsBySubject: {
          "Graph Theory": ["Dijkstra"],
          "Trees & BFS": ["Binary Search Trees"],
        },
        generatedSchedule: {
          "2026-11-10": [
            { start_time: "09:00", end_time: "10:00", subject: "Graph Theory", task: "Study Dijkstra" },
            { start_time: "10:00", end_time: "11:00", subject: "Databases", task: "SQL Joins" },
          ],
        },
      },
      ["Graph Theory", "Trees & BFS"],
      "Algorithms & Graphs",
    );

    assert.deepEqual(result.subjects, ["Algorithms & Graphs", "Databases"]);
    assert.ok(result.topicsBySubject["Algorithms & Graphs"].includes("Dijkstra"));
    assert.ok(result.topicsBySubject["Algorithms & Graphs"].includes("Binary Search Trees"));
    assert.equal(
      typeof result.generatedSchedule === "object"
        ? result.generatedSchedule["2026-11-10"][0].subject
        : "",
      "Algorithms & Graphs",
    );
    assert.ok(result.markdown.includes("## Algorithms & Graphs"));
  });
});
