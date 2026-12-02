import { redirect } from "next/navigation";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { TopNavBar } from "@/components/layout/TopNavBar";
import { KeyboardShortcuts } from "@/components/KeyboardShortcuts";
import { TimerProvider } from "@/components/TimerProvider";

export default async function MainLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    redirect("/auth");
  }

  return (
    <TimerProvider>
      <div className="min-h-full flex flex-col w-full overflow-hidden">
        <TopNavBar userEmail={session.user.email || ""} userName={session.user.name || ""} />
        <main className="flex-1 w-full p-4 md:p-8 overflow-y-auto pb-24 xl:pb-8 relative z-10">
          {children}
        </main>
        <KeyboardShortcuts />
      </div>
    </TimerProvider>
  );
}
