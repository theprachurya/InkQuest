# Project Progress

## Product scope
- [x] Keep the notebook-centered study planner, focus timer, journal, streaks, Q&A, and mind map in one app.
- [x] Add per-subject priority, exam date, and topic/chapter inputs to plan generation.
- [x] Make the no-key / AI-failure fallback cover the full plan range, respect off-days, and distribute sessions using subject difficulty, priority, and exam proximity.
- [ ] Add a dedicated assignment board, editable calendar events, reminders, and course-material ingestion as separate follow-up phases.

## Storage and deployment
- [x] Preserve local JSON storage for local development.
- [x] Add MongoDB-backed persistence for hosted deployments with a globally cached client and a small connection pool.
- [x] Require MongoDB configuration on Vercel instead of silently writing to an ephemeral deployment filesystem.
- [x] Document local setup, production environment variables, and Vercel project settings.
- [ ] Create/configure the Atlas database and add secrets to Vercel; this requires account-side credentials.
- [ ] Deploy and smoke-test authentication and saved data in a live Vercel environment.

## Verification
- [x] `pnpm build` compiles and passes TypeScript checks.
- [x] `pnpm lint` passes cleanly.
- [x] `pnpm test` passes planner, analytics, normalization, and `.ics` export unit tests.
