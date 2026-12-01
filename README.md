# InkQuest ⚡

**InkQuest** is a kinetic, comic-styled AI study planner, active-recall flashcard studio, and deep-focus workspace. Create a study notebook around upcoming exam dates, synthesize subjects and syllabus notes into a dated plan, visualize concept hierarchies on interactive Markmap graphs, and lock concepts into long-term memory with SM-2 spaced repetition.

---

## ✨ What It Does

- **Adaptive AI & Deterministic Study Scheduling**: Build structured multi-subject study plans across date ranges, daily study budgets, off-days, subject priorities, difficulty tiers, exam dates, and optional **Syllabus / Source Notes Context**. Automatically integrates with Google Gemini or falls back to a deterministic topic-aware balancer.
- **SM-2 Spaced Repetition Flashcards (`/notebooks/[id]/flashcards`)**: Auto-synthesizes active-recall decks from your notebook topics and notes (with custom card creation, keyboard shortcuts `Space` / `1`–`4`, ease/interval scheduling, and **1-click Anki `.tsv` export**).
- **Persistent AI Study Mentor (`/notebooks/[id]/qa`)**: Notebook-aware & notes-grounded Q&A tutor with persistent conversation history (`GET`/`POST /api/qa`), optional Tavily web augmentation, and `Cmd/Ctrl + Enter` dispatch.
- **Interactive Knowledge Mind Maps (`/mindmap`)**: Dynamic Markmap graph visualization paired with persistent multi-topic canonical merging (`POST /api/notebooks/[id]/topics`) that updates both concept graphs and scheduled blocks.
- **Deep Focus Timer & Procedural Soundscapes (`/pomodoro`)**: Drift-free Pomodoro countdown engine with StrictMode-safe logging, ambient rain/forest/café/noise synthesis, spoken alerts, and global `Space` playback toggle.
- **Exam Countdowns, Calendar Export & Local Analytics (`/notebooks`, `/streaks`)**: Live exam countdown badges, `.ics` iCalendar exports, mood journaling, local-calendar-accurate 28-day consistency heatmap, and CSV data portability.
- **Global Command Shortcuts**: `Cmd/Ctrl + K` Quick Notebook Jump, `?` Cheat Sheet, `Esc` Modal Dismiss, `Space` Focus/Flip, `Cmd/Ctrl + Enter` Mentor Send.

---

## 🛠 Stack & Storage

- **Framework**: Next.js 16 App Router, React 19, TypeScript 5, Tailwind CSS v4
- **Local Development Store**: Atomic JSON store (`data/studyquest_db.json`) — zero cloud DB required locally
- **Production Database**: MongoDB Atlas (`MONGODB_URI`) with NextAuth JWT authentication
- **AI & Search**: Google GenAI (`@google/genai`), optional Tavily Web Search & YouTube APIs
- **Visualizations**: FullCalendar (`@fullcalendar/react`) & Markmap (`markmap-lib` / `markmap-view`)

---

## 🚀 Local Setup & Verification

```bash
git clone https://github.com/theprachurya/InkQuest.git
cd InkQuest
npm install   # or pnpm install
```

Copy `.env.example` to `.env.local`, set `NEXTAUTH_SECRET`, and optionally set `GEMINI_API_KEY` and `MONGODB_URI`.

```bash
npm run dev    # development server on http://localhost:3000
npm test       # unit tests (SM-2 scheduler, topic merge, planner, .ics)
npm run lint   # ESLint check
npm run build  # production Next.js build
```

---

## 📄 License

MIT. Built by [Prachurya](https://github.com/theprachurya).
