import React from 'react';
import { colors, radii, spacing } from './tokens';

interface AppCardProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  /** Slightly elevated (glass) style */
  elevated?: boolean;
}

export const AppCard: React.FC<AppCardProps> = ({
  children,
  className = '',
  onClick,
  elevated = false,
}) => {
  const isTappable = Boolean(onClick);
  return (
    <div
      role={isTappable ? 'button' : undefined}
      tabIndex={isTappable ? 0 : undefined}
      onClick={onClick}
      onKeyDown={isTappable ? (e) => e.key === 'Enter' && onClick?.() : undefined}
      className={`${elevated ? 'bg-zinc-900/60 backdrop-blur-xl border-white/[0.08]' : 'bg-zinc-900/80 border-zinc-800'} border rounded-2xl overflow-hidden ${isTappable ? 'cursor-pointer active:opacity-90 transition-opacity' : ''} ${className}`}
      style={{
        padding: spacing[16],
        borderRadius: radii[16],
      }}
    >
      {children}
    </div>
  );
};
