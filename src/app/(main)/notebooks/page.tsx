import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import clientPromise from "@/lib/db";
import { daysUntilDate } from "@/lib/dates";
import { computePlanAnalytics, type NotebookRecord } from "@/lib/planner";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Panel } from "@/components/comic/Panel";
import { StickerButton } from "@/components/comic/StickerButton";
import { SpeechBubble } from "@/components/comic/SpeechBubble";
import DeleteNotebookButton from "./DeleteNotebookButton";

export default async function NotebooksPage() {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    redirect("/auth");
  }

  const userId = session.user.id || session.user.email || "";
  const client = await clientPromise;
  const db = client.db();

  const notebooks = await db
    .collection<NotebookRecord>("notebooks")
    .find({ userId })
    .sort({ createdAt: -1 })
    .toArray();

  return (
    <div className="max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-8 gap-4">
        <div>
          <span className="inline-block px-2 py-1 bg-tertiary text-on-tertiary font-label-mono text-label-mono uppercase border-2 border-black-border -skew-x-2 mb-2">
            Library Hub
          </span>
          <h2 className="font-display-xl text-4xl md:text-5xl text-primary -skew-x-4 uppercase tracking-tighter">
            STUDY PLANS
          </h2>
        </div>
        <Link href="/notebooks/new">
          <button className="flex items-center gap-2 bg-pow text-white font-headline-md text-headline-md py-3 px-6 border-4 border-black-border brutal-shadow sticker-hover transition-all -skew-x-2">
            + New Study Plan
          </button>
        </Link>
      </div>

      {notebooks.length === 0 ? (
        <Panel color="var(--paper)" className="text-center py-20 flex flex-col items-center">
          <SpeechBubble tailPosition="bottom-left" color="var(--zap)">
            <h2 className="text-2xl font-bold text-[#141414]">No plans yet!</h2>
          </SpeechBubble>
          <p className="text-xl mb-8 font-body-md mt-4">
            Time to create a syllabus-backed study plan or load the sample workspace from Today.
          </p>
          <div className="flex flex-wrap gap-4 justify-center">
            <Link href="/notebooks/new">
              <StickerButton color="var(--pow)">Create Study Plan</StickerButton>
            </Link>
            <Link href="/today">
              <StickerButton color="var(--bam)">Go to Command Center</StickerButton>
            </Link>
          </div>
        </Panel>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
          {notebooks.map((nb, index) => {
            const bgColors = [
              "bg-secondary-fixed",
              "bg-tertiary-fixed",
              "bg-primary-fixed",
              "bg-surface-container-high",
            ];
            const accentStripes = [
              "radial-gradient(circle at 14px 14px, rgba(20,20,20,0.22) 2.5px, transparent 0)",
              "repeating-linear-gradient(-45deg, rgba(20,20,20,0.08) 0 10px, transparent 10px 20px)",
              "radial-gradient(circle at 18px 18px, rgba(188,0,10,0.2) 3px, transparent 0)",
              "repeating-linear-gradient(45deg, rgba(20,20,20,0.09) 0 8px, transparent 8px 16px)",
            ];
            const bgColorClass = bgColors[index % bgColors.length];
            const bgPattern = accentStripes[index % accentStripes.length];
            const analytics = computePlanAnalytics(
              nb.generatedSchedule,
              Array.isArray(nb.completedBlocks) ? nb.completedBlocks : [],
            );
            const subjectCount = Array.isArray(nb.subjects) ? nb.subjects.length : 0;
            const examCountdowns = Object.entries(nb.subjectExamDates || {})
              .map(([sub, date]) => ({ sub, days: daysUntilDate(date) }))
              .filter((e): e is { sub: string; days: number } => e.days !== null && e.days >= 0)
              .sort((a, b) => a.days - b.days);
            const nextExam = examCountdowns[0];
            const nbId = String(nb._id);

            return (
              <div
                key={nbId}
                className="bg-surface border-4 border-black-border brutal-shadow-card flex flex-col relative group transition-transform hover:-translate-y-1"
              >
                <div className={`h-28 border-b-4 border-black-border relative overflow-hidden ${bgColorClass}`}>
                  <div
                    className="w-full h-full"
                    style={{ backgroundImage: bgPattern, backgroundSize: "24px 24px" }}
                  />
                  {nextExam && (
                    <span className="absolute bottom-2 left-2 bg-zap text-[#141414] font-label-mono text-xs font-bold px-2 py-0.5 border-2 border-black-border -skew-x-2 z-10">
                      EXAM IN {nextExam.days}D ({nextExam.sub})
                    </span>
                  )}
                  <span className="absolute top-2 right-2 bg-surface text-on-surface font-label-mono text-xs font-bold px-2 py-1 border-2 border-black-border z-10">
                    {subjectCount} {subjectCount === 1 ? "SUBJECT" : "SUBJECTS"} · {nb.hoursPerDay || 2}H/DAY
                  </span>
                </div>

                <div className="p-4 flex-1 flex flex-col">
                  <h3 className="font-headline-lg text-2xl mb-1 -skew-x-2 truncate">
                    {nb.title}
                  </h3>
                  <div className="font-body-md text-sm text-on-surface-variant mb-4 line-clamp-2">
                    {nb.description || (nb.subjects || []).join(" · ")}
                  </div>

                  <div className="mt-auto space-y-3">
                    <div>
                      <div className="flex justify-between items-end mb-1">
                        <span className="font-label-mono text-xs uppercase font-bold">Progress</span>
                        <span className="font-label-mono text-xs font-bold">
                          {analytics.progressPct}% ({analytics.completedSessions}/{analytics.totalSessions})
                        </span>
                      </div>
                      <div className="h-5 w-full bg-background border-4 border-black-border">
                        <div
                          className="h-full bg-streak border-r-2 border-black-border halftone-progress"
                          style={{ width: `${analytics.progressPct}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5 font-label-mono text-[11px]">
                      <Link href={`/notebooks/${nbId}/flashcards`} className="border-2 border-black-border px-2 py-0.5 bg-surface-container hover:bg-zap hover:text-[#141414] font-bold">
                        Flashcards
                      </Link>
                      <Link href={`/notebooks/${nbId}/quiz`} className="border-2 border-black-border px-2 py-0.5 bg-surface-container hover:bg-zap hover:text-[#141414] font-bold">
                        Quiz
                      </Link>
                      <Link href={`/notebooks/${nbId}/materials`} className="border-2 border-black-border px-2 py-0.5 bg-surface-container hover:bg-zap hover:text-[#141414] font-bold">
                        Notes/PDF
                      </Link>
                      <Link href={`/notebooks/${nbId}/qa`} className="border-2 border-black-border px-2 py-0.5 bg-surface-container hover:bg-zap hover:text-[#141414] font-bold">
                        Tutor
                      </Link>
                    </div>

                    <div className="flex gap-2">
                      <Link href={`/notebooks/${nbId}`} className="flex-1">
                        <button className="w-full bg-secondary text-white font-headline-md text-headline-md py-2 border-4 border-black-border brutal-shadow sticker-hover transition-all uppercase">
                          OPEN PLAN
                        </button>
                      </Link>
                      <DeleteNotebookButton notebookId={nbId} />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
