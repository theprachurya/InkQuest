# Roadmap

## Planner depth
- [x] Capture per-subject difficulty, priority, exam date, and optional topics/chapters.
- [x] Feed the complete subject context into plan generation.
- [x] Provide a realistic multi-day fallback schedule when Gemini is not configured or returns unusable output.
- [ ] Track completion at the individual study-session and topic level.
- [ ] Add assignment tasks with due dates, status, and notebook association.
- [ ] Support calendar rescheduling and adaptive repair based on completed and missed work.

## Hosted readiness
- [x] Keep local JSON persistence available for single-machine development.
- [x] Use a cached MongoDB driver connection for Vercel persistence.
- [x] Fail with an actionable configuration error if Vercel is missing `MONGODB_URI`.
- [x] Document required and optional environment variables and the Vercel setup path.
- [ ] Configure Atlas and Vercel environment variables, then verify sign-in and persisted data on a live deployment.
- [ ] Add rate limits/usage caps before opening public registration for AI-backed routes.
