# InkQuest ⚡

**InkQuest** is an all-in-one, kinetic comic-styled **Student Operating System & AI Study Platform**. Manage daily study blocks from your **Student Command Center (`/today`)**, extract schedules straight from **PDF / DOCX syllabi**, ingest course handouts with **citation-backed RAG Mentor Q&A**, take **Practice Quizzes**, master concepts with **SM-2 Spaced Repetition Flashcards**, track **Assignments & Deadlines**, forecast final scores in the **GPA & Grade Predictor**, and run subject-linked **Deep Focus Pomodoro** sessions.

Designed to work **100% out-of-the-box locally or offline** (via deterministic planners, extractors, and atomic JSON storage) and scale cleanly to **MongoDB Atlas + Google Gemini** (either shared server key with daily rate limits or student **BYOK** personal API key in Configuration).

---

## ✨ Core Student Features

- **1-Click Try Live Student Demo (`/`, `/today`)**: Launch an isolated seeded student workspace (`CS301 Operating Systems` + `MATH204 Linear Algebra & Probability`, lecture notes, due flashcards, tasks, GPA courses, missed block ready for adaptive rescheduling, and streak stats) in one click.
- **Today Command Center (`/today`)**: Unified daily queue showing today's scheduled sessions with completion toggles, SM-2 cards due now, urgent assignments due soon, active study streak, daily focus progress, and missed-block alerts.
- **Syllabus-Aware Study Planner (`/notebooks/new`, `/notebooks/[id]`)**:
  - Upload a syllabus **PDF, `.docx`, `.md`, or `.txt`** to pre-populate course subjects, topics, and exam dates automatically.
  - Combines Google Gemini or a deterministic priority/difficulty/exam balancer to schedule balanced blocks across date ranges while respecting off-days.
  - Interactive list + FullCalendar timetable, **Add / Delete Session**, **⚡ Adaptive Reschedule Missed** blocks forward into upcoming days, and **RFC 5545 `.ics` export** (including exams and linked assignment due dates).
- **Course Materials & RAG Search Index (`/notebooks/[id]/materials`)**: Upload `.pdf` (`pdf-parse`), `.docx` (`mammoth`), `.md`/`.txt`, or pasted lecture notes; automatically chunks content into searchable passages and extracts topics.
- **Notes-Grounded AI Study Mentor (`/notebooks/[id]/qa`)**: Persistent Q&A tutor with chunk-level `[filename §chunk]` source citations, starter prompts, optional Tavily web search toggle, and clear-history controls.
- **Practice Quiz Studio (`/notebooks/[id]/quiz`)**: Generates multiple-choice & true/false quizzes from your course materials/notes/topics (via Gemini or deterministic distractor builder), grades with explanations, tracks attempt history, and sends missed questions straight into your **SM-2 Flashcard Deck**.
- **SM-2 Spaced Repetition Flashcards (`/notebooks/[id]/flashcards`)**: Active-recall studio with **Sync from Notes**, keyboard shortcuts (`Space` flip, `1`–`4` rating), SM-2 interval scheduling, and **1-click Anki `.tsv` export**.
- **Assignments & Deadlines Board (`/assignments`)**: Kanban / priority board (`To Do`, `In Progress`, `Done`) with notebook course linking, overdue indicators, and priority tags.
- **GPA & Weighted Grade Predictor (`/grades`)**: Track graded components per course, compute current average, calculate the **exact score required on remaining coursework** to reach your target grade, and view overall GPA on **4.0 and 10.0 CGPA scales**.
- **Knowledge Mind Maps (`/mindmap`)**: Dynamic Markmap visualization backed by persistent topic merging (`POST /api/notebooks/[id]/topics`) that updates both concept maps and scheduled sessions.
- **Deep Focus Timer & Analytics (`/pomodoro`, `/journal`, `/streaks`)**: Drift-free Pomodoro linked to notebooks/subjects, procedural Web Audio ambient soundscapes, mood reflection logs, local-calendar streak analytics, per-subject hours breakdown, quiz accuracy metrics, and **CSV + JSON workspace backup export**.
- **BYOK Gemini & Server Quota (`/settings`)**: Works cleanly with zero keys; optionally configure server `GEMINI_API_KEY` (protected by a 40 calls/day quota per user) or store a personal **Bring-Your-Own-Key** Gemini API key with live connection testing.

---

## 🛠 Architecture & Stack

- **Framework**: Next.js 16 (App Router), React 19, TypeScript 5, Tailwind CSS v4 (with `.dark` midnight ink theme toggle)
- **Persistence**: Unified `CollectionLike` repository (`src/lib/db.ts`) supporting atomic JSON file persistence (`data/studyquest_db.json`) locally and **MongoDB Atlas** (`MONGODB_URI`) in production (`VERCEL=1` guards against ephemeral local disk usage)
- **Auth**: NextAuth Credentials + Google OAuth (`@nextauth/credentials`, bcryptjs password hashing)
- **Document & AI Pipeline**: `pdf-parse`, `mammoth`, `@google/genai`, deterministic RAG chunk retriever, SM-2 scheduler, FullCalendar, Markmap

---

## 🚀 Local Setup & Verification

```bash
git clone https://github.com/theprachurya/InkQuest.git
cd InkQuest
npm install
```

Optionally copy `.env.example` to `.env.local` and set `MONGODB_URI`, `NEXTAUTH_SECRET`, and `GEMINI_API_KEY` (for local evaluation, **all environment variables are optional** — InkQuest runs out-of-the-box with local auth secret fallback, local JSON storage, and offline study engines).

```bash
npm run dev    # start development server on http://localhost:3000
npm test       # unit tests (LocalDB/Mongo guards, PDF/MD chunking, quiz engine, grades, planner, SM-2)
npm run lint   # ESLint check
npm run build  # production Next.js build
npm start      # run production server on http://localhost:3000
```

---

## 📄 License

MIT. Built by [Prachurya](https://github.com/theprachurya).
