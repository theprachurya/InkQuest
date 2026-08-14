# Project TODOs

This file tracks the implementation audit and feature completeness across all phases.

## Phase 1 — Merge Legacy Feature Parity
- [x] Add `api/plan/generate` backend endpoint (ungrounded & grounded generation with Gemini)
- [x] Rebuild fallback plan repair (`api/plan/repair`)
- [x] Integrate Pomodoro timer backend logic (`api/pomodoro` with MongoDB `pomodoroSessions`)
- [x] Integrate Streak logic and endpoints (`api/streaks` with 28-day heatmap from `studyEvents`)
- [x] Integrate Journaling endpoints (`api/journal` with `journalEntries` and mood rating)

## Phase 2 — RAG Core
- [x] Migrate to client-direct-to-Vercel-Blob uploads (`api/ingest/start` token generator)
- [x] Asynchronous extraction & chunking pipeline (`api/ingest/status/[id]` and `api/ingest/continue`)
- [x] MongoDB Atlas Vector Search integration for Q&A backend (`api/qa` with citation tags)

## Phase 3 — Grounded Generation + Video Recs
- [x] Grounded plan generation logic (Gemini API with retrieved chunks)
- [x] YouTube Data API integration for video recommendations (`api/videos`)
- [x] Web-augmented Q&A toggle and API integration (Tavily search augmentation)

## Phase 4 — Power-User Polish, Streaks, Focus Mode
- [x] Backend data tracking for Pomodoros, Journaling, and Streaks
- [x] CSV export generation (`api/export` streaming user data)
- [x] TTS voice reminders and Web Speech API integration in Pomodoro
- [x] Fullscreen focus mode with custom exit modal and comic styling
- [x] Keyboard shortcuts cheat-sheet modal (`?` key trigger)

## Phase 5 — Mind Maps, Downloads, Refinement
- [x] Dynamic LLM generation for mind map (`markmap`) markdown structures (`api/notebooks/[id]/topics`)
- [x] Real backend merging/splitting logic for topics (`POST api/notebooks/[id]/topics`)
- [x] Interactive mind map UI with notebook selector and merge modal
- [x] FullCalendar, List, and Raw JSON view modes for study plans
