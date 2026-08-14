import { cn } from "./Panel";

export function InkDivider({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "w-full h-4 bg-repeat-x",
        className
      )}
      style={{
        backgroundImage:
          "radial-gradient(circle at 10px 10px, var(--ink) 3px, transparent 4px)",
        backgroundSize: "20px 20px",
      }}
    />
  );
}
