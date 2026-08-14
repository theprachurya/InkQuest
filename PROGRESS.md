# Project Progress

This checklist reflects the implementation status as of the final pass audit.

## Phase 0 — Scaffold & Foundations
- [x] Next.js scaffold, comic design system, and style guide (`/style-guide`)
- [x] Auth.js route with credentials registration, password hashing, and Google OAuth support
- [x] MongoDB Atlas connection and schema validations (`/src/models`)

## Phase 1 — Merge Legacy Feature Parity
- [x] Plan generation (`api/plan/generate`) and fallback repair (`api/plan/repair`)
- [x] Pomodoro timer backend (`api/pomodoro`) with session logging
- [x] Journaling system (`api/journal`) with mood ratings
- [x] Streaks & consistency calculations (`api/streaks`) with 28-day activity heatmap

## Phase 2 — RAG Core
- [x] Client-direct-to-Vercel-Blob token provider (`api/ingest/start`)
- [x] Extraction & chunking background pipeline (`api/ingest/status/[id]` and `api/ingest/continue`)
- [x] MongoDB Atlas Vector Search retrieval and cited Grimoire Q&A chat (`api/qa`)

## Phase 3 — Grounded Generation + Video Recs
- [x] Grounded study plan generation with retrieved chunk context
- [x] YouTube Data API v3 integration for video lore recommendations (`api/videos`)
- [x] Web search augmentation toggle with Tavily API support

## Phase 4 — Power-User Polish, Streaks, Focus Mode
- [x] Pomodoro timer with presets (25m / 50m / 5m / 15m) and Web Speech API TTS voice alerts
- [x] Fullscreen focus mode with custom comic exit modal
- [x] CSV export of all user study data, sessions, and logs (`api/export`)
- [x] Keyboard shortcuts cheat-sheet modal (`?` key shortcut)

## Phase 5 — Mind Maps, Downloads, Refinement, Launch Polish
- [x] Dynamic Gemini-generated markmap outlines per notebook (`api/notebooks/[id]/topics`)
- [x] Real backend topic tag merging and splitting (`POST api/notebooks/[id]/topics`)
- [x] Multi-view study schedule (List view, FullCalendar interactive calendar, Raw JSON view)
- [x] Local YouTube downloader script in `scripts/local-downloader`
- [x] Responsive layout with desktop sidebar and mobile navigation bar
