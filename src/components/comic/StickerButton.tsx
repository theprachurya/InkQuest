import { ReactNode, ButtonHTMLAttributes } from "react";
import { cn } from "./Panel";

export function StickerButton({
  children,
  onClick,
  className,
  color = "var(--pow)",
  type = "button",
  disabled,
}: {
  children: ReactNode;
  onClick?: () => void;
  className?: string;
  color?: string;
  type?: "button" | "submit" | "reset";
  disabled?: boolean;
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      style={{ backgroundColor: color }}
      className={cn(
        "flex justify-center items-center gap-2 font-headline-md text-headline-md text-white py-3 px-6 border-4 border-black-border brutal-shadow sticker-hover transition-all -skew-x-2",
        disabled && "opacity-50 cursor-not-allowed",
        className
      )}
    >
      {children}
    </button>
  );
}
