import React from 'react';
import { colors, safeAreaStyle } from './tokens';

interface AppScreenProps {
  children: React.ReactNode;
  className?: string;
  /** If true, content area scrolls; otherwise it's a flex container */
  scroll?: boolean;
}

export const AppScreen: React.FC<AppScreenProps> = ({
  children,
  className = '',
  scroll = true,
}) => {
  return (
    <div
      className={`min-h-[100dvh] flex flex-col ${className}`}
      style={{
        backgroundColor: colors.background,
        ...safeAreaStyle,
      }}
    >
      {scroll ? (
        <div className="flex-1 overflow-y-auto overflow-x-hidden min-h-0">
          {children}
        </div>
      ) : (
        <div className="flex-1 flex flex-col min-h-0">{children}</div>
      )}
    </div>
  );
};
