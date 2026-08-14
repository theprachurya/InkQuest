import { ReactNode } from "react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function Panel({
  children,
  className,
  color,
  hover = true,
}: {
  children: ReactNode;
  className?: string;
  color?: string;
  hover?: boolean;
}) {
  return (
    <div
      style={color ? { backgroundColor: color } : undefined}
      className={cn(
        "bg-surface border-4 border-black-border brutal-shadow-card flex flex-col relative group transition-transform p-6",
        hover && "hover:-translate-y-1",
        className
      )}
    >
      {children}
    </div>
  );
}
