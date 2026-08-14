# AGENTS.md — Build Instructions for the New Study App

> **How to use this file:** Copy it to the root of the folder you want the new app built in. Rename it per your IDE if needed: `AGENTS.md` (Claude Code, Antigravity, and most modern agentic tools now read this by convention), `CLAUDE.md` (Claude Code also reads this specifically), or `.github/copilot-instructions.md` (GitHub Copilot). The content is identical either way — this is the single source of truth for the project. The agent should **read this entire file before writing a single line of code**, and re-check it at the start of every session.

---

## 0. Folder Reality Check (read this first)

Your local layout is:

```
C:\Users\me\Desktop\Code\project-folder\
├── AI-Study-Planner\           ← cloned repo #1 (legacy, Flask)
├── Ambient-Study-Companion\    ← cloned repo #2 (legacy, Flask)
└── (new app goes here)
```

**Rule: the two cloned repos are read-only reference material.** The agent must never edit, delete, or import code directly from `AI-Study-Planner/` or `Ambient-Study-Companion/`. They exist so the agent can *mine* them for business logic, prompts, schema ideas, and UX flows (see Phase 1). The new codebase is a clean build in a **new sibling folder**, e.g.:

```
project-folder/
├── AI-Study-Planner/            ← do not touch
├── Ambient-Study-Companion/     ← do not touch
└── studybomb/                   ← NEW app lives here (rename freely)
```

If the agent needs a working name for the project before the user picks one, use **`studybomb`** as a placeholder folder/package name — it's meant to be renamed, not treated as a final brand decision.

When this new app is pushed to GitHub for Vercel deployment, it should be **its own git repo** (`project-folder/studybomb/.git`), not a subfolder commit inside either legacy repo. If the user instead wants everything in one monorepo, set Vercel's **Root Directory** project setting to `studybomb/` — either works, but pick one explicitly and note it in `PROGRESS.md`.

---

## 1. Project Snapshot

An AI-native study planner and companion. Users upload their own course material; the app grounds every generated plan, chat answer, and mind map in that material via RAG — this is the NotebookLM-style core differentiator, not an afterthought. On top of that sits a power-user productivity layer (Pomodoro, ambient sound, journaling, streaks) and a fullscreen focus mode. Every study plan is a self-contained **notebook**.

This merges two existing prototypes — a Flask study-plan generator and a Flask ambient/wellness companion — into **one** codebase, **one** database, **one** deployable app, on a **$0/month** stack, deployed to **Vercel**.

The UI is not a generic SaaS dashboard. It is loud, kinetic, and unmistakably gen-z: comic-book panel grammar (ink outlines, halftone dots, speech bubbles, onomatopoeia bursts) crossed with the punchy, high-contrast UI energy of stylish Japanese RPG menus — as a visual *language*, not as a reproduction of anyone's copyrighted characters, logos, or art. Full design direction is in **Section 5**; treat it as equally load-bearing as the functional spec.

---

## 2. Non-Negotiable Constraints

1. **$0 budget.** Every service used must have a genuinely free tier sufficient for a single-user/personal-scale product. No trials that expire, no "free for 14 days."
2. **Deployment target: Vercel.** Everything must run inside Vercel's serverless/edge model — no persistent local disk, no long-lived background processes, no Docker containers on the hosting side.
3. **No Supabase unless truly nothing else free fits** (user already has to make a new account either way, so this is really "prefer Mongo, fall back to Supabase only if a specific feature has no Mongo-compatible free path" — in practice, this instruction file finds a Mongo-only path for everything, so Supabase should not be needed).
4. **Framework is not fixed to Flask.** The app does not have to be Python/Flask at all — pick whatever stack best satisfies constraints 1–3 and the design goals. (Decision made below: Next.js.)
5. **Legacy repos are reference-only**, per Section 0.
6. **Design must not look AI-templated.** No default Tailwind indigo/violet/purple, no default gray neutral scale used as-is, no soft glassmorphism SaaS look, no generic gradient blobs, no stock system-font-only typography. This is enforced explicitly in Section 5.

---

## 3. Stack Decision & Why It Changes From the Original Brief

The original `INSTRUCTION.md` assumed a Flask + SQLite + Chroma stack (carried over from the two legacy repos). That stack **cannot run on Vercel as designed** — SQLite files, Chroma's embedded file store, and `sqlite-vec` all need a persistent local disk, which serverless functions don't have between invocations. yt-dlp + ffmpeg also assume a long-lived process with local disk, which serverless explicitly forbids. Rather than bolt Flask onto a separate always-on host (reintroducing cost/complexity), the stack below solves everything inside one free, Vercel-native architecture.

| Concern | Original brief | New decision | Why |
|---|---|---|---|
| App framework | Flask + Jinja2 (both repos) | **Next.js (App Router, TypeScript)** | One runtime, one deploy target, first-class Vercel support, and Google Stitch's MCP output (HTML/CSS/design tokens) maps directly onto React components. |
| Database | SQLite (per-repo, separate files) | **MongoDB Atlas, free M0 cluster** | SQLite needs persistent disk; serverless has none. Also unifies both legacy apps' storage into one schema (Phase 1 goal). |
| Vector store | Chroma or sqlite-vec (file-based) | **MongoDB Atlas Vector Search** (same free M0 cluster) | Both original options are file-based and incompatible with ephemeral serverless disks. Atlas gives you the document DB *and* the vector index in one free service — no second system to sync. |
| Doc extraction | PyMuPDF / python-docx / python-pptx | **Node-native: `unpdf` (PDF), `mammoth` (DOCX), a PPTX parser (e.g. `officeparser` or `node-pptx-parser`)** | Keeps the entire app on one runtime (Node), deployable as a single Vercel project — no second Python microservice to host and pay for. |
| Embeddings | Gemini embedding endpoint | **Gemini embedding endpoint (unchanged)** | Free tier is genuinely generous; keep it. Batch requests to conserve the low per-minute request quota (see Section 11). |
| Plan/Q&A generation | Gemini | **Gemini (unchanged)** | Same reasoning. |
| Ambient companion runtime | Podman/Docker container (~900MB, ffmpeg) | **Dropped — no container hosting** | Vercel doesn't host containers on the free plan; the ffmpeg dependency was only there for yt-dlp anyway (see below). |
| yt-dlp downloads | Server-side downloads, Flask subprocess | **Local-only, opt-in CLI companion tool** (not part of the hosted app) | Long-running + native binary + disk writes cannot run in a serverless function. This also sidesteps running a YouTube-ToS-adjacent feature on a public hosted product — it stays a personal local tool, exactly as the original brief already flagged as the safer scope. |
| File/blob storage | Local filesystem (`data/`, `static/uploads/`) | **Vercel Blob** (free tier) | Serverless has no writable persistent filesystem; Blob is Vercel-native and free at this scale. |
| Auth | None (single-user local apps) | **Auth.js (NextAuth) + MongoDB adapter** | Merging two local single-user tools into one hosted multi-notebook app means real accounts are now required — this is a genuine scope addition, not just a refactor (see Section 12, "Auth was implicit before"). |

**Full recommended package list:**

| Purpose | Package |
|---|---|
| Framework | `next` (App Router, TypeScript), React latest stable |
| Styling | `tailwindcss` with a fully custom theme (Section 5) — never the default palette |
| Motion | `framer-motion` (springs/bounce), `gsap` + `ScrollTrigger` (scroll-driven panel reveals), `lenis` (smooth/inertia scroll) |
| Celebration/FX | `canvas-confetti` (streak milestones), a small custom onomatopoeia-burst component (POW/ZAP text) |
| Icons | `lucide-react`, restyled as "stickers" (bordered circle behind icon), never used bare/default |
| Forms/validation | `react-hook-form` + `zod` |
| Client state | `zustand` (audio mixer, Pomodoro timer, focus-mode state) |
| Data fetching | `@tanstack/react-query` or `swr` (ingestion progress polling, notebook data) |
| Database driver | official `mongodb` Node driver with a small typed data-access layer (see note below on why not Mongoose) |
| Auth | `next-auth` (Auth.js) with `@auth/mongodb-adapter` |
| File extraction | `unpdf`, `mammoth`, `officeparser` (or `node-pptx-parser`) |
| Mind maps | `markmap-lib` + `markmap-view` (client-side, zero backend) |
| Calendar | `@fullcalendar/react` (matches the original app's calendar UX; restyle to match Section 5) |
| Package manager | `pnpm` |

**Mongoose vs. official driver:** prefer the plain `mongodb` driver with hand-written Zod-validated types over Mongoose in serverless. Mongoose's connection/model caching has known sharp edges across hot-reloading serverless invocations; the official driver's documented "cache the client on `global`" pattern is simpler and is *required* regardless of which layer you pick — see Section 11 (connection exhaustion is a real gotcha on the M0 tier's connection cap).

---

## 4. Repository & Folder Structure (target)

```
studybomb/
├── app/
│   ├── (marketing)/            # landing page, public
│   ├── (auth)/                 # sign in / sign up
│   ├── (app)/
│   │   ├── notebooks/
│   │   │   ├── page.tsx                # dashboard / list+grid of notebooks
│   │   │   └── [notebookId]/
│   │   │       ├── page.tsx            # notebook home (list/calendar/raw toggle)
│   │   │       ├── qa/page.tsx         # RAG chat
│   │   │       ├── mindmap/page.tsx
│   │   │       └── focus/page.tsx      # fullscreen focus mode
│   │   ├── pomodoro/page.tsx
│   │   ├── ambient/page.tsx
│   │   ├── journal/page.tsx
│   │   ├── streaks/page.tsx
│   │   └── settings/page.tsx
│   └── api/
│       ├── notebooks/…
│       ├── ingest/start, ingest/status/[id], ingest/continue
│       ├── qa/…
│       ├── plan/generate, plan/repair
│       ├── videos/…
│       ├── pomodoro/…, journal/…, streaks/…
│       └── auth/[...nextauth]
├── components/
│   ├── comic/                  # Panel, SpeechBubble, StickerButton, InkDivider, Halftone, OnomatopoeiaBurst
│   └── …feature components
├── lib/
│   ├── db.ts                   # cached Mongo client (global pattern)
│   ├── gemini.ts                # generation + embeddings + backoff/queue helpers
│   ├── extraction/              # pdf.ts, docx.ts, pptx.ts → unified {text, locationLabel}[]
│   ├── rag/                     # chunking, tagging, retrieval
│   └── auth.ts
├── models/                      # Zod schemas mirroring Section 6
├── styles/                      # design tokens (Section 5), globals.css
├── public/
├── scripts/
│   └── local-downloader/        # OPT-IN, NOT deployed — yt-dlp companion (Phase 5)
├── DESIGN_TOKENS.md
├── PROGRESS.md                  # agent-maintained phase checklist, see Section 13
├── .env.example
└── AGENTS.md                    # this file, copied in
```

---

## 5. Design System — "Loud Study" Direction

This is the section most likely to get flattened into generic AI-website defaults if not followed deliberately. Treat every rule here as load-bearing.

### 5.1 Visual language

Comic-book panel grammar + kinetic Japanese-RPG-menu energy, described in **generic visual terms**, not as a reproduction of any specific copyrighted franchise, character, or logo:

- Thick ink outlines (3–4px, hard-edged, never soft/blurred) around cards, buttons, and panels.
- Flat, offset "comic shadow" instead of soft box-shadow: e.g. `box-shadow: 6px 6px 0 var(--ink)` — no blur radius.
- Halftone / Ben-Day dot textures as SVG or CSS `background-image` patterns for section dividers and panel backgrounds — not photographic, not gradient mesh.
- Speech-bubble and caption-box components for callouts, tooltips, empty states, and AI chat responses.
- Onomatopoeia micro-copy for state changes ("POW!" on completing a Pomodoro, "ZAP!" on a new streak day, "INKING…" as a loading label instead of a generic spinner).
- Slightly tilted/rotated cards on hover, sticker-style badges, torn-edge or jagged-edge dividers between sections instead of plain straight `<hr>`s.
- Content laid out in **panels** — a comic-strip-like grid that reflows to a single vertical "story strip" on mobile.

### 5.2 Color — the part most likely to default badly

**Hard ban:** default Tailwind `indigo`/`violet`/`purple` as a primary or accent color, and using Tailwind's default `gray` scale untouched as the only neutral. If the agent (or Stitch) proposes a purple/indigo-led palette at any point, reject it and pick something else — this is a direct, explicit user requirement, not a style nit.

Define a **custom token set** (CSS variables, wired into `tailwind.config` — never hardcode raw Tailwind color classes for brand colors) in `DESIGN_TOKENS.md`. Starting proposal (adjust hue, keep the *structure* — one paper/ink pair, one loud primary, one contrasting secondary, one accent, one signal color):

```css
--paper: #F5F1E6;     /* warm newsprint background, not pure white */
--ink:   #141414;     /* near-black line/text */
--pow:   #FF3B30;     /* comic red — primary CTA / energy color */
--zap:   #FFCE00;     /* acid yellow — highlight / secondary */
--bam:   #2F6FED;     /* electric blue — links / info, NOT purple */
--combo: #FF2E93;     /* hot pink — rare accent, streak/celebration */
--streak:#39FF14;     /* neon green — success/streak signal */
```

Support a dark "night issue" mode by flipping `--paper`/`--ink` rather than dimming the accent colors — accents should stay loud in both modes.

### 5.3 Typography

- **Display/headline font:** a bold, expressive, condensed or variable display face — e.g. Anton, Bungee, Archivo Black, or Bricolage Grotesque (variable weight lets you animate weight on hover/scroll).
- **Body font:** a clean grotesk for actual readability — e.g. Space Grotesk or General Sans. Never let the display font leak into paragraph-length text.
- **Accent/handwritten font:** used sparingly for sticky-note-style annotations, journal entries, margin notes — e.g. Permanent Marker or Caveat.
- Load via `next/font` for zero layout shift; test `font-display` behavior since heavy display fonts are the most common cause of jank on a type-driven design.

### 5.4 Motion

- Framer Motion springs with visible overshoot (bouncy, not linear ease) for buttons, cards, modals.
- Page/section transitions as "panel wipes" or staggered panel-by-panel reveals (each card animates in slightly after the last, like turning a comic page), via GSAP ScrollTrigger or Framer Motion `staggerChildren`.
- Magnetic hover on primary buttons (button subtly follows cursor within its bounds).
- Confetti + onomatopoeia burst on meaningful milestones (streak day, Pomodoro complete, notebook finished) — not on every trivial click, or it gets exhausting fast.
- **Must respect `prefers-reduced-motion`:** keep the ink/color/type identity, drop spring overshoot, glitch flicker, and parallax for users who request reduced motion. This is both an accessibility requirement and explicitly listed as an outlier in Section 11.

### 5.5 Component vocabulary (build these once, reuse everywhere)

`Panel`, `SpeechBubble`, `StickerButton`, `StickerIcon`, `InkDivider` (jagged/torn edge), `HalftoneBackground`, `OnomatopoeiaBurst`, `ComicToast` (replaces default browser alerts/toasts everywhere, including the focus-mode exit prompt — see Section 8.5), `InkSmudgeSkeleton` (loading skeleton styled as a smudge, not a generic gray bar).

### 5.6 Accessibility inside the loud aesthetic

Loud does not mean inaccessible: maintain WCAG AA contrast for `--ink` on `--paper` and for text on any accent-colored surface (may require a slightly darker on-accent text color, not pure `--ink`), keep full keyboard navigation (carry over the original ambient-companion app's keyboard-shortcut philosophy, reskinned), provide a font-scale toggle, and label all icon-only "sticker" buttons for screen readers.

### 5.7 Google Stitch workflow (via Stitch MCP)

1. In the Stitch web app (stitch.withgoogle.com), generate/iterate screens using prompts that explicitly describe the palette and motifs from 5.1–5.3 (paste the actual hex tokens into the Stitch prompt — don't let Stitch invent its own palette).
2. Connect Stitch to the IDE via the Stitch MCP server (configured once in the IDE's MCP settings, e.g. `stitch-mcp init`).
3. Pull each screen's design (HTML/CSS/tokens, and the project's `DESIGN.md` if generated) through the MCP tools into the IDE.
4. **Never paste Stitch's raw HTML straight into production.** Reinterpret it into the project's own component vocabulary (Section 5.5) and token set (`DESIGN_TOKENS.md`) — Stitch is a rapid ideation surface, not the final style authority. If Stitch's output defaults to a generic purple/SaaS look, that's expected (it's a general-purpose tool) — override it, don't ship it.
5. Suggested one-Stitch-project-per-screen-group split: Landing/Marketing, Auth, Notebook Dashboard, Notebook Detail (list/calendar/raw), RAG Chat, Focus Mode, Pomodoro/Ambient/Journal Hub, Mind Map, Settings.

---

## 6. Data Model (MongoDB Atlas, single cluster)

Collections (write as Zod schemas in `models/`, keep Mongo flexible-schema but validate at the app boundary):

- **users** — `_id, name, email, passwordHash?, image?, oauthProvider?, createdAt, preferences: { theme, fontScale, reducedMotion, soundOn }`
- **notebooks** — `_id, userId, title, description, subjects[], startDate, endDate, hoursPerDay, offDays[], difficulty, learningGoal, status, createdAt`
- **sourceFiles** — `_id, notebookId, userId, filename, blobUrl, fileType, sizeBytes, extractionStatus(pending|processing|done|failed), pageOrSlideCount, uploadedAt`
- **chunks** — `_id, notebookId, sourceFileId, text, tokenCount, locationLabel (e.g. "p. 12" / "slide 4" / "§2.3"), topicTag, embedding (vector), createdAt` — **Atlas Vector Search index lives on `chunks.embedding`, pre-filtered by `notebookId`** (this is how "notebook = namespace" is implemented without separate collections per notebook).
- **topics** — `_id, notebookId, canonicalTag, sourceFileIds[], summary, createdAt` — powers cross-file merging and feeds the mind map.
- **scheduleItems** — `_id, notebookId, date, startTime, endTime, subject, topicTag, task, videoRecommendation?, completed`
- **qaMessages** — `_id, notebookId, userId, role(user|assistant), content, citedChunkIds[], createdAt`
- **pomodoroSessions** — `_id, userId, notebookId?, startedAt, durationMinutes, mode(focus|break), completed`
- **studyEvents** — `_id, userId, date, durationMinutes, type` — powers the streak heatmap
- **journalEntries** — `_id, userId, notebookId?, content, moodRating, createdAt`
- **ambientSounds** — `_id, name, url, category, isUserUploaded, userId?`
- **usageCounters** — `_id, userId, date, geminiCalls, embeddingCalls, youtubeUnits` — see Section 11, quota-abuse protection

---

## 7. RAG Pipeline (the core differentiator — get this right)

| Stage | Approach |
|---|---|
| Upload | Client uploads directly to **Vercel Blob** via a client-upload token (never through a serverless function body — see Section 11, the 4.5MB body limit). |
| Extraction | Node-native per format: `unpdf` for PDF (page-level, gives `locationLabel = "p. N"`), `mammoth` for DOCX (no native page concept — use paragraph/heading index as `locationLabel`, explicitly, since DOCX has no fixed pages), `officeparser`/`node-pptx-parser` for PPTX (`locationLabel = "slide N"`). Unify all three into one `{ text, locationLabel, sourceFileId }[]` shape. |
| Chunking | ~500–800 tokens, with overlap, tagged with `sourceFileId` + `locationLabel`. |
| Canonical topic tagging | LLM call per chunk (batched) assigns a canonical topic tag (e.g. `"Unit 1 – Organic Chemistry"`), stored as `chunks.topicTag`. **Then run a second pass**: collect the notebook's distinct tag list and ask the LLM to merge near-duplicate tags (e.g. "Unit 1" / "Unit 1 - Organic Chemistry" / "Ch1 Organic Chem" → one canonical tag) before writing `topics`. Per-chunk tagging alone drifts across files; the merge pass is what actually delivers the cross-file merging goal reliably. |
| Embeddings | Gemini embedding endpoint, **batched** (multiple chunk texts per call) to conserve the free tier's low per-minute request quota. |
| Vector store | **MongoDB Atlas Vector Search**, single `chunks` collection, retrieval always pre-filtered by `notebookId` (and optionally `topicTag`). |
| Retrieval-time dedupe | When multiple files cover the same topic, near-duplicate chunks can both surface for a query — apply a similarity threshold to drop near-identical chunks from the final retrieved set so answers don't repeat themselves. |
| Grounded generation | Plan generation and Q&A prompts receive retrieved chunks (with citations) per subject/topic instead of a bare subject-name string. |
| Mind maps | `topics.summary` (LLM-generated per topic) assembled into a markdown outline, rendered client-side with `markmap` — zero backend rendering needed. |

### 7.1 Async ingestion (working around serverless timeouts)

Vercel Hobby functions cap at 60s (configurable up to that ceiling; default is much lower), Pro at up to 300s+. A large PDF's full extract→chunk→tag→embed pipeline can exceed that. Pattern:

1. `POST /api/ingest/start` creates the `sourceFile` doc (`status: pending`) and returns immediately.
2. A processing function handles a **batch** of chunks, updates a progress cursor on the `sourceFile` doc, and — if work remains — triggers `/api/ingest/continue` for the next batch (self-continuation) instead of trying to finish everything in one invocation.
3. Client polls `/api/ingest/status/:id` (React Query/SWR) and shows a comic-styled progress state ("INKING PAGE 4/12…"), not a plain spinner.
4. Ingestion must be **resumable if the user closes the tab** — progress lives in MongoDB, not in browser memory.
5. If a robuster queue is wanted later, Upstash **QStash**'s free tier is a genuinely free, Vercel-friendly message queue — optional upgrade, not required for MVP.

---

## 8. Feature Modules

### 8.1 Study Plan Generation
Carry over the original app's resilient-JSON philosophy: strict-JSON prompt (`learning_guide`, `resources`, `schedule` keys), extraction of JSON from a possibly-messy LLM response, and a fallback time-block schedule if generation or extraction fails. Add a `/api/plan/repair` route reimplementing the original "Attempt to Fix JSON" button. Views: list, calendar (FullCalendar, restyled), and raw JSON — same three views as the legacy app, styled per Section 5.

### 8.2 Notebook Q&A
Chat UI styled as comic dialogue/speech bubbles. Retrieval scoped to the notebook (Section 7). Each answer shows its citations (file name + `locationLabel`). Optional "search the web too" toggle (Phase 3, optional) via a free-tier web search API (Tavily's free tier or Brave Search API's free tier both work; pick one, don't build both).

### 8.3 Video Recommendations
YouTube Data API v3 `search.list`, one query per topic. Cache results in `scheduleItems.videoRecommendation` — do not re-query on every page render; quota is 100 units/search, 10k/day.

### 8.4 Power-User Layer
Pomodoro (bouncy progress ring, local-first timer — sync only completed sessions to the server, not live ticks, to avoid needing websockets), ambient sounds (mixer UI, layer multiple loops with independent volume, bundle a small default set + allow user uploads to Vercel Blob), journaling (mood rating + entry, "diary" visual treatment), streaks (GitHub-heatmap-style, driven by `studyEvents`, computed from Pomodoro completions), wellness score (0–100 formula carried over conceptually from the legacy app: weighted focus time + hydration/break events + streak consistency), CSV export (generate client-side from already-fetched data — no server-side file writes, since serverless has no persistent disk to write them to), reminders (Notification API + Web Speech API TTS, both free/client-side), keyboard shortcuts with an in-app cheat-sheet modal.

### 8.5 Focus Mode
`requestFullscreen()` + `fullscreenchange` listener. On exit, show a **custom `ComicToast`/modal**, not a blocking native `alert()` — native alerts can't be styled and break immersion. Trigger only on the true `fullscreenchange` event (not on tab-switch/`visibilitychange`) to avoid being obnoxious. **iOS Safari gotcha:** older iOS Safari versions don't support the Fullscreen API on arbitrary elements — feature-detect `document.fullscreenEnabled` and fall back to a CSS "immersive mode" (fixed position, chrome hidden, explicit visible exit button) rather than silently failing.

### 8.6 Mind Maps
`topics.summary` → markdown outline → `markmap`, client-side, no custom graph renderer needed. Provide a **manual merge/split UI** for topic tags, since LLM tagging is imperfect and users need a way to correct it (Phase 5).

### 8.7 Cross-File Topic Merging
See Section 7's two-pass tagging approach. This is intentionally *not* pure embedding similarity (unreliable for short labels like "Unit 1") — it's LLM tagging + an explicit tag-merge pass + a manual override UI as the safety net.

### 8.8 YouTube Downloads
**Not part of the hosted Vercel app.** Ship as an opt-in local CLI in `scripts/local-downloader/` (Node or a thin Python script, agent's choice) that a user runs on their own machine: it authenticates to their own deployed notebook's API to fetch that day's video URLs, then runs yt-dlp + ffmpeg locally. Document the same ToS caveat the original brief already raised: fine for personal/local use, not something to expose on a public multi-user product.

---

## 9. Environment Variables

```
MONGODB_URI=
GEMINI_API_KEY=
YOUTUBE_API_KEY=
BLOB_READ_WRITE_TOKEN=
NEXTAUTH_SECRET=
NEXTAUTH_URL=
GOOGLE_CLIENT_ID=        # optional OAuth provider
GOOGLE_CLIENT_SECRET=    # optional
TAVILY_API_KEY=          # optional, web-augmented Q&A
```

Keep `.env.local` out of git; maintain `.env.example` with these keys (no values) so the agent and user stay in sync on what's required.

---

## 10. Phased Roadmap

Work strictly in order. Do not start a phase until the previous phase's Definition of Done is met. Maintain `PROGRESS.md` as a living checklist (Section 13).

### Phase 0 — Scaffold & Foundations
- [ ] `pnpm create next-app` (App Router, TS) inside the new folder from Section 0.
- [ ] Tailwind config wired to the custom tokens in Section 5.2 — confirm no default indigo/violet/gray anywhere in the generated globals.
- [ ] MongoDB Atlas M0 cluster created, connection tested via the cached-client pattern (Section 11).
- [ ] Vercel Blob store connected.
- [ ] Auth.js wired up (credentials + optional Google OAuth), MongoDB adapter.
- [ ] Stitch MCP connected in the IDE; generate the first landing/auth screens.
- [ ] Build base comic component primitives (Section 5.5).
- [ ] Deploy an empty-shell app to Vercel with working auth and a living style-guide page.
- **DoD:** deployed, auth works end-to-end, style guide page shows the full token/component set, no default framework styling visible anywhere.

### Phase 1 — Merge Legacy Feature Parity (no RAG yet)
- [ ] Mine `AI-Study-Planner/app.py` for the exact plan-generation prompt/fallback/JSON-repair logic; mine `Ambient-Study-Companion/app.py` for Pomodoro timing, ambient sound list, journaling fields, wellness score formula, streak logic.
- [ ] Rebuild as Next.js API routes + MongoDB models (ungrounded plan generation — bare subject strings, exactly like the original, RAG comes next phase).
- [ ] Screens: notebook dashboard, create-notebook form, notebook detail (list/calendar/raw), Pomodoro/ambient/journal hub, streak heatmap, settings.
- **DoD:** a signed-in user can create a notebook, get a (non-grounded) generated plan, view it in all three formats, run Pomodoro sessions, journal, and see their streak heatmap — full functional parity with both legacy apps, unified under one account.

### Phase 2 — RAG Core
- [ ] File upload (client-direct-to-Blob), extraction (unpdf/mammoth/officeparser), chunking, two-pass topic tagging, batched embeddings, Atlas Vector Search index.
- [ ] Async/resumable ingestion pipeline with progress UI (Section 7.1).
- [ ] Notebook Q&A chat with retrieval + citations.
- **DoD:** uploading two files with overlapping topics results in them being grouped under a shared tag; asking a question returns an answer grounded in retrieved chunks with correct file+location citations.

### Phase 3 — Grounded Generation + Video Recs
- [ ] Plan generation prompt updated to use retrieved chunks per topic instead of a bare subject string.
- [ ] YouTube Data API integration per topic, cached.
- [ ] (Optional) web-augmented Q&A toggle.
- **DoD:** a newly generated plan visibly reflects specific content from the uploaded material (spot-check against the source), not generic subject-name fluff; each topic shows relevant videos.

### Phase 4 — Power-User Polish, Streaks, Focus Mode
- [ ] Full comic-theme pass on Pomodoro/ambient/journal hub.
- [ ] Wellness score, CSV export, keyboard shortcuts + cheat-sheet modal, TTS reminders.
- [ ] Focus mode with custom exit modal + iOS fallback (Section 8.5).
- [ ] Accessibility pass: contrast, `prefers-reduced-motion`, screen-reader labels, font-scale toggle.
- **DoD:** Lighthouse accessibility ≥ 90, full keyboard navigation works, focus mode verified on Chrome/Firefox/Safari desktop with the iOS limitation documented.

### Phase 5 — Mind Maps, Downloads, Refinement, Launch Polish
- [ ] `markmap` integration + manual topic merge/split UI.
- [ ] `scripts/local-downloader/` CLI + docs (opt-in, not deployed).
- [ ] Final motion/animation pass, font-loading/layout-shift check, empty states, loading skeletons (`InkSmudgeSkeleton`), OG/SEO tags on the landing page.
- [ ] Full manual QA against the Section 11 outliers checklist.
- **DoD:** mind map renders correctly per notebook, manual tag correction works, Lighthouse performance ≥ 85 mobile, outliers checklist fully walked.

---

## 11. Master Outliers & Edge Cases Checklist

**Platform/infra**
- [ ] All uploads go client → Vercel Blob directly (never through a function body) — the 4.5MB serverless body limit makes anything else fail on real course-material files.
- [ ] No feature ever assumes a writable local filesystem persists between requests.
- [ ] Ingestion is chunked/resumable, never a single long-running call, respecting the ~60s Hobby function ceiling.
- [ ] MongoDB client is cached on `global` across invocations — cold starts opening a fresh connection per request will exhaust the M0 tier's connection cap fast.
- [ ] Gemini free-tier RPM is genuinely low (single digits to ~15 depending on model) — embedding calls are batched, tagging passes are sequential/backed-off, and the UI communicates "still working" states rather than erroring on 429s.
- [ ] YouTube quota is cached against, never re-spent per page view.
- [ ] A `usageCounters` per-user daily cap exists so one user (or bad actor) can't exhaust your personal free API keys on a public deployment.

**RAG/content**
- [ ] DOCX citations use paragraph/heading index (`locationLabel`), not a page number — DOCX has no fixed pages.
- [ ] Scanned/image-only PDFs yield no extractable text — surface an explicit "no extractable text found" state rather than a silently empty notebook.
- [ ] Per-file and per-notebook size caps are enforced and shown in the upload UI.
- [ ] Duplicate file uploads are deduped by hash before reprocessing.
- [ ] Prompts don't hardcode English — instruct the model to respond in the source material's language.
- [ ] Topic-tag drift is caught by the merge pass (Section 7) and has a manual-correction UI as the final safety net.
- [ ] An empty notebook (no files yet) shows a friendly comic "blank page" state on Q&A and mind-map screens, not a crash or blank void.
- [ ] Retrieved chunks are deduped by similarity before being shown, so near-identical content from two merged files doesn't repeat in an answer.

**Product/UX**
- [ ] Focus-mode exit prompt fires only on true `fullscreenchange`, with a documented iOS Safari fallback.
- [ ] All animation respects `prefers-reduced-motion` without losing the color/type/border identity.
- [ ] Dates/times are stored in UTC with a user timezone preference, not stored as naive local strings (a real gap in the original SQLite schema).
- [ ] Pomodoro timer is local-first; only completed sessions sync, avoiding any need for websockets/live sync infra.
- [ ] Uploaded files are validated by MIME type + magic bytes server-side before processing, with enforced size caps.
- [ ] Accounts are required for any notebook data (unlike the original single-user local tools) — this is a deliberate, documented scope change, not an oversight.

---

## 12. Auth Was Implicit Before — Now It's Explicit

Neither legacy repo had real multi-user accounts (SQLite/local-file storage assumed one user, one machine). Merging both into a shared, hosted MongoDB database means data now needs a `userId` boundary everywhere, or one user's notebooks/journal/streaks would leak into another's. Auth.js with the MongoDB adapter is therefore a **required new module**, not an optional nice-to-have layered on top later — build it in Phase 0, before any data-bearing feature.

---

## 13. Agent Working Agreement

1. Read this entire file before writing code, and re-read it at the start of every new session.
2. Legacy repos (`AI-Study-Planner/`, `Ambient-Study-Companion/`) are read-only reference — mine logic, never import code, never edit their files.
3. Work strictly phase by phase (Section 10). If blocked, surface the blocker instead of silently skipping ahead or descoping.
4. Before building any new screen, check whether a Stitch design exists for it; if not, generate one via Stitch MCP first (Section 5.7), then implement using the project's own tokens/components — never ship Stitch's raw default styling.
5. Never introduce a paid or usage-metered service without flagging it to the user first — every dependency must have a real, sufficient free tier.
6. Keep all secrets out of git; every required env var must be listed (name only, no value) in `.env.example`.
7. Maintain `PROGRESS.md` as a running phase checklist so work is resumable across sessions — check off items from Section 10 as they're genuinely done (verified against that phase's Definition of Done), not just attempted.
8. When a product decision is ambiguous, resolve it in the direction consistent with the fast/bouncy/loud comic identity and the $0/Vercel-serverless constraints, and note the assumption in `PROGRESS.md` rather than guessing silently.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
