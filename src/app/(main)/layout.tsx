import { TopNavBar } from "@/components/layout/TopNavBar";
import { KeyboardShortcuts } from "@/components/KeyboardShortcuts";
import { TimerProvider } from "@/components/TimerProvider";

export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <TimerProvider>
      <div className="min-h-full flex flex-col w-full overflow-hidden">
        <TopNavBar />
        <main className="flex-1 w-full p-6 md:p-8 overflow-y-auto pb-24 md:pb-8 relative z-10">
          {children}
        </main>
        <KeyboardShortcuts />
      </div>
    </TimerProvider>
  );
}
