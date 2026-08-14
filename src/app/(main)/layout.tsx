import { SideNavBar } from "@/components/layout/SideNavBar";
import { KeyboardShortcuts } from "@/components/KeyboardShortcuts";

export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-full flex flex-col md:flex-row w-full overflow-hidden">
      <SideNavBar />
      <main className="flex-1 w-full lg:ml-64 p-6 md:p-8 overflow-y-auto pb-24 md:pb-8 relative z-10">
        {children}
      </main>
      <KeyboardShortcuts />
    </div>
  );
}
