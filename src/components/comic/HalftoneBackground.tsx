import { ReactNode } from "react";
import { cn } from "./Panel";

export function HalftoneBackground({
  children,
  className,
  dotColor = "var(--zap)",
}: {
  children?: ReactNode;
  className?: string;
  dotColor?: string;
}) {
  return (
    <div
      className={cn("w-full h-full", className)}
      style={{
        backgroundImage: `radial-gradient(${dotColor} 2px, transparent 2.5px)`,
        backgroundSize: "10px 10px",
      }}
    >
      {children}
    </div>
  );
}
