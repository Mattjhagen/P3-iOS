import React, { useEffect } from 'react';
import { safeAreaStyle } from './tokens';

interface AppSheetProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  /** Optional max height (default 90vh) */
  maxHeight?: string;
}

export const AppSheet: React.FC<AppSheetProps> = ({
  isOpen,
  onClose,
  title,
  children,
  maxHeight = '90vh',
}) => {
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <>
      <div
        className="fixed inset-0 z-[90] bg-black/60 backdrop-blur-sm animate-fade-in"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        className="fixed left-0 right-0 bottom-0 z-[91] bg-[#0a0a0a] border-t border-zinc-800 rounded-t-3xl shadow-2xl flex flex-col animate-slide-up"
        style={{
          maxHeight,
          ...safeAreaStyle,
          paddingBottom: 'max(24px, env(safe-area-inset-bottom))',
        }}
      >
        <div className="shrink-0 flex justify-center pt-3 pb-2">
          <div className="w-10 h-1 rounded-full bg-zinc-600" aria-hidden="true" />
        </div>
        {title && (
          <div className="shrink-0 px-4 pb-3">
            <h2 className="text-lg font-bold text-white">{title}</h2>
          </div>
        )}
        <div className="flex-1 overflow-y-auto min-h-0 px-4">{children}</div>
      </div>
    </>
  );
};
