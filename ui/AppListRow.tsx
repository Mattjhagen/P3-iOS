import React from 'react';
import { minTouchTargetPx } from './tokens';

interface AppListRowProps {
  title: string;
  subtitle?: string;
  left?: React.ReactNode;
  right?: React.ReactNode;
  /** Show chevron on the right */
  chevron?: boolean;
  onClick?: () => void;
  className?: string;
}

export const AppListRow: React.FC<AppListRowProps> = ({
  title,
  subtitle,
  left,
  right,
  chevron = true,
  onClick,
  className = '',
}) => {
  const isTappable = Boolean(onClick);
  return (
    <div
      role={isTappable ? 'button' : undefined}
      tabIndex={isTappable ? 0 : undefined}
      onClick={onClick}
      onKeyDown={isTappable ? (e) => e.key === 'Enter' && onClick?.() : undefined}
      className={`flex items-center gap-3 w-full text-left px-4 border-b border-zinc-800/80 bg-transparent ${isTappable ? 'cursor-pointer active:bg-zinc-800/50 transition-colors' : ''} ${className}`}
      style={{
        minHeight: minTouchTargetPx,
        paddingTop: 12,
        paddingBottom: 12,
      }}
    >
      {left && <div className="shrink-0">{left}</div>}
      <div className="flex-1 min-w-0">
        <div className="font-medium text-white truncate">{title}</div>
        {subtitle && (
          <div className="text-sm text-zinc-400 truncate mt-0.5">{subtitle}</div>
        )}
      </div>
      {right && <div className="shrink-0">{right}</div>}
      {chevron && isTappable && (
        <svg
          className="w-5 h-5 text-zinc-500 shrink-0"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
        </svg>
      )}
    </div>
  );
};
