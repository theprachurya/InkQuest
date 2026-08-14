"use client";

import { motion } from "framer-motion";
import { cn } from "./Panel";

export function OnomatopoeiaBurst({
  text,
  className,
  color = "var(--pow)",
}: {
  text: string;
  className?: string;
  color?: string;
}) {
  return (
    <motion.div
      initial={{ scale: 0, rotate: -20 }}
      animate={{ scale: 1, rotate: 10 }}
      transition={{
        type: "spring",
        stiffness: 400,
        damping: 10,
      }}
      className={cn(
        "relative inline-block font-bold text-4xl text-ink uppercase tracking-tighter",
        className
      )}
      style={{
        WebkitTextStroke: "2px var(--ink)",
        textShadow: `4px 4px 0px ${color}, 6px 6px 0px var(--ink)`,
      }}
    >
      {text}
    </motion.div>
  );
}
