# Study Quest

Study Quest is a study planning and focus app. Create a notebook around an exam or learning goal, turn subjects and chapters into a dated plan, then keep study sessions, notes, and progress together.

## What it does

- Build study plans from a date range, available hours, days off, subject difficulty, subject priority, exam dates, and topic lists.
- Generate a schedule and learning guide with Gemini, or use a deterministic schedule that spreads work across available days when Gemini is unavailable.
- Review the plan as a list, calendar, or raw schedule data; track persisted session completion and subject hour breakdowns; export schedules as `.ics` calendar files; regenerate or repair schedules when needed.
- Ask notebook-aware questions, browse the generated mind map, and refine its topics.
- Run focus and break timers with persistent ambient soundscapes (rain, forest, café, white/pink/brown noise), volume/mute controls, and spoken completion alerts.
- Record journal entries, mood, study sessions, streaks, and the 28-day activity view; export account data as CSV.
- Keep separate accounts and notebook data isolated in the configured database.

## Stack and storage

- Next.js 16 App Router, React 19, and TypeScript
- Local development: atomic JSON document store in `data/studyquest_db.json`
- Vercel: MongoDB Atlas via the official MongoDB Node driver
- Authentication: NextAuth credentials with JWT sessions; Google sign-in is optional
- Planning and notebook Q&A: Google GenAI; Tavily web search and YouTube recommendations are optional
- Calendar and mind maps: FullCalendar and Markmap

The local JSON store is for a single-machine development setup. Vercel functions can be restarted or run concurrently, so production reads and writes use MongoDB instead of relying on files inside the deployment. The app selects MongoDB when `MONGODB_URI` is set, and requires it on Vercel. Local JSON data is not automatically copied to the hosted database. No database connection string or service key belongs in the browser or in Git.

## Local setup

Requirements: Node.js 20.9 or newer and pnpm 11 (the repository pins its package manager version).

```bash
git clone https://github.com/theprachurya/study-quest.git
cd study-quest
pnpm install
```

Copy `.env.example` to `.env.local`, set a unique `NEXTAUTH_SECRET`, and add `GEMINI_API_KEY` for generated plans and notebook Q&A. The local JSON database works without a MongoDB account. If Gemini is not configured, plan creation uses the built-in schedule fallback.

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000). To create a production build locally, run `pnpm build`.

## Deploy to Vercel

1. Import `theprachurya/study-quest` as a Vercel project. Keep the repository root as the project root; Vercel detects Next.js and the `pnpm-lock.yaml` file.
2. Create a [MongoDB Atlas Free cluster](https://www.mongodb.com/docs/atlas/tutorial/deploy-free-tier-cluster/) and a dedicated database user with read/write access to `studyquest`. Configure Atlas network access so Vercel Functions can reach the cluster; do not use an Atlas administrator account for the app.
3. Add the environment variables below in Vercel Project Settings for the Production and Preview environments. Set `NEXTAUTH_URL` to the deployment URL for each environment and redeploy after changing variables.
4. Deploy. The app uses the Next.js Node.js runtime and does not need a custom build or output directory.

| Variable | Required | Purpose |
|---|---|---|
| `MONGODB_URI` | Yes on Vercel | Server-only Atlas connection string |
| `MONGODB_DB` | No | Database name; defaults to `studyquest` |
| `NEXTAUTH_SECRET` | Yes | Secret used to sign authentication tokens |
| `NEXTAUTH_URL` | Yes | Canonical URL for the current deployment |
| `GEMINI_API_KEY` | Optional | Generated plans, Q&A, and mind maps |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Optional pair | Google sign-in |
| `TAVILY_API_KEY` | Optional | Web search in notebook Q&A |
| `YOUTUBE_API_KEY` | Optional | Study resource recommendations |

MongoDB Atlas Free clusters are intended for small-scale development and personal projects. Review the provider's current capacity and network access limits before opening registration to a larger audience.

## Scope and limits

Study Quest is currently a notebook-centered planner with study tracking and focus tools. Subject priorities, exam dates, and chapter lists are inputs to plan generation; a dedicated assignment board, calendar editing, reminders, and multi-file course-material ingestion remain future work. The local `scripts/local-downloader/` utility is a separate opt-in tool and is not part of the Vercel deployment.

## Useful commands

```bash
pnpm dev      # development server
pnpm lint     # ESLint
pnpm test     # unit tests (node --test)
pnpm build    # production build
pnpm start    # serve the production build
```

## License

MIT. Built by [Prachurya](https://github.com/theprachurya).
