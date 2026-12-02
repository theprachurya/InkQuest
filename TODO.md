# Roadmap

## Completed Student Platform Milestones
- [x] Unified Today Command Center (`/today`), Demo Student launch (`/api/auth/demo`), and auth-protected dashboard routes.
- [x] Syllabus & lecture PDF/DOCX/TXT upload, chunk indexing, and grounded RAG Study Mentor citations.
- [x] Practice Quiz generator, scorer, attempt analytics, and missed-question flashcard synthesis.
- [x] Assignments Board (`/assignments`), Weighted Grade/GPA Predictor (`/grades`), and Adaptive Missed-Block Rescheduling.
- [x] Unified `clientPromise` MongoDB/LocalDB persistence, per-user AI rate limiting, and BYOK Gemini key support in `/settings`.

## External / Deployment Follow-ups (Requires User Credentials)
- [ ] Set `MONGODB_URI`, `NEXTAUTH_SECRET`, `NEXTAUTH_URL`, and optional `GEMINI_API_KEY` in Vercel project settings.
- [ ] Run live smoke checks against a deployed MongoDB Atlas cluster and live Google Gemini API responses.
