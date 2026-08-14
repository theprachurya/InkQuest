import { ReactNode } from "react";
import { cn } from "./Panel";

export function SpeechBubble({
  children,
  className,
  tailPosition = "bottom-left",
  color,
}: {
  children: ReactNode;
  className?: string;
  tailPosition?: "bottom-left" | "bottom-right" | "top-left" | "top-right";
  color?: string;
}) {
  return (
    <div className={cn("relative inline-block", className)}>
      <div 
        style={color ? { backgroundColor: color } : undefined}
        className="border-[3px] border-ink bg-paper px-4 py-3 rounded-[30px] font-bold"
      >
        {children}
      </div>
      {/* Decorative tail */}
      <div
        style={color ? { backgroundColor: color } : undefined}
        className={cn(
          "absolute w-6 h-6 border-[3px] border-ink bg-paper transform rotate-45 -z-10",
          tailPosition === "bottom-left" && "bottom-[-10px] left-6",
          tailPosition === "bottom-right" && "bottom-[-10px] right-6",
          tailPosition === "top-left" && "top-[-10px] left-6",
          tailPosition === "top-right" && "top-[-10px] right-6"
        )}
      />
    </div>
  );
}
