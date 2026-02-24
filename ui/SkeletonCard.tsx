import React from 'react';

interface SkeletonCardProps {
  className?: string;
  lines?: number;
}

export const SkeletonCard: React.FC<SkeletonCardProps> = ({ className = '', lines = 3 }) => {
  return (
    <div className={`rounded-2xl border border-zinc-800 bg-zinc-900/80 p-4 animate-pulse ${className}`}>
      <div className="h-5 w-1/3 rounded bg-zinc-700 mb-4" />
      {Array.from({ length: lines }).map((_, i) => (
        <div key={i} className="h-4 rounded bg-zinc-700/80 mb-2 last:mb-0" style={{ width: i === lines - 1 ? '60%' : '100%' }} />
      ))}
    </div>
  );
};
