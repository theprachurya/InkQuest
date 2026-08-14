import React from 'react';

interface Props {
  className?: string;
  width?: string;
  height?: string;
}

export function InkSmudgeSkeleton({ className = '', width = '100%', height = '100px' }: Props) {
  return (
    <div 
      className={`relative overflow-hidden bg-surface-container border-4 border-black-border brutal-shadow-card ${className}`}
      style={{ width, height }}
    >
      <div className="absolute inset-0 bg-ink opacity-10 animate-pulse"></div>
      
      {/* Decorative Ink Splatters */}
      <div className="absolute -top-4 -left-4 w-12 h-12 bg-ink opacity-20 rounded-full blur-md"></div>
      <div className="absolute bottom-4 right-8 w-8 h-8 bg-ink opacity-20 rounded-full blur-sm"></div>
      <div className="absolute top-1/2 left-1/3 w-20 h-4 bg-ink opacity-10 -rotate-6"></div>
      
      {/* Halftone Pattern Overlay */}
      <div className="absolute inset-0 w-full h-full" style={{
        backgroundImage: "radial-gradient(var(--ink) 1px, transparent 1px)",
        backgroundSize: "8px 8px",
        opacity: 0.1
      }}></div>
    </div>
  );
}
