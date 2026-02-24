import React from 'react';
import { colors, minTouchTargetPx, safeAreaStyle } from './tokens';

interface AppHeaderProps {
  title: string;
  left?: React.ReactNode;
  right?: React.ReactNode;
  className?: string;
}

export const AppHeader: React.FC<AppHeaderProps> = ({
  title,
  left,
  right,
  className = '',
}) => {
  return (
    <header
      className={`flex items-center justify-between shrink-0 border-b border-zinc-800/50 bg-[#050505]/90 backdrop-blur-sm ${className}`}
      style={{
        minHeight: minTouchTargetPx,
        paddingTop: 'max(12px, env(safe-area-inset-top))',
        paddingBottom: 12,
        paddingLeft: 'max(16px, env(safe-area-inset-left))',
        paddingRight: 'max(16px, env(safe-area-inset-right))',
      }}
    >
      <div className="flex items-center min-w-0 flex-1 gap-3">
        {left && (
          <div className="flex items-center justify-center shrink-0" style={{ minWidth: minTouchTargetPx, minHeight: minTouchTargetPx }}>
            {left}
          </div>
        )}
        <h1 className="text-base font-bold text-white tracking-tight truncate">
          {title}
        </h1>
      </div>
      {right && (
        <div className="flex items-center gap-2 shrink-0 ml-2">
          {right}
        </div>
      )}
    </header>
  );
};
