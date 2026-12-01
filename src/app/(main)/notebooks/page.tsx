import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import clientPromise from "@/lib/db";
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
    redirect("/");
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
    <>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-8 gap-4">
        <div>
          <span className="inline-block px-2 py-1 bg-tertiary text-on-tertiary font-label-mono text-label-mono uppercase border-2 border-black-border -skew-x-2 mb-2">
            Library Hub
          </span>
          <h2
            className="font-display-xl text-display-xl text-on-background -skew-x-4 uppercase tracking-tighter"
            style={{ textShadow: "3px 3px 0 #bc000a" }}
          >
            STUDY PLANS
          </h2>
        </div>
        <Link href="/notebooks/new">
          <button className="flex items-center gap-2 bg-pow text-white font-headline-md text-headline-md py-3 px-6 border-4 border-black-border brutal-shadow sticker-hover transition-all -skew-x-2">
            New Notebook
          </button>
        </Link>
      </div>

      {notebooks.length === 0 ? (
        <Panel color="var(--paper)" className="text-center py-20 flex flex-col items-center">
          <SpeechBubble tailPosition="bottom-left" color="var(--combo)">
            <h2 className="text-2xl font-bold mb-2">No plans yet!</h2>
          </SpeechBubble>
          <p className="text-xl mb-8 font-body-md mt-4">Time to start a new learning adventure.</p>
          <Link href="/notebooks/new">
            <StickerButton color="var(--pow)">Get Started</StickerButton>
          </Link>
        </Panel>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
          {notebooks.map((nb, index) => {
            const bgImages = [
              "url('https://lh3.googleusercontent.com/aida-public/AB6AXuCgM_IViuWSyg_3BVxIrwy5c1SUCOT2jDwrN4qzyEuUCqHgPSJpkJbX4PsHJ1vCT2uPUEASaZmCA12fSwQoDA-9eB90hWGmE9Jys_Tqbmu_UJKVbGdtEQQ1OJ9Ymdie_QvCQygxuWdI7TaEnLo17U-W4CZRX0Ws6WyzTtkdleQ73gWsU3AJHVCaxVAAvJmy8bFi5G3lmJeRB3gWFowKhGaih_B6oEcpUSMDpchc8fYMwiq1JsPwyLzfLLbACCkBb650GJYBVioqGD4')",
              "url('https://lh3.googleusercontent.com/aida-public/AB6AXuDMXtVG_IxfucdEdayzF9fKbZ3h6K1mkji2aSMGLgBeOWAZbrGQ7r-XfBdnZBDyEg2sTYR8iAiOEWpmXg0mFwBxKZl9UbztNZ-BkJ1jQACAfsZN1pqLi8oa8YEdOUcrOlok2d7PQsTkMLtDT0PJDuAqlRCZr1IYIvW_yQDhCVOks_jyfrn1ngh9ezgkzDSsEkRwHghVlpSCWjSurEbFA1V_44YZ1yYLcg23n_8cBqOtoRM-8rP07zFKHNLx8xydkKndMxUmpoRy5tk')",
              "url('https://lh3.googleusercontent.com/aida-public/AB6AXuDYdRgwNyOJsCH1M4cqkh3RZ0sdQQ64E2VfzkXFYqlfEHSbXb-Gj60hNV6VipdbftQI69WKJBTcyiCoqhUMgbRrTfxIKLyDiFS3C5_caCmIicJYFK8EYG9S_Scr6jiUBme9P5NNbIWP6Z3j6x6LBTXrJCw6lfukGnYCQTFw0kbJ3ZCBMUTGDJTKLgI8OB4MI7P-zT-Kr4mfTmI45qeFLLAqJ6EJLjn8qH9vgGvyXnpnVVolyOLoH3LUTe-imwDP_C6rIk6Quzhq9aI')",
              "url('https://lh3.googleusercontent.com/aida-public/AB6AXuCH_e2JkeznwNK2sN3S5ixf8CpZyyGwglXiCS9WlAG3BM9na4KE-IEag7hlQHYRQoyphR4Kzwdo51VRVGOSB92n7tJihyFnvPvxPucbAGFtWhinRYQVOJH6cqoYdjREJhxvfn_h7_bK_Ylc_Ty8SjCgG1rTOriVJR_7g1geyQgnus9HDWJGcwjy9JQx_aboSwieNYsFD7jdBmXf8G8tpV7FanESUZwiGeO5LQZju7m4jmWfU1056bDgI_0IGsQX6P0yM3dUBpLH91k')",
            ];
            const bgColors = [
              "bg-secondary-fixed",
              "bg-tertiary-fixed",
              "bg-primary-fixed",
              "bg-outline-variant",
            ];
            const bgImage = bgImages[index % bgImages.length];
            const bgColorClass = bgColors[index % bgColors.length];
            const analytics = computePlanAnalytics(
              nb.generatedSchedule,
              Array.isArray(nb.completedBlocks) ? nb.completedBlocks : [],
            );
            const subjectCount = Array.isArray(nb.subjects) ? nb.subjects.length : 0;

            return (
              <div
                key={String(nb._id)}
                className="bg-surface border-4 border-black-border brutal-shadow-card flex flex-col relative group transition-transform hover:-translate-y-1"
              >
                <div className={`h-32 border-b-4 border-black-border relative overflow-hidden ${bgColorClass}`}>
                  <div
                    className="bg-cover bg-center w-full h-full mix-blend-multiply opacity-80"
                    style={{ backgroundImage: bgImage }}
                  />
                  <span className="absolute top-2 right-2 bg-white text-on-background font-label-mono text-label-mono px-2 py-1 border-2 border-black-border z-10">
                    {subjectCount} {subjectCount === 1 ? "SUBJECT" : "SUBJECTS"} · {nb.hoursPerDay || 2}H/DAY
                  </span>
                  <DeleteNotebookButton notebookId={String(nb._id)} />
                </div>
                <div className="p-4 flex-1 flex flex-col">
                  <h3 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg mb-2 -skew-x-2 truncate">
                    {nb.title}
                  </h3>
                  <div className="font-body-md text-on-surface-variant mb-6 line-clamp-2">
                    {nb.description || "No description provided."}
                  </div>
                  <div className="mt-auto">
                    <div className="flex justify-between items-end mb-1">
                      <span className="font-label-mono text-label-mono">Progress</span>
                      <span className="font-label-mono text-label-mono">
                        {analytics.progressPct}% ({analytics.completedSessions}/{analytics.totalSessions})
                      </span>
                    </div>
                    <div className="h-6 w-full bg-white border-4 border-black-border mb-4">
                      <div
                        className="h-full bg-streak border-r-4 border-black-border halftone-progress"
                        style={{ width: `${analytics.progressPct}%` }}
                      />
                    </div>
                    <Link href={`/notebooks/${String(nb._id)}`}>
                      <button className="w-full bg-secondary text-white font-headline-md text-headline-md py-2 border-4 border-black-border brutal-shadow sticker-hover transition-all uppercase">
                        OPEN
                      </button>
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
