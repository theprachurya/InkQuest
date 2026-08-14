"use client";

import { useEffect, useState } from "react";
import { Panel } from "@/components/comic/Panel";

export function KeyboardShortcuts() {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Toggle shortcuts modal with '?' (Shift + /)
      if (e.key === '?' && !e.metaKey && !e.ctrlKey && e.target instanceof HTMLElement && e.target.tagName !== 'INPUT' && e.target.tagName !== 'TEXTAREA') {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      }
      
      // Close modal on Escape
      if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  if (!isOpen) return null;

  const shortcuts = [
    { key: "?", description: "Toggle this cheat sheet" },
    { key: "Esc", description: "Close modals / Exit Focus Mode" },
    { key: "Cmd + Enter", description: "Send Grimoire Chat Message" },
    { key: "Cmd + K", description: "Search Notebooks" },
    { key: "Space", description: "Toggle Pomodoro Timer" },
  ];

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <Panel color="var(--paper)" className="max-w-lg w-full relative z-[100] shadow-[12px_12px_0px_0px_#141414]">
        <button 
          onClick={() => setIsOpen(false)}
          className="absolute -top-4 -right-4 w-10 h-10 bg-pow text-white border-4 border-black-border rounded-full flex items-center justify-center font-bold text-xl hover:scale-110 transition-transform z-10 shadow-[2px_2px_0px_0px_#141414]"
        >
          X
        </button>
        
        <h2 className="font-display-xl text-3xl mb-6 uppercase -skew-x-2 text-primary border-b-4 border-black-border pb-2">
          Power User Lore
        </h2>
        
        <div className="flex flex-col gap-4">
          {shortcuts.map((shortcut, idx) => (
            <div key={idx} className="flex justify-between items-center border-b-2 border-dashed border-black-border pb-2 last:border-0">
              <span className="font-body-lg font-bold">{shortcut.description}</span>
              <span className="font-label-mono text-sm bg-surface-variant text-on-surface-variant border-2 border-black-border px-2 py-1 -skew-x-2 font-bold">
                {shortcut.key}
              </span>
            </div>
          ))}
        </div>
        
        <div className="mt-8 bg-zap p-3 border-4 border-black-border -skew-x-1">
          <p className="font-label-mono text-xs uppercase text-center font-bold text-ink">
            Master these commands to navigate the realm faster!
          </p>
        </div>
      </Panel>
    </div>
  );
}
